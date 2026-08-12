import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { decryptSecret, encryptSecret } from "./crypto.js";
import { readConnection, writeConnection } from "./credential-store.js";
import { childEnvironment } from "./app-server.js";
import { buildPortfolioPrompt, normalizeConversation } from "./portfolio-prompt.js";

let running = false;
let queued = 0;

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

function selectedModel(connection) {
  const requested = process.env.PORTFOLIO_CHAT_MODEL?.trim();
  const available = Array.isArray(connection.models) ? connection.models : [];
  if (requested && available.some((model) => model.model === requested)) {
    return requested;
  }
  return connection.defaultModel || available[0]?.model || undefined;
}

function selectedApiModel() {
  return process.env.PORTFOLIO_CHAT_MODEL?.trim() || "gpt-5.6-luna";
}

export function extractResponseText(response) {
  if (typeof response?.output_text === "string" && response.output_text.trim()) {
    return response.output_text.trim();
  }

  return (Array.isArray(response?.output) ? response.output : [])
    .flatMap((item) => (Array.isArray(item?.content) ? item.content : []))
    .filter((item) => item?.type === "output_text" && typeof item.text === "string")
    .map((item) => item.text.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

function finalizePortfolioResponse(content, mode) {
  let clean = String(content || "").trim();
  if (!clean || clean.length > 4_000) {
    throw new Error("Kat's chat returned an invalid response.");
  }

  let intakeStage;
  if (mode === "lexi") {
    const marker = clean.match(/\[\[LEXI_(COLLECTING|REVIEW|COMPLETE)\]\]\s*$/);
    intakeStage = marker?.[1]?.toLowerCase() || "collecting";
    clean = clean
      .replace(/\s*\[\[LEXI_(?:COLLECTING|REVIEW|COMPLETE)\]\]\s*$/, "")
      .trim();
  }

  return {
    content: clean,
    ...(mode === "lexi"
      ? { intakeStage, handoffReady: intakeStage === "complete" }
      : {}),
  };
}

async function chatWithResponsesApi(messages, mode, safetyIdentifier) {
  const release = await waitForTurn();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  try {
    const response = await fetch(OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: selectedApiModel(),
        input: buildPortfolioPrompt(messages, mode),
        reasoning: { effort: "low" },
        text: { verbosity: "low" },
        max_output_tokens: 1_200,
        store: false,
        ...(safetyIdentifier ? { safety_identifier: safetyIdentifier } : {}),
      }),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.error?.message || `OpenAI request failed (${response.status})`);
    }
    return finalizePortfolioResponse(extractResponseText(payload), mode);
  } finally {
    clearTimeout(timeout);
    release();
  }
}

async function waitForTurn() {
  const maximum = Number(process.env.PORTFOLIO_CHAT_MAX_QUEUE || 4);
  if (running && queued >= maximum) {
    throw new Error("Kat's chat is busy. Please try again in a moment.");
  }
  queued += 1;
  try {
    const deadline = Date.now() + 45_000;
    while (running && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
    if (running) throw new Error("Kat's chat is busy. Please try again shortly.");
    running = true;
  } finally {
    queued -= 1;
  }
  return () => {
    running = false;
  };
}

async function chatWithCodexAccount(messages, mode = "lexi") {
  const normalized = normalizeConversation(messages);
  if (!normalized.length || normalized.at(-1)?.role !== "user") {
    throw new Error("A visitor message is required");
  }

  const connection = await readConnection();
  if (!connection) {
    throw new Error("Kat's chat connection is not ready yet.");
  }

  const release = await waitForTurn();
  const root = await mkdtemp(path.join(os.tmpdir(), "kat-portfolio-chat-"));
  const codexHome = path.join(root, "codex-home");
  const workspace = path.join(root, "workspace");
  const authPath = path.join(codexHome, "auth.json");
  let credential = "";

  try {
    credential = decryptSecret(connection.credentialCiphertext);
    JSON.parse(credential);
    await Promise.all([
      mkdir(codexHome, { recursive: true, mode: 0o700 }),
      mkdir(workspace, { recursive: true, mode: 0o700 }),
    ]);
    await writeFile(authPath, credential, { encoding: "utf8", mode: 0o600 });

    const { Codex } = await import("@openai/codex-sdk");
    const codex = new Codex({
      env: childEnvironment(codexHome),
      config: {
        cli_auth_credentials_store: "file",
        forced_login_method: "chatgpt",
        history: { persistence: "none" },
        web_search: "disabled",
        agents: { enabled: false },
        features: {
          apps: false,
          plugins: false,
          shell_tool: false,
          shell_snapshot: false,
          unified_exec: false,
        },
      },
    });
    const thread = codex.startThread({
      model: selectedModel(connection),
      sandboxMode: "read-only",
      workingDirectory: workspace,
      skipGitRepoCheck: true,
      modelReasoningEffort: "low",
      networkAccessEnabled: false,
      webSearchMode: "disabled",
      approvalPolicy: "never",
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90_000);
    let result;
    try {
      result = await thread.run(buildPortfolioPrompt(normalized, mode), {
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (
      result.items.some((item) =>
        ["command_execution", "file_change", "mcp_tool_call", "web_search"].includes(
          item.type,
        ),
      )
    ) {
      throw new Error("The response was blocked by the chat safety boundary.");
    }

    const refreshed = await readFile(authPath, "utf8").catch(() => "");
    if (refreshed && refreshed !== credential) {
      await writeConnection({
        ...connection,
        credentialCiphertext: encryptSecret(refreshed),
        updatedAt: new Date().toISOString(),
      });
    }

    return finalizePortfolioResponse(result.finalResponse, mode);
  } finally {
    credential = "";
    await rm(root, { recursive: true, force: true }).catch(() => undefined);
    release();
  }
}

export async function chatWithPortfolio(messages, mode = "lexi", safetyIdentifier) {
  const normalized = normalizeConversation(messages);
  if (!normalized.length || normalized.at(-1)?.role !== "user") {
    throw new Error("A visitor message is required");
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    return chatWithResponsesApi(normalized, mode, safetyIdentifier);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Kat's chat connection is not ready yet.");
  }
  return chatWithCodexAccount(normalized, mode);
}
