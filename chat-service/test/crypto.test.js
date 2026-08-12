import test from "node:test";
import assert from "node:assert/strict";

test("encrypts and authenticates credential bundles", async () => {
  process.env.ENCRYPTION_KEY = "test-only-portfolio-chat-key";
  const { decryptSecret, encryptSecret } = await import("../src/crypto.js");
  const encrypted = encryptSecret('{"token":"private"}');
  assert.notEqual(encrypted, '{"token":"private"}');
  assert.equal(decryptSecret(encrypted), '{"token":"private"}');
  assert.throws(() => decryptSecret(`${encrypted}changed`));
});
