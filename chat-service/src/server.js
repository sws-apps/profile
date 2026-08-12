import http from "node:http";
import { createHmac } from "node:crypto";
import { chatWithPortfolio } from "./chat.js";
import { readConnection } from "./credential-store.js";

const PORT = Number(process.env.PORT || 8787);
const BODY_LIMIT = 32 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const allowedOrigins = new Set(
  (
    process.env.CHAT_ALLOWED_ORIGINS ||
    "https://kathervera.com,https://www.kathervera.com,http://127.0.0.1:4173,http://localhost:4173"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const visitors = new Map();

function clientAddress(request) {
  const forwarded = request.headers["x-forwarded-for"];
  return String(Array.isArray(forwarded) ? forwarded[0] : forwarded || request.socket.remoteAddress || "unknown")
    .split(",")[0]
    .trim();
}

function safetyIdentifier(request) {
  const salt = process.env.SAFETY_IDENTIFIER_SALT || "kathervera-local-development";
  return createHmac("sha256", salt).update(clientAddress(request)).digest("hex");
}

function isRateLimited(request) {
  const key = clientAddress(request);
  const now = Date.now();
  const maximum = Number(process.env.PORTFOLIO_CHAT_RATE_LIMIT || 16);
  const entry = visitors.get(key);
  if (!entry || entry.resetAt <= now) {
    visitors.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > maximum;
}

function applyCors(request, response) {
  const origin = request.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Vary", "Origin");
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  return !origin || allowedOrigins.has(origin);
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(body);
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > BODY_LIMIT) throw new Error("Message is too large");
  }
  return JSON.parse(body || "{}");
}

const server = http.createServer(async (request, response) => {
  if (!applyCors(request, response)) {
    sendJson(response, 403, { error: "This origin is not allowed" });
    return;
  }
  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.method === "GET" && request.url === "/health") {
    const apiConnected = Boolean(process.env.OPENAI_API_KEY?.trim());
    const localConnected =
      process.env.NODE_ENV !== "production" &&
      Boolean(await readConnection().catch(() => null));
    sendJson(response, 200, {
      ok: true,
      connected: apiConnected || localConnected,
      provider: apiConnected ? "openai-api" : localConnected ? "chatgpt-local" : null,
    });
    return;
  }

  if (request.method === "POST" && request.url === "/chat") {
    if (isRateLimited(request)) {
      sendJson(response, 429, { error: "Please wait a few minutes before sending another message." });
      return;
    }
    try {
      const payload = await readJson(request);
      const mode = payload.mode === "kat" ? "kat" : "lexi";
      const result = await chatWithPortfolio(
        payload.messages,
        mode,
        safetyIdentifier(request),
      );
      sendJson(response, 200, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Chat is unavailable";
      console.error("Portfolio chat request failed", error);
      const safe = /busy|not ready|visitor message|too large/i.test(message)
        ? message
        : "Kat's chat is temporarily unavailable. Please try again shortly.";
      sendJson(response, /not ready/i.test(safe) ? 503 : 400, { error: safe });
    }
    return;
  }

  sendJson(response, 404, { error: "Not found" });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Kat portfolio chat service listening on ${PORT}`);
});
