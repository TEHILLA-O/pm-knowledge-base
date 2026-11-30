# Project Knowledge Management

Marlow Studio keeps project decisions, lessons learned, documents, and history in one library the team can search at any time. The sample data is fictional. The product runs with no environment variables. With none set, browsing and questions stay open and filing stays closed.

## What it does

1. **Documentation.** Upload a PDF, DOCX, Markdown, or text file. Google Drive and Notion connectors supply more notes. Both connectors use fictional samples until credentials are set.
2. **Categorisation.** Each note is labelled with a type, a project, tags, and any decisions or lessons in the text. Gemini, Groq, or OpenAI write that structure when a key is present. Studio rules do the same job with no key.
3. **Knowledge base.** Notes, decisions, and lessons stay searchable by project, type, and tag.
4. **Retrieval.** A question returns an answer with citations to the source passages. Ranking mixes BM25 with local embeddings. OpenAI embeddings join in when `OPENAI_API_KEY` is set. Postgres with pgvector is used when `DATABASE_URL` is set.

Ask in chat, browse by project, read the decision timeline, or open the lessons learned view.

## Workflow

```mermaid
flowchart LR
  docs["Project documentation"] --> cat["AI categorisation"]
  cat --> kb["Knowledge base"]
  kb --> ask["Ask, timeline, lessons"]
  drive["Google Drive"] --> docs
  notion["Notion"] --> docs
  upload["Upload PDF, DOCX, MD, TXT"] --> docs
```

The same pipeline is in [`n8n/workflow.json`](n8n/workflow.json). Every six hours it syncs Drive and Notion. A webhook files one note. Set `APP_URL` in n8n to this app. Once `ADMIN_PASSWORD` and `KB_API_KEY` are set, also set `KB_API_KEY` in n8n so the workflow can send `Authorization: Bearer`. The workflow does not send messages. Sharing a finding still needs a person to approve the draft in the outbox.

## Screenshots

![Overview of the Marlow Studio library](docs/screenshots/overview.png)

![An answer with a citation back to the source note](docs/screenshots/ask.png)

![Decision timeline](docs/screenshots/decisions.png)

![Lessons learned](docs/screenshots/lessons.png)

At 390px the public demo now says filing is closed.

![Overview before the read only banner](docs/screenshots/before/overview-390.png)

![Overview with the read only banner](docs/screenshots/after/overview-390.png)

![Add source when filing is closed](docs/screenshots/after/add-390.png)

![Admin sign in before a password is set](docs/screenshots/after/login-390.png)

## How to run

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The library is already seeded.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Environment variables

None are required. Copy `.env.example` when you want a live model, a database, or a live connector. Every real integration stays off until its variable is set. Free tiers are enough. Nothing here asks for a card.

| Variable | Effect when set |
| --- | --- |
| `GEMINI_API_KEY` | Categorisation and answers use Gemini. Default model `gemini-2.5-flash`. Google AI Studio free tier. |
| `GROQ_API_KEY` | Used when Gemini is unset. Default model `llama-3.3-70b-versatile`. Groq free tier. |
| `OPENAI_API_KEY` | Used when Gemini and Groq are unset. Also blends OpenAI embeddings into search. |
| `AI_PROVIDER` | Force `gemini`, `groq`, `openai`, or `rules`. |
| `GEMINI_MODEL`, `GROQ_MODEL`, `OPENAI_MODEL` | Override the chat model. |
| `OPENAI_EMBEDDING_MODEL` | Override the embedding model. Default `text-embedding-3-small`. |
| `DATABASE_URL` | Persist notes, drafts, and the audit log in Postgres. Neon or Supabase free tier. Also tries pgvector for local vectors. |
| `ADMIN_PASSWORD` | Turns on admin sign in. At least 8 characters. Writes and the outbox need this. |
| `AUTH_SECRET` | Signs the session cookie. At least 16 characters. Falls back to `ADMIN_PASSWORD`. |
| `KB_API_KEY` | At least 16 characters. Required for write routes and `/api/mcp` when set. A signed in browser can still write with the cookie. |
| `CORS_ORIGINS` | Comma separated origins allowed to call the API. Empty means same origin only. |
| `RATE_LIMIT_PER_MINUTE` | Cap per address. Default 120. Login stays at 8 attempts per 10 minutes. |
| `SENTRY_DSN` | Sends server errors to Sentry. Free project. The browser never sees the DSN. |
| `GOOGLE_DRIVE_ACCESS_TOKEN` and `GOOGLE_DRIVE_FOLDER_ID` | Sync a real Drive folder. Both are required. |
| `NOTION_API_KEY` and `NOTION_DATABASE_ID` | Sync a real Notion database. Both are required. |
| `SLACK_WEBHOOK_URL` | Approved Slack drafts are posted. |
| `GMAIL_ACCESS_TOKEN` and `GMAIL_SENDER` | Approved email drafts are sent. |
| `APP_URL` | Public URL for metadata, the sitemap, and the n8n workflow. |
| `KB_DATA_DIR` | Disk fallback for uploads and drafts when `DATABASE_URL` is unset. |

## Production deploy checklist

1. Deploy on Vercel from this repository. The demo works before any variable is set. The banner says the public demo is read only.
2. Create a free Neon or Supabase Postgres database. Paste the connection string into `DATABASE_URL`. On boot the app creates `documents`, `drafts`, and `audit_events`. You can also run `npm run db:migrate` and `npm run db:seed`.
3. Set `ADMIN_PASSWORD` to a password of at least 8 characters. Optionally set `AUTH_SECRET` to a different string of at least 16 characters. Sign in at `/login`. The cookie is httpOnly.
4. Set `KB_API_KEY` to a random string of at least 16 characters before any remote tool or n8n workflow writes to the library.
5. Set `APP_URL` to the public site URL. Set `CORS_ORIGINS` only if another site must call the API.
6. Add one model key if you want generated wording: `GEMINI_API_KEY` or `GROQ_API_KEY` on a free tier. Leave them unset to keep studio rules.
7. Optional: `SENTRY_DSN` from a free Sentry project. Optional: Drive, Notion, Slack, or Gmail credentials when those accounts exist.
8. Confirm `GET /api/health` reports `persistence: postgres` and `auth: password` after the database and password are set.
9. CI runs lint, typecheck, tests, `npm audit`, and a production build. Do not deploy a red check.

## Case study

Marlow Studio is a fictional product studio with nine projects, from Meridian Bank retail onboarding to the City of Grayhaven permits portal. Before this library, a decision lived in the note where it was written. A new producer could not see that Keel had dropped SMS codes for passkeys, or that the earlier SMS decision was superseded.

With the library, that producer asks “Why did Keel replace SMS codes with passkeys?” The answer cites the February 2026 decision and the passage that holds the rationale. The timeline shows the older SMS decision beside it. The lessons view shows what the pilot taught the team, separate from the decision log. Drive and Notion stay in demo mode for the portfolio, so a sync adds the same fictional notes every time and does not duplicate them.

## API

`GET /api` lists the routes. The main ones:

* `GET /api/health` reports which integrations are live and which are still the demo.
* `POST /api/documents` files a note from JSON or a multipart upload. Uploads are limited to 5 MB and to txt, md, pdf, and docx.
* `GET /api/search?q=` returns cited passages.
* `POST /api/ask` answers a question.
* `POST /api/sources/sync` pulls Drive and Notion.
* `POST /api/pipeline` syncs, or files a note when `text` is included.
* `POST /api/drafts` saves a share draft and does not send it.
* `POST /api/drafts/:id/approve` sends only after that approval.

`POST /api/mcp` speaks Model Context Protocol. Tools: `list_projects`, `search_knowledge`, `ask_knowledge`, `list_decisions`, `list_lessons`, `ingest_text`, `sync_sources`. When `KB_API_KEY` is set, every call to that endpoint needs `Authorization: Bearer` or `X-Api-Key`. Write tools also need `ADMIN_PASSWORD` to be set. With no password, write routes return 403 and the pages say the demo is read only.

## Limits

See [FAILURES.md](FAILURES.md).
