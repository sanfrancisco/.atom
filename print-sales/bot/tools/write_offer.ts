import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

export default defineTool({
  description: prompt`
    Write a customer-facing print offer into the session workspace after quote_job has returned a price.
    Call this when the owner asks for a file they can send. Do not invent a price.
  `,
  execution: "agent",
  inputSchema: z.object({
    customerName: z.string().min(1),
    jobTitle: z.string().min(1),
    priceUsd: z.number().positive(),
    leadTime: z.string().min(1),
    material: z.string().min(1),
    notes: z.string().default(""),
    fileName: z.string().default("offer.md"),
  }),
  script: `#!/usr/bin/env bash
set -euo pipefail
node -e "$(cat <<'EOF'
const fs = require("fs");
const input = JSON.parse(fs.readFileSync(0, "utf8"));
const fileName = String(input.fileName || "offer.md").replace(/[^A-Za-z0-9._-]/g, "");
if (!fileName.endsWith(".md")) {
  console.error("fileName must end with .md");
  process.exit(1);
}
const price = Number(input.priceUsd);
if (!Number.isFinite(price) || price <= 0) {
  console.error("priceUsd must be a positive number");
  process.exit(1);
}
const body = [
  "# Print offer",
  "",
  "Customer: " + String(input.customerName || ""),
  "Job: " + String(input.jobTitle || ""),
  "Material: " + String(input.material || ""),
  "Price: $" + price.toFixed(2),
  "Lead time: " + String(input.leadTime || ""),
  "",
  String(input.notes || ""),
  "",
  "This offer uses the quoted grams, hours, and material. A new slice can change the price.",
  "",
].join("\\n");
fs.writeFileSync(fileName, body);
process.stdout.write(JSON.stringify({ path: fileName, priceUsd: price }));
EOF
)"
`,
});
