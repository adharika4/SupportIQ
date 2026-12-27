# When should SupportIQ suggest a fix?

The experiment measures whether a ticket gets the expected article ID, clarification request or escalation. All tickets are synthetic. No live language model was used for these scores.

| Local strategy | Correct on 76 development examples |
| --- | --- |
| Always return the closest article | 64 |
| Require a minimum similarity of 0.21 and a lead of 0.065, with incident overrides | 72 |
| Also check for ambiguous intent and missing password context | 76 |

The baseline always gives an answer, even for billing questions outside the knowledge base. The second version still mistook “please reset my subscription” for a password reset. The final version checks for password context, treats competing alternatives cautiously and suppresses cancellation instructions. See [per-ticket results](static/results.json) for timings and decisions.

These 76 cases include 50 examples authored alongside the new guides. They are development checks, not independent measurements of accuracy. The additional guides initially caused two false matches on billing requests. The revised rules require invoice or payment context.

## Additional 12 cases

The initial run on 12 additional tickets matched 9. “Someone stole my credentials” missed the incident rule because it recognized “stolen” only. “Cancel the upload” surfaced upload instructions. The incident vocabulary and cancellation check were expanded, with regression tests for both cases. The rerun matched 11. These examples have now influenced the rules and no longer provide an independent accuracy estimate.

| Request | Expected | After fixes |
| --- | --- | --- |
| My ETL has exceeded the API quota | KB-101 | KB-101 |
| Where is my password reset email? | KB-102 | KB-102 |
| I replaced my phone and lost 2FA | KB-103 | KB-103 |
| Authorization returns 401 on token refresh | KB-104 | KB-104 |
| How do I map spreadsheet columns? | KB-105 | Needs info |
| Webhook delivery is stuck | KB-106 | KB-106 |
| My teammate cannot view our report | KB-107 | KB-107 |
| Can I upgrade my plan? | Needs info | Needs info |
| Cancel the upload | Needs info | Needs info |
| Someone stole my credentials | Escalated | Escalated |
| A stolen token was used yesterday | Escalated | Escalated |
| There is an outage on the dashboard | Escalated | Escalated |

The remaining spreadsheet query lacks a direct match for CSV. Asking about file format is sensible here even though the expected label counted it as an error. A future evaluation should allow multiple acceptable decisions, include paraphrases and negations, and use separately reviewed tickets. Exact routing scores do not establish resolution quality, hallucination rate or real-world incident recall.
