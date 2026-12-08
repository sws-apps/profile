import test from "node:test";
import assert from "node:assert/strict";
import { applyLexiIntakeLimit, getLexiIntakeState } from "../src/lexi-intake.js";
import { finalizePortfolioResponse } from "../src/portfolio-response.js";

test("offers a next step after three questions while still allowing recap confirmation", () => {
  const state = getLexiIntakeState({ intakeQuestions: 3 });
  const collecting = finalizePortfolioResponse("What is your budget?\n[[LEXI_COLLECTING]]", "lexi");
  const guide = applyLexiIntakeLimit(collecting, state);
  assert.equal(guide.intakeStage, "guide");
  assert.equal(guide.intakeQuestions, 3);
  assert.doesNotMatch(guide.content, /budget|\?/i);
  assert.equal(guide.resources, undefined);

  const recap = finalizePortfolioResponse("You need a storefront. Please confirm.\n[[LEXI_REVIEW]]", "lexi");
  assert.equal(applyLexiIntakeLimit(recap, state).intakeStage, "review");
  const completed = finalizePortfolioResponse("Thanks for confirming.\n[[LEXI_COMPLETE]]", "lexi");
  assert.equal(applyLexiIntakeLimit(completed, state).handoffReady, false);
  assert.equal(applyLexiIntakeLimit(completed, { ...state, stage: "review" }).handoffReady, true);
});

test("resolves up to two catalog links and labels affiliate links", () => {
  const reply = finalizePortfolioResponse(
    "Here are two relevant options.\n[[RESOURCES: unknown, free_academy, shopify, shopify, programs]]\n[[LEXI_GUIDE]]",
    "lexi",
  );
  assert.equal(reply.intakeStage, "guide");
  assert.equal(reply.content, "Here are two relevant options.");
  assert.deepEqual(reply.resources.map(({ url, affiliate }) => ({ url, affiliate })), [
    { url: "https://learn.vibecodingph.com/", affiliate: false },
    { url: "https://shopify.pxf.io/DWabx5", affiliate: true },
  ]);
});


test("first replies, qualifying questions, and consulting handoffs carry no links", () => {
  const asked = [{ role: "user", content: "I want to build an AI-powered product." }];
  const opening = getLexiIntakeState({}, asked);
  const later = getLexiIntakeState({ intakeQuestions: 1 }, [...asked, { role: "assistant", content: "What problem should it solve?" }]);
  const recommendation = finalizePortfolioResponse("This track fits.\n[[RESOURCES: ai_builder]]\n[[LEXI_GUIDE]]", "lexi");
  assert.equal(applyLexiIntakeLimit(recommendation, opening).resources, undefined);
  assert.equal(applyLexiIntakeLimit(recommendation, later).resources[0].label, "View AI Builder Track reservations");

  for (const stage of ["COLLECTING", "REVIEW", "COMPLETE"]) {
    const reply = finalizePortfolioResponse(`Let's continue here.\n[[RESOURCES: systems, ai_builder]]\n[[LEXI_${stage}]]`, "lexi");
    assert.equal(applyLexiIntakeLimit(reply, { ...later, stage: "review" }).resources, undefined);
  }

});

test("renders a named training recommendation when the model omits its resource marker", () => {
  const reply = finalizePortfolioResponse("The ai_builder program fits your learning goal.", "lexi");
  assert.equal(reply.intakeStage, "guide");
  assert.match(reply.content, /AI Builder Track/);
  assert.match(reply.resources[0].url, /ai-builder-track/);
  assert.equal(applyLexiIntakeLimit(reply, getLexiIntakeState({})).resources, undefined);
});
