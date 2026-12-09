# Kat portfolio chat service

The public portfolio chat runs on Cloudflare Workers and Workers AI. The website
uses the service URL in the `kat-chat-api` meta tag. The Worker accepts chat
requests from the portfolio origins and applies visitor and service rate limits.

## Production deployment

1. Run `npm test` from this directory.
2. Authenticate Wrangler to Kat’s Cloudflare account, then run
   `wrangler deploy --config wrangler.jsonc`.
3. Check `GET /health` and exercise `POST /chat` using the production portfolio
   origin before switching the website to a new Worker URL.

Workers AI uses a Cloudflare binding. Deploying the Worker does not require
copying the old service’s ChatGPT credentials.

## Legacy Node runtime

The Node server and its local ChatGPT device connection are retained for existing
local setups. Run `npm install`, `npm run connect`, and `npm run dev` to use that
runtime. Store local connection files in the ignored `.secrets/` directory.

The two agents have separate roles. Lexi gathers, filters, summarizes, and
confirms a complete inquiry. Only then does the interface offer the handoff to
the `Kat Arbiz` project-conversation agent. A personal follow-up is handled via
Kat's real contact link; the service does not simulate human availability.

## Intake and recommendations

Lexi asks up to three intake questions. The opening reply never includes
resource links. Consulting stays in the chat through recap and handoff. After
learning a visitor’s training goal, Lexi can recommend a relevant program from
`src/portfolio-resources.js`. The site labels affiliate links.
Update the catalog when booking, referral, portfolio, or program links change.

Lexi interprets brief answers in the context of her last question, clarifies
ambiguous acronyms, and keeps the confirmed meaning within the conversation.
This is conversation context, not persistent model training. Visitor profanity
or direct insults receive a private `language_flag` value in the transcript;
Lexi is instructed to stay courteous and never mirror the wording.

## Professional knowledge

Both agents use `src/professional-data.js` as their shared, versioned source of
truth. Update that file when Kat adds a role, credential, training program,
project, or verified result, then update `PROFESSIONAL_DATA_VERSION` to the date
of the change. The `/health` response exposes that version so a deployed service
can be checked without exposing the prompt or credentials.

Prompt tests protect the distinction between verified employment, credentials,
skills, target roles, and reported case-study outcomes. Run `npm test` before
deploying a knowledge update.

## Private conversation records

The public chat shows a storage notice and creates a random ID per open
conversation. The Worker stores one row for each accepted message in the
private `kathervera-chat-logs` D1 database, with the assistant name, timestamp,
reply, resource links, and intake stage. Failed turns have an unavailable
status. A narrow language flag records `profanity` or `personal_attack` when
detected. The database does not record IP addresses or unsent drafts.

Open Cloudflare **Storage & databases → D1 → kathervera-chat-logs → Studio**
and select `chat_turns`. Filter by `conversation_id` and sort by `id` to follow a
conversation. The public Worker has no route for reading these records.

Apply schema changes before deploying the Worker:

```sh
wrangler d1 migrations apply kathervera-chat-logs --remote --config wrangler.jsonc
```
