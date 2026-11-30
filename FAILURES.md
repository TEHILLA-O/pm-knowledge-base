# Known limits

These are the limits of this build. Nothing here is a made up outage.

## Answers without a model key

With no `GEMINI_API_KEY`, `GROQ_API_KEY`, or `OPENAI_API_KEY`, categorisation uses the studio rules and answers are assembled from the matching passages. The wording stays close to the source. A model key changes the wording of categories and answers. It does not change the local vector index.

## Retrieval

The default index mixes BM25 with a 256 dimension hashing embedding. That embedding is a stable local fingerprint, not a model embedding. Questions that share no content words with the library return no hits. A question that shares a few ordinary words can still rank a weak passage.

`OPENAI_API_KEY` blends OpenAI embeddings into the ranking. Gemini and Groq keys do not. When `DATABASE_URL` is set, the app also tries to store the same local 256 dimension vectors in pgvector. OpenAI vectors are not written to that table, because their size does not match. If the `vector` extension is missing, notes still persist in the `documents` table and search keeps using the in memory index. pgvector is not retried until the process restarts.

## What a host keeps

Seed notes are rebuilt from code on every process start, then written to Postgres the first time `DATABASE_URL` is set and the seed rows are missing. Uploads, synced notes, drafts, and audit events are written to Postgres on each change. A cold start reloads them. Document ids stay the same, so links survive a restart.

Without `DATABASE_URL`, those notes stay in memory and, when the disk is writable, in a JSON file under `KB_DATA_DIR`, `.data`, or `/tmp/pm-knowledge`. A host that wipes both memory and disk between requests will forget uploads until a database URL is set. Bookmarks live in the browser.

## Sign in

There is one admin role. `ADMIN_PASSWORD` of at least 8 characters turns it on. The session cookie is httpOnly, signed, and lasts 12 hours. There are no other accounts, no email magic link, and no password reset. When the password is unset, the public demo stays read only: anyone can browse and ask, and every write returns 403. The banner on each page says so.

`KB_API_KEY` of at least 16 characters is required for write routes and for `/api/mcp` once it is set. Until it is set, the MCP endpoint stays open for reads, and writes still need the admin cookie if a password is set. Rate limits live in process memory, so they reset on restart and are not shared across many instances. CORS allows only origins listed in `CORS_ORIGINS`. An empty list means same origin only.

The audit log is `GET /api/audit` for a signed in admin or a valid API key. There is no audit page in the UI. Sentry, when `SENTRY_DSN` is set, receives the error message from the server. It does not receive a stack in the JSON a visitor sees, and the DSN is not shipped to the browser.

## Connectors

Google Drive and Notion return fictional sample notes until both the token and the folder or database id are set. A live sync reads text blocks. It does not import images, databases inside a page, or files that Drive cannot export as text.

PDF and DOCX uploads keep extracted words only. A scanned PDF with no text layer is rejected. Files larger than 5 MB are rejected. The type is checked by extension and by the file magic bytes. A renamed file that is not a PDF or DOCX is rejected.

## Messages

Share creates a draft and does not send it. Approve sends only when `SLACK_WEBHOOK_URL` or `GMAIL_ACCESS_TOKEN` is set. Otherwise the draft is marked recorded. A recorded draft was not delivered.

## Copy and quotations

Product copy, rule written answers, and the sample library avoid hyphens. A citation quotes the source passage as stored. An uploaded note that contains a hyphen will show that hyphen inside the quotation.

## Extraction

Decisions and lessons are taken from labelled sections. A note that only says the team decided something, and has no decision section, yields one prose decision. Notes written in another shape can be filed with the right type and still miss a decision or a lesson.

## Workflow file

`n8n/workflow.json` calls this app. It does not contain credentials. Set `APP_URL` in n8n to the running app. Once a password and API key are set, also set `KB_API_KEY` in n8n. Without those, the pipeline receives 403 and files nothing. The Model Context Protocol route stays open for reads until `KB_API_KEY` is set.
