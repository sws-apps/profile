import test from "node:test";
import assert from "node:assert/strict";
import { finalizePortfolioResponse } from "../src/chat.js";

test("marks a completed Lexi intake as ready for handoff", () => {
  assert.deepEqual(
    finalizePortfolioResponse("Your intake is ready. [[LEXI_COMPLETE]]", "lexi"),
    {
      content: "Your intake is ready.",
      intakeStage: "complete",
      handoffReady: true,
    },
  );
});

test("returns Kat Arbiz replies without Lexi intake metadata", () => {
  assert.deepEqual(
    finalizePortfolioResponse("Let’s map the system.", "kat"),
    { content: "Let’s map the system." },
  );
});
