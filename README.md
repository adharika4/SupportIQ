# SupportIQ

SupportIQ helps support engineers turn a technical ticket into an editable customer reply. It finds a relevant troubleshooting guide, suggests steps and links to the source for review.

[Try the demo](https://supportiq-adharika.nutmegcacao128.chatgpt.site) · [Deploy with Gemini](DEPLOY.md) · [View evaluation results](REPORT.md)

## Try it

Select **Explore demo** and open Maya’s HTTP 429 ticket. Compare the recommended steps with the linked guide, then select **Draft reply** to edit and copy the response.

The demo includes five saved Gemini examples. New tickets use local search in your browser. Live Gemini generation is available through the Python backend.

![SupportIQ inbox showing a rate-limit ticket, recommended steps and the source guide](inbox.png)

## Key features

- **Ticket triage** assigns a category and priority, asks for missing details and flags potential incidents for human review.
- **Guide search** ranks 32 sample guides using TF-IDF and cosine similarity.
- **Gemini integration** uses the retrieved guides to generate three ticket-specific steps. If the service is unavailable, SupportIQ shows the matching guide’s steps.
- **Salesforce integration** lets you create a Case after reviewing the ticket and confirming the action in the local app.

## Run locally

Use Python 3.12. The React frontend is already built.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

On Windows PowerShell, replace the activation command with `.venv\Scripts\Activate.ps1`. Open [localhost:8000](http://localhost:8000).

For optional integrations, copy `.env.example` to `.env` and restart the server after adding your settings.

| Setting | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Send eligible ticket subjects, descriptions and retrieved guides to Gemini for live generation. |
| `SF_URL` and `SF_TOKEN` | Connect a Salesforce sandbox using its instance URL and an OAuth token with Case creation access. |

Use sample data and keep `.env` private. The local app has a shared SQLite inbox without authentication. For a public demo, follow the [Render deployment guide](DEPLOY.md).
