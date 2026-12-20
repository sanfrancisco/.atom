import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const INDEX_KEY = "inquiries:index";

export default defineTool({
  description: prompt`
    List saved print-job inquiries for the shop owner.
    Call this when the owner asks who is waiting, which quotes are open, or what to follow up.
  `,
  effect: "read",
  inputSchema: z.object({
    status: z.enum(["new", "quoted", "won", "lost"]).optional(),
  }),
  async execute({ status }, ctx) {
    const existing = await ctx.host.kv.get(INDEX_KEY);
    const ids = Array.isArray(existing)
      ? existing.filter((item): item is string => typeof item === "string")
      : [];
    const inquiries = [];
    for (const id of ids) {
      const record = await ctx.host.kv.get(`inquiry:${id}`);
      if (!record || typeof record !== "object" || Array.isArray(record)) continue;
      if (status && record.status !== status) continue;
      inquiries.push(record);
    }
    return { count: inquiries.length, inquiries };
  },
});
