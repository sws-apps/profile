import {
  buildPortfolioInstructions,
  normalizeConversation,
  PROFESSIONAL_DATA_VERSION,
} from "./portfolio-prompt.js";
import { finishChatTurn, startChatTurn } from "./chat-log.js";
import { finalizePortfolioResponse } from "./portfolio-response.js";
import { flagVisitorLanguage } from "./language-flag.js";

import { applyLexiIntakeLimit, describeIntakeState, getLexiIntakeState } from "./lexi-intake.js";

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const ALLOWED_ORIGINS = new Set(["https://kathervera.com", "https://www.kathervera.com"]);
const BODY_LIMIT = 32 * 1024;

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return "";

  const decoder = new TextDecoder();
  let body = "";
  let size = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) return body + decoder.decode();
    size += value.byteLength;
    if (size > BODY_LIMIT) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const origin = request.headers.get("Origin");
    const allowedOrigin = ALLOWED_ORIGINS.has(origin);
    const headers = {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
      ...(allowedOrigin && {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      }),
    };
    const json = (data, status = 200) => Response.json(data, { status, headers });

    if (pathname === "/health" && request.method === "GET") {
      return json({ ok: true, provider: "cloudflare-workers-ai", professionalDataVersion: PROFESSIONAL_DATA_VERSION });
    }
    if (pathname !== "/chat") return json({ error: "Not found." }, 404);
    if (!allowedOrigin) return json({ error: "This origin is not allowed." }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

    let payload;
    try {
      const body = await readBody(request);
      if (body === null) return json({ error: "This message is too large." }, 413);
      payload = JSON.parse(body);
    } catch {
      return json({ error: "Invalid chat request." }, 400);
    }
    if (!Array.isArray(payload?.messages)) return json({ error: "Messages must be an array." }, 400);

    const messages = normalizeConversation(payload.messages);
    if (messages.at(-1)?.role !== "user") return json({ error: "A visitor message is required." }, 400);

    const mode = payload.mode === "kat" ? "kat" : "lexi";
    const intake = mode === "lexi" ? getLexiIntakeState(payload, messages) : null;
    const languageFlag = flagVisitorLanguage(messages.at(-1).content);
    const visitor = request.headers.get("CF-Connecting-IP") || "unknown";
    let turnId = null;
    try {
      const visitorLimit = await env.CHAT_RATE_LIMIT.limit({ key: visitor });
      if (!visitorLimit.success) return json({ error: "Please wait a moment before sending another message." }, 429);
      const serviceLimit = await env.CHAT_TRAFFIC_LIMIT.limit({ key: "chat" });
      if (!serviceLimit.success) return json({ error: "The assistant is busy. Please try again shortly." }, 429);

      turnId = await startChatTurn(env.CHAT_LOGS, payload.conversationId, mode, messages.at(-1).content, languageFlag);

      const instructions = buildPortfolioInstructions(mode);
      const languageGuidance = languageFlag
        ? "\n\nThe latest visitor message has a private language flag. Do not repeat, quote, imitate, or react defensively to the flagged wording. Respond to the underlying request with calm, courteous service. If the visitor is attacking or using profanity, a brief neutral boundary is appropriate only when needed; then redirect to the request. Do not expose the flag or mention moderation."
        : "";
      const system = (intake ? instructions + "\n\n" + describeIntakeState(intake) : instructions) + languageGuidance;
      const result = await env.AI.run(MODEL, {
        messages: [{ role: "system", content: system }, ...messages],
        max_tokens: 360,
        temperature: 0.25,
      });
      const reply = finalizePortfolioResponse(result.response, mode);
      const visibleReply = intake ? applyLexiIntakeLimit(reply, intake) : reply;
      await finishChatTurn(env.CHAT_LOGS, turnId, visibleReply);
      return json(visibleReply);
    } catch (error) {
      await finishChatTurn(env.CHAT_LOGS, turnId).catch(() => {
        console.error("Could not update chat log status");
      });
      console.error("Portfolio chat request failed", { name: error?.name, code: error?.code });
      return json({ error: "Kat’s AI assistant is temporarily unavailable." }, 503);
    }
  },
};
