# Project Knowledge Management

Marlow Studio keeps project decisions, lessons learned, documents, and history in one library the team can search at any time. The sample data is fictional. The product runs with no environment variables.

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

The same pipeline is in [`n8n/workflow.json`](n8n/workflow.json). Every six hours it syncs Drive and Notion. A webhook files one note. Set `APP_URL` in n8n to this app. The workflow does not send messages. Sharing a finding still needs a person to approve the draft in the outbox.

## Screenshots

![Overview of the Marlow Studio library](docs/screenshots/overview.png)

![An answer with a citation back to the source note](docs/screenshots/ask.png)

![Decision timeline](docs/screenshots/decisions.png)

![Lessons learned](docs/screenshots/lessons.png)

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

None are required. Copy `.env.example` when you want a live model or a live connector.

| Variable | Effect when set |
| --- | --- |
| `GEMINI_API_KEY` | Categorisation and answers use Gemini. Default model `gemini-2.5-flash`. |
| `GROQ_API_KEY` | Used when Gemini is unset. Default model `llama-3.3-70b-versatile`. |
| `OPENAI_API_KEY` | Used when Gemini and Groq are unset. Also blends OpenAI embeddings into search. |
| `AI_PROVIDER` | Force `gemini`, `groq`, `openai`, or `rules`. |
| `GEMINI_MODEL`, `GROQ_MODEL`, `OPENAI_MODEL` | Override the chat model. |
| `OPENAI_EMBEDDING_MODEL` | Override the embedding model. Default `text-embedding-3-small`. |
| `DATABASE_URL` | Store local vectors in pgvector. |
| `GOOGLE_DRIVE_ACCESS_TOKEN` and `GOOGLE_DRIVE_FOLDER_ID` | Sync a real Drive folder. Both are required. |
| `NOTION_API_KEY` and `NOTION_DATABASE_ID` | Sync a real Notion database. Both are required. |
| `SLACK_WEBHOOK_URL` | Approved Slack drafts are posted. |
| `GMAIL_ACCESS_TOKEN` and `GMAIL_SENDER` | Approved email drafts are sent. |
| `APP_URL` | Base URL the n8n workflow calls. |
| `KB_DATA_DIR` | Where uploads and drafts are stored on disk. |

## Case study

Marlow Studio is a fictional product studio with nine projects, from Meridian Bank retail onboarding to the City of Grayhaven permits portal. Before this library, a decision lived in the note where it was written. A new producer could not see that Keel had dropped SMS codes for passkeys, or that the earlier SMS decision was superseded.

With the library, that producer asks “Why did Keel replace SMS codes with passkeys?” The answer cites the February 2026 decision and the passage that holds the rationale. The timeline shows the older SMS decision beside it. The lessons view shows what the pilot taught the team, separate from the decision log. Drive and Notion stay in demo mode for the portfolio, so a sync adds the same fictional notes every time and does not duplicate them.

## API

`GET /api` lists the routes. The main ones:

* `POST /api/documents` files a note from JSON or a multipart upload.
* `GET /api/search?q=` returns cited passages.
* `POST /api/ask` answers a question.
* `POST /api/sources/sync` pulls Drive and Notion.
* `POST /api/pipeline` syncs, or files a note when `text` is included.
* `POST /api/drafts` saves a share draft and does not send it.
* `POST /api/drafts/:id/approve` sends only after that approval.

`POST /api/mcp` speaks Model Context Protocol. Tools: `list_projects`, `search_knowledge`, `ask_knowledge`, `list_decisions`, `list_lessons`, `ingest_text`, `sync_sources`.

## Limits

See [FAILURES.md](FAILURES.md).
