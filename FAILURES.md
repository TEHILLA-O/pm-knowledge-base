# Known limits

These are the limits of this build. Nothing here is a made up outage.

## Answers without a model key

With no `GEMINI_API_KEY`, `GROQ_API_KEY`, or `OPENAI_API_KEY`, categorisation uses the studio rules and answers are assembled from the matching passages. The wording stays close to the source. A model key changes the wording of categories and answers. It does not change the local vector index.

## Retrieval

The default index mixes BM25 with a 256 dimension hashing embedding. That embedding is a stable local fingerprint, not a model embedding. Questions that share no content words with the library return no hits. A question that shares a few ordinary words can still rank a weak passage.

`OPENAI_API_KEY` blends OpenAI embeddings into the ranking. Gemini and Groq keys do not. `DATABASE_URL` stores the same local 256 dimension vectors in pgvector. OpenAI vectors are not written to that table, because their size does not match.

If Postgres is unreachable, the process keeps the in memory index and does not keep retrying pgvector until restart.

## What a serverless host keeps

Seed notes are rebuilt from code on every process start. Uploads, synced notes, and drafts are kept in memory and, when the disk is writable, in a JSON file. A host that wipes the filesystem between requests will forget those notes. Bookmarks live in the browser, so they survive that.

There is no sign in. Anyone who can open the deployment can read the library and file notes.

## Connectors

Google Drive and Notion return fictional sample notes until both the token and the folder or database id are set. A live sync reads text blocks. It does not import images, databases inside a page, or files that Drive cannot export as text.

PDF and DOCX uploads keep extracted words only. A scanned PDF with no text layer is rejected. Files larger than 5 MB are rejected.

## Messages

Share creates a draft and does not send it. Approve sends only when `SLACK_WEBHOOK_URL` or `GMAIL_ACCESS_TOKEN` is set. Otherwise the draft is marked recorded. A recorded draft was not delivered.

## Copy and quotations

Product copy, rule written answers, and the sample library avoid hyphens. A citation quotes the source passage as stored. An uploaded note that contains a hyphen will show that hyphen inside the quotation.

## Extraction

Decisions and lessons are taken from labelled sections. A note that only says the team decided something, and has no decision section, yields one prose decision. Notes written in another shape can be filed with the right type and still miss a decision or a lesson.

## Workflow file

`n8n/workflow.json` calls this app. It does not contain credentials. Set `APP_URL` in n8n to the running app before activating it. The Model Context Protocol route at `/api/mcp` is also open, with no auth token.
