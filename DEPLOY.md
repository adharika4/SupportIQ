# Deploy SupportIQ with live Gemini

[Create a Render Blueprint from this repository](https://dashboard.render.com/blueprint/new?repo=https://github.com/adharika4/SupportIQ)

1. In [Google AI Studio](https://aistudio.google.com/apikey), create a fresh Gemini key. Revoke any key previously shared in chat. Use a dedicated project and review its API limits and billing before sharing the site.
2. Sign into [Render](https://dashboard.render.com/) with GitHub. Select **New → Blueprint**, connect **adharika4/SupportIQ** and select **main**. Leave the blueprint path as **render.yaml**.
3. Name the blueprint **supportiq**. Paste the key into the **GEMINI_API_KEY** secret prompt on Render. Keep it out of GitHub and browser code. Review the free web service and deploy.
4. Once the service is live, open its **onrender.com** URL. Select **Explore demo → New ticket**. Use a fictional requester, subject **HTTP 429** and description **API sync fails with too many requests**. Click **Analyze ticket**.
5. Look for **Gemini + retrieval** with three steps and the linked rate-limit guide. Starter tickets use local guides. **Local fallback** means the key is absent, the request limit was reached, or generation failed. **Local retrieval** is expected for unclear or urgent tickets.

If Blueprint is unavailable, choose **New → Web Service** and select the same repo, branch and Python runtime. Leave the root directory empty. Use the following settings from [render.yaml](render.yaml).

| Setting | Value |
| --- | --- |
| Build command | `pip install -r requirements.txt && python demo.py --hosted` |
| Start command | `python -m uvicorn hosted:app --host 0.0.0.0 --port $PORT --workers 1` |
| Health check path | `/healthz` |
| PYTHON_VERSION | `3.12.10` |
| GEMINI_API_KEY | Your private Render environment variable |

The React bundle is checked in. A single Python service serves it and handles analysis. The existing Sites deployment runs independently of Render. The free instance can take time to wake after inactivity.

## Public demo boundaries

- Use synthetic tickets. The subject and description go to the server and may go to Gemini with two articles. The requester field stays in the browser. Never include private data in ticket text.
- Guest tickets stay in the tab. Signed-in workspaces are encrypted in the browser on that specific origin. Browser profiles do not authenticate callers to the public endpoint. The public service has no shared ticket database or Salesforce connection. Keep the separate SQLite server (`app:app`) local.
- This demo allows up to 5 eligible analyses per minute and 60 per rolling day across all visitors per process. A transient failure can trigger one retry. Counters reset on restart. Anyone can use up the allowance. Set provider-side quotas for cost control.
- Visit `/healthz` to check whether the key is configured. Only a new ticket confirms the key works. If the default model is unavailable to your account, set **GEMINI_MODEL** to a text model supported by your Gemini project.


## Sites build

Run `npm ci && npm run build`, then `python demo.py --hosted`, `python build_site.py` and `node check_site.mjs`. The worker bundle is `dist/server/index.js`. Set `GEMINI_API_KEY` as a server secret in Sites. The worker uses the same soft request limits per isolate as the Render process. Isolates can restart or scale independently, so these limits do not provide a global spending cap. Use provider quotas and synthetic data.
