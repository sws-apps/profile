import test from "node:test";
import assert from "node:assert/strict";
import { extractResponseText } from "../src/chat.js";

test("extracts text from a Responses API payload", () => {
  const text = extractResponseText({
    output: [
      {
        type: "message",
        content: [{ type: "output_text", text: "Hello from Lexi." }],
      },
    ],
  });

  assert.equal(text, "Hello from Lexi.");
});

test("prefers the top-level output text when present", () => {
  assert.equal(
    extractResponseText({ output_text: "Kat Arbiz reply", output: [] }),
    "Kat Arbiz reply",
  );
});
