# Kat portfolio chat service

Small server-side companion for the static portfolio. Local development can use
Codex's official ChatGPT device-code login. The public production service uses
the OpenAI Responses API so visitor requests run through the supported
server-side API path without exposing a browser or subscription credential.

## Local setup

1. Run `npm install` in this folder.
2. Run `npm run connect`, open the displayed verification URL, and enter the
   one-time code.
3. Run `npm run dev` and keep the portfolio preview on port 4173.

Local secrets live under `.secrets/` and are ignored by Git.

## Production

- Set `OPENAI_API_KEY` as a server-side secret and configure the allowed website
  origins. A ChatGPT subscription login is intentionally not used by the public
  service.
- Set a random `SAFETY_IDENTIFIER_SALT` as a server-side secret.
- Use `PORTFOLIO_CHAT_MODEL=gpt-5.6-luna` for the public intake chat unless a
  different API model has been validated.
- Never serve `.env`, `.secrets`, API keys, or salts from the static website.
- Set the public service URL in the portfolio's `kat-chat-api` meta tag.

The two agents have separate roles. Lexi gathers, filters, summarizes, and
confirms a complete inquiry. Only then does the interface offer the handoff to
the `Kat Arbiz` project-conversation agent. A personal follow-up is handled via
Kat's real contact link; the service does not simulate human availability.
