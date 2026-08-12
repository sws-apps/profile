import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CodexAppServer } from "../src/app-server.js";
import { encryptSecret } from "../src/crypto.js";
import { connectionPath, writeConnection } from "../src/credential-store.js";

const LOGIN_TIMEOUT_MS = 15 * 60 * 1000;
const MAX_CREDENTIAL_BYTES = 256 * 1024;

async function readCredentialBundle(codexHome) {
  const authPath = path.join(codexHome, "auth.json");
  let credential = "";
  let lastError;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      credential = await readFile(authPath, "utf8");
      if (credential) break;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!credential) throw lastError || new Error("Codex did not save the connection");
  if (Buffer.byteLength(credential) > MAX_CREDENTIAL_BYTES) {
    throw new Error("The credential bundle is unexpectedly large");
  }
  const parsed = JSON.parse(credential);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Codex returned an invalid credential bundle");
  }
  return credential;
}

async function listModels(client) {
  const models = [];
  let cursor = null;
  do {
    const page = await client.request("model/list", {
      cursor,
      limit: 100,
      includeHidden: false,
    });
    models.push(
      ...page.data
        .filter((model) => !model.hidden)
        .map(({ id, model, displayName, description, isDefault }) => ({
          id,
          model,
          displayName,
          description,
          isDefault,
        })),
    );
    cursor = page.nextCursor;
  } while (cursor && models.length < 200);
  return models;
}

const root = await mkdtemp(path.join(os.tmpdir(), "kat-portfolio-auth-"));
const codexHome = path.join(root, "codex-home");
await mkdir(codexHome, { recursive: true, mode: 0o700 });
const client = new CodexAppServer(codexHome);

try {
  await client.initialize();
  const login = await client.request(
    "account/login/start",
    { type: "chatgptDeviceCode" },
    60_000,
  );
  if (login.type !== "chatgptDeviceCode") {
    throw new Error("Codex did not start device authorization");
  }

  console.log("\nConnect Kat's portfolio chat to ChatGPT\n");
  console.log(`Open: ${login.verificationUrl}`);
  console.log(`Enter this one-time code: ${login.userCode}\n`);
  console.log("Waiting for authorization…");

  const completed = await client.waitForNotification(
    "account/login/completed",
    (notification) => notification.loginId === login.loginId,
    LOGIN_TIMEOUT_MS,
  );
  if (!completed.success) {
    throw new Error(completed.error || "ChatGPT authorization failed");
  }

  const account = await client.request("account/read", { refreshToken: true });
  if (account.account?.type !== "chatgpt") {
    throw new Error("Codex did not return a ChatGPT account");
  }
  const [credential, models] = await Promise.all([
    readCredentialBundle(codexHome),
    listModels(client),
  ]);
  const defaultModel =
    models.find((model) => model.isDefault)?.model || models[0]?.model || null;

  await writeConnection({
    version: 1,
    credentialCiphertext: encryptSecret(credential),
    accountEmail: account.account.email || null,
    planType: account.account.planType || null,
    defaultModel,
    models,
    connectedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  console.log(`\nConnected${account.account.email ? ` as ${account.account.email}` : ""}.`);
  console.log(`Credential store: ${connectionPath()}`);
  console.log(`Default model: ${defaultModel || "account default"}`);
} catch (error) {
  console.error(`\nConnection failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  process.exitCode = 1;
} finally {
  client.close();
  await rm(root, { recursive: true, force: true }).catch(() => undefined);
}
