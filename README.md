# SupportIQ

SupportIQ helps support engineers decide whether to suggest a fix, ask for more details or escalate a ticket. Each suggested fix links to the troubleshooting guide behind it so the engineer can check the advice before replying.

[Explore the interactive demo](https://supportiq-adharika.nutmegcacao128.chatgpt.site) · [View routing evaluations](REPORT.md)

![SupportIQ inbox showing an HTTP 429 ticket, recommended steps and the source guide](inbox.png)

Choose **Explore demo → New ticket** to try live Gemini with sample data. Eligible ticket subjects and descriptions go to Gemini. The starter tickets use local retrieval.

## System architecture

SupportIQ uses retrieval-augmented generation (RAG). It ranks 32 troubleshooting guides by TF-IDF similarity, gives extra weight to recognized error codes and sends the two closest guides to Gemini when the match is clear.

```mermaid
flowchart TD
    A[React ticket inbox] --> B[Server-side ticket analysis]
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

If Gemini is unavailable or returns malformed steps, SupportIQ displays the original guide’s instructions. The public demo runs on a JavaScript worker. The Python version uses FastAPI. Both use the same guide library, vocabulary, weights and routing policy.

## How ticket details change the recommendation

| Customer report | SupportIQ decision |
| --- | --- |
| Our nightly sync stopped working. | **Ask for details.** There is too little information to identify the cause. |
| Our nightly API sync started returning HTTP 429 (Too Many Requests) after we increased the batch size. | **Suggest a fix.** The added context points to KB-101, *Handling API rate limits*. |
| Same API error, with “All users are affected.” | **Escalate.** Widespread impact takes priority over the guide match. |

For the second ticket, SupportIQ suggests checking the `Retry-After` header, pausing the sync and testing one safe request before gradually increasing concurrency.

The engineer can edit and copy a reply, escalate the ticket or mark it resolved. The local app stores tickets in SQLite and can create a Salesforce Case after the engineer confirms.
