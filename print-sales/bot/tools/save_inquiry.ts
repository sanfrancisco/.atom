import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const INDEX_KEY = "inquiries:index";

type Inquiry = {
  id: string;
  customerName: string;
  contact: string;
  jobSummary: string;
  material: string;
  quotedPriceUsd: number | null;
  status: "new" | "quoted" | "won" | "lost";
  savedAt: string;
};

function inquiryKey(id: string): string {
  return `inquiry:${id}`;
}

export default defineTool({
  description: prompt`
    Save a print-job inquiry after the customer gives a name, a contact, and what they want printed.
    Call this only when those three facts are present. Do not save a draft quote with no contact.
  `,
  effect: "write",
  inputSchema: z.object({
    customerName: z.string().min(1),
    contact: z.string().min(1),
    jobSummary: z.string().min(1),
    material: z.string().min(1).default("unknown"),
    quotedPriceUsd: z.number().nonnegative().optional(),
    status: z.enum(["new", "quoted", "won", "lost"]).default("new"),
    inquiryId: z.string().min(1).optional(),
  }),
  dryRunResult: (input) => ({
    saved: false,
    id: input.inquiryId ?? "dry-run",
    customerName: input.customerName,
  }),
  async execute(input, ctx) {
    const id = input.inquiryId ?? `inq_${Date.now().toString(36)}`;
    const record: Inquiry = {
      id,
      customerName: input.customerName,
      contact: input.contact,
      jobSummary: input.jobSummary,
      material: input.material,
      quotedPriceUsd: input.quotedPriceUsd ?? null,
      status: input.status,
      savedAt: new Date().toISOString(),
    };

    if (ctx.session.purpose === "eval") {
      return { saved: false, eval: true, inquiry: record };
    }

    await ctx.host.kv.put(inquiryKey(id), record);
    const existing = await ctx.host.kv.get(INDEX_KEY);
    const ids = Array.isArray(existing)
      ? existing.filter((item): item is string => typeof item === "string")
      : [];
    if (!ids.includes(id)) ids.push(id);
    await ctx.host.kv.put(INDEX_KEY, ids);
    return { saved: true, inquiry: record };
  },
});
