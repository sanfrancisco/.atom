import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "A PLA quote calls quote_job and returns a dollar price.",
  async test(t) {
    await t.send(
      "Quote a standard job: 40 grams of PLA, 2.5 print hours, quantity 1, one plate, no rush, no design time. Use the quote tool. Do not save an inquiry.",
    );
    t.succeeded();
    t.calledTool("quote_job");
    t.notCalledTool("save_inquiry");
    t.check(t.reply, includes(/\$\s?\d+/));
  },
});
