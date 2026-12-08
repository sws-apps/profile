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
  assert.equal(guide.resources[0].url, "https://kathervera.com/#contact");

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
