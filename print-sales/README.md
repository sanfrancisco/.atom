# print-sales

Marketing and quoting agent for custom 3D print jobs on one Bambu Lab P2S.

The agent prices a job from sliced grams and hours, drafts buyer replies, saves inquiries, and follows a starter profit plan. Planning prices are defaults until you replace filament cost, electricity rate, and what you paid for the printer.

## Check the project

```bash
npx --yes "@grok/agent-sdk@0.8.4" validate --dir .
npx --yes "@grok/agent-sdk@0.8.4" tool call quote_job --dir . --input '{"grams":40,"printHours":2.5,"material":"PLA"}'
```

Model turns need a Cursor credential. In a hosted playground, send a job with grams and hours and ask for a quote.
