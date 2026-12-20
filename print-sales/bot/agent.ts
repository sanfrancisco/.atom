import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  name: "Print Sales",
  description: "Quotes and sells custom 3D print jobs from one Bambu Lab P2S, and plans how the shop makes a profit.",
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
});
