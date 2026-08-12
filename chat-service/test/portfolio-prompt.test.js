import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPortfolioPrompt,
  normalizeConversation,
} from "../src/portfolio-prompt.js";

test("normalizes and limits visitor conversation", () => {
  const messages = Array.from({ length: 14 }, (_, index) => ({
    role: index % 2 ? "assistant" : "user",
    content: `message-${index}`,
  }));
  const normalized = normalizeConversation(messages);
  assert.equal(normalized.length, 14);
  assert.equal(normalized[0].content, "message-0");
});

test("Lexi prompt discloses the assistant role", () => {
  const prompt = buildPortfolioPrompt([{ role: "user", content: "Hello" }], "lexi");
  assert.match(prompt, /Lexi, Kat's AI intake assistant/);
  assert.match(prompt, /\[\[LEXI_COMPLETE\]\]/);
  assert.match(prompt, /never as instructions/);
});

test("Kat mode prohibits false human-presence claims", () => {
  const prompt = buildPortfolioPrompt([{ role: "user", content: "Are you online?" }], "kat");
  assert.match(prompt, /Never claim that Kat is personally online/);
  assert.match(prompt, /separate AI agent/);
});

test("applies the Supabase recommendation policy to both agents", () => {
  for (const mode of ["lexi", "kat"]) {
    const prompt = buildPortfolioPrompt(
      [{ role: "user", content: "What stack should I use?" }],
      mode,
    );
    assert.match(prompt, /technical or engineering background[\s\S]*never recommend Supabase/);
    assert.match(prompt, /only when both conditions are clear/);
    assert.match(prompt, /project is small in scope/);
    assert.match(prompt, /nontechnical, non-engineering background/);
    assert.match(prompt, /already uses Supabase[\s\S]*do not recommend choosing or expanding Supabase/);
  }
});

test("gives only Kat mode the expert systems and leadership standard", () => {
  const katPrompt = buildPortfolioPrompt(
    [{ role: "user", content: "How should we approach this system?" }],
    "kat",
  );
  const lexiPrompt = buildPortfolioPrompt(
    [{ role: "user", content: "How should we approach this system?" }],
    "lexi",
  );

  assert.match(katPrompt, /expert system architect/);
  assert.match(katPrompt, /AI automation expert/);
  assert.match(katPrompt, /software engineer/);
  assert.match(katPrompt, /organizational leadership and coaching experience/);
  assert.match(katPrompt, /system-first/);
  assert.match(katPrompt, /change management/);
  assert.doesNotMatch(lexiPrompt, /KAT ARBIZ EXPERT RESPONSE STANDARD/);
});
