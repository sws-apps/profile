import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { readConnection } from "../src/credential-store.js";

test("bootstraps an empty credential store from a sensitive environment value", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "kat-chat-store-test-"));
  const target = path.join(root, "connection.json");
  const previousPath = process.env.CREDENTIAL_STORE_PATH;
  const previousBootstrap = process.env.CHATGPT_CONNECTION_B64;
  const expected = {
    version: 1,
    credentialCiphertext: "encrypted-test-value",
    defaultModel: "test-model",
  };

  process.env.CREDENTIAL_STORE_PATH = target;
  process.env.CHATGPT_CONNECTION_B64 = Buffer.from(
    JSON.stringify(expected),
  ).toString("base64url");

  try {
    assert.deepEqual(await readConnection(), expected);
    assert.deepEqual(JSON.parse(await readFile(target, "utf8")), expected);
  } finally {
    if (previousPath === undefined) delete process.env.CREDENTIAL_STORE_PATH;
    else process.env.CREDENTIAL_STORE_PATH = previousPath;
    if (previousBootstrap === undefined) delete process.env.CHATGPT_CONNECTION_B64;
    else process.env.CHATGPT_CONNECTION_B64 = previousBootstrap;
    await rm(root, { recursive: true, force: true });
  }
});
