# SupportIQ

SupportIQ helps support engineers decide whether to suggest a fix, ask for more details or escalate a ticket. Each suggested fix links to the troubleshooting guide behind it so the engineer can check the advice before replying.

[Explore the interactive demo](https://supportiq-adharika.nutmegcacao128.chatgpt.site) · [View routing evaluations](REPORT.md)

![SupportIQ inbox showing an HTTP 429 ticket, recommended steps and the source guide](inbox.png)

## System architecture

The Python backend uses retrieval-augmented generation (RAG). It searches 32 troubleshooting guides before asking Gemini to draft a response.

```mermaid
flowchart TD
    A[React ticket inbox] --> B[FastAPI analysis endpoint]
    B --> C[TF-IDF and cosine similarity]
    K[(32 troubleshooting guides)] --> C
    C --> D{Routing rules}
    D -->|Possible incident| E[Flag for human review]
    D -->|Weak or ambiguous match| F[Ask for more details]
    D -->|Clear match| G[Gemini receives ticket and top two guides]
    G --> H[Check source ID and step format]
    H -->|Source agrees| I[Show three steps and linked guide]
    H -->|Source disagrees| F
    I --> J[Engineer reviews and edits reply]
```

If Gemini is unavailable or returns malformed steps, SupportIQ displays the original guide’s instructions. The [browser demo](https://supportiq-adharika.nutmegcacao128.chatgpt.site) uses local retrieval for new tickets and includes five saved Gemini examples.

## How ticket details change the recommendation

| Customer report | SupportIQ decision |
| --- | --- |
| Our nightly sync started returning HTTP 429 after we increased the batch size. | **Ask for details.** The two closest guides score too similarly to recommend one. |
| Our nightly API sync started returning HTTP 429 (Too Many Requests) after we increased the batch size. | **Suggest a fix.** The added context points to KB-101, *Handling API rate limits*. |
| Same API error, with “All users are affected.” | **Escalate.** Widespread impact takes priority over the guide match. |

For the second ticket, SupportIQ suggests checking the `Retry-After` header, pausing the sync and testing one safe request before gradually increasing concurrency.

The engineer can edit and copy a reply, escalate the ticket or mark it resolved. The local app stores tickets in SQLite and can create a Salesforce Case after the engineer confirms.
