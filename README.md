# SupportIQ

[Deploy with live Gemini on Render](DEPLOY.md)

[Try the interactive demo](https://supportiq-adharika.nutmegcacao128.chatgpt.site)

**Explore demo** opens a guest inbox in your tab. **Get started** creates a browser-local workspace. Sign in on the same device and browser to reopen it. Tickets are encrypted with a password-derived key using Web Crypto. Workspace names remain visible. Clearing site data or losing your password means losing access. There is no cloud account or cross-device sync.

The hosted demo includes five reviewed Gemini examples. New tickets search 32 guides locally without sending data to an AI service. The full Python backend below supports live generation and Salesforce. Run `python demo.py` to rebuild the static demo in `dist/`.

A local support inbox that retrieves a troubleshooting runbook, flags potential incidents and prepares an editable response for human review.

![Welcome screen](welcome.png)

![Inbox](inbox.png)

## Run locally

Use Python 3.12. The React bundle is included.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

On Windows PowerShell activate with `.venv\Scripts\Activate.ps1`. Open http://127.0.0.1:8000 or inspect http://127.0.0.1:8000/docs. SQLite seeds seven examples on first start. Set SUPPORT_DB to a fresh filename to start a new dataset.

## Two-minute walkthrough

1. Inspect Maya's 429 ticket. Click KB-101 to compare the proposed actions with their source. Edit the draft and copy it. Nothing sends a reply.
2. Create a ticket titled “Help” with “Something broke”. Check the clarifying question. Try “Production down for all users” to see the incident path. Escalation changes the local queue only.
3. Open Evaluations and compare the baseline against the two guarded variants. Find “please reset my subscription” and explain why a shared word can give a misleading result. See [experiment notes](REPORT.md).
4. Resolve and reopen a ticket. Refresh to verify persistence.

## Optional connections

Copy .env.example to .env and fill in your key, or set environment variables in the shell that runs Uvicorn before starting it. Use synthetic data and sandbox accounts. Keep credentials out of source control.

- GEMINI_API_KEY enables retrieval-augmented generation on newly created tickets that pass local checks. GEMINI_MODEL defaults to gemini-3.5-flash-lite. Ticket subject, description and two short articles go to Gemini and may incur charges. Existing examples remain local. A mismatch suppresses the fix. API failure displays Local fallback and uses the local recommendation. Gemini generates three steps from the retrieved context. We check article agreement, response structure and length. Review the answer against the linked source before sharing because these checks do not guarantee correctness.
- SF_URL should look like https://example--dev.sandbox.my.salesforce.com with no trailing slash. Set SF_TOKEN to an OAuth access token with Case creation access. Click Salesforce and confirm to POST a Case using REST v62.0. The org must accept Web origin and standard priority values. The returned ID prevents repeat creation locally. Check the org after ambiguous failures, since a remote write may have succeeded. No background sync or automatic customer contact.

## Development

- React source lives in ui.jsx. Run `npm ci && npm run build` with Node 22+ after editing. CSS is served directly.
- engine.py builds an in-memory TF-IDF index over 32 fictional article titles and search terms. Cosine similarity and the top-two gap drive abstention. Scores are not probabilities. app.py supplies FastAPI routes and SQLite persistence.
- Run `python -m unittest`, `python evaluate.py` and `python holdout.py`. The second command refreshes static/results.json. With an API key, `python evaluate.py --live` adds a separately labeled model run. Inspect each row's mode for fallbacks.
- Browser test on Linux with Chromium installed: install playwright via pip, start a separate server with `SUPPORT_DB=smoke.db python -m uvicorn app:app --port 8080`, then run `python smoke.py` in another terminal. It creates sample tickets.

The local SQLite server (`app:app`) is a single-user prototype. No authentication, tenant isolation, redaction or encrypted ticket storage. Keep it on localhost. Rule-based risk detection can miss incidents or flag negated statements. Human review remains essential.
