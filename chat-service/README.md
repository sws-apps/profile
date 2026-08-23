# Kat portfolio chat service

Small server-side companion for the static portfolio. It uses Codex's official
ChatGPT device-code login, stores the resulting credential bundle with
AES-256-GCM encryption, and runs every visitor response inside a temporary,
read-only workspace with tools and network access disabled. It does not use an
OpenAI API key.

## Local setup

1. Run `npm install` in this folder.
2. Run `npm run connect`, open the displayed verification URL, and enter the
   one-time code.
3. Run `npm run dev` and keep the portfolio preview on port 4173.

Local secrets live under `.secrets/` and are ignored by Git.

## Production

- Set a stable `ENCRYPTION_KEY` and the allowed website origins.
- Mount a persistent volume and set `CREDENTIAL_STORE_PATH` to a file on it.
- Provide the encrypted local connection bundle as the sensitive
  `CHATGPT_CONNECTION_B64` bootstrap variable. The service writes it to the
  empty credential store on first boot; keep the volume so refreshed
  credentials survive restarts.
- Never serve `.secrets`, the credential file, or the encryption key from the
  static website.
- Set the public service URL in the portfolio's `kat-chat-api` meta tag.

The two agents have separate roles. Lexi gathers, filters, summarizes, and
confirms a complete inquiry. Only then does the interface offer the handoff to
the `Kat Arbiz` project-conversation agent. A personal follow-up is handled via
Kat's real contact link; the service does not simulate human availability.

## Professional knowledge

Both agents use `src/professional-data.js` as their shared, versioned source of
truth. Update that file when Kat adds a role, credential, training program,
project, or verified result, then update `PROFESSIONAL_DATA_VERSION` to the date
of the change. The `/health` response exposes that version so a deployed service
can be checked without exposing the prompt or credentials.

Prompt tests protect the distinction between verified employment, credentials,
skills, target roles, and reported case-study outcomes. Run `npm test` before
deploying a knowledge update.
