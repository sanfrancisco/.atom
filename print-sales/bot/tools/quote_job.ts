import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { MATERIALS, quoteJob } from "../lib/pricing.js";

export default defineTool({
  description: prompt`
    Price one Bambu Lab P2S print job from sliced grams and machine hours.
    Call this before quoting a customer. Pass totals for the whole job, not per-part guesses.
    Do not invent grams or hours. If the slice is missing, ask for them.
  `,
  effect: "read",
  inputSchema: z.object({
    grams: z.number().positive().describe("Total filament grams for the job, including supports, before waste."),
    printHours: z.number().positive().describe("Total machine hours for the job."),
    material: z.enum(MATERIALS),
    quantity: z.number().int().min(1).default(1),
    plates: z.number().int().min(1).default(1),
    rush: z.boolean().default(false),
    designHours: z.number().min(0).default(0),
    postProcessMinutes: z.number().min(0).default(0),
    colorChanges: z.number().int().min(0).default(0),
    filamentUsdPerKg: z.number().positive().optional(),
    printerCostUsd: z.number().positive().optional(),
    electricityUsdPerKwh: z.number().positive().optional(),
  }),
  async execute(input) {
    return quoteJob({
      grams: input.grams,
      printHours: input.printHours,
      material: input.material,
      quantity: input.quantity,
      plates: input.plates,
      rush: input.rush,
      designHours: input.designHours,
      postProcessMinutes: input.postProcessMinutes,
      colorChanges: input.colorChanges,
      filamentUsdPerKg: input.filamentUsdPerKg,
      printerCostUsd: input.printerCostUsd,
      electricityUsdPerKwh: input.electricityUsdPerKwh,
    });
  },
});
