# SupportIQ routing evaluation

Each test supplies a ticket and an expected guide ID, clarification request or escalation. The evaluator compares the decision with the label. These checks measure local routing on synthetic tickets. They do not measure Gemini's wording or customer resolution rates.

## Validation on 80 new tickets

The router matched **73 of 80 expected decisions (91.25%)** on a [separate synthetic set](validation.json) labeled before running the unchanged router. Each of the 32 guides had two new questions. The other 16 tickets covered unclear requests and incidents.

| Expected action | Matches | Total |
| --- | ---: | ---: |
| Choose the correct guide | 57 | 64 |
| Ask for clarification | 8 | 8 |
| Escalate | 8 | 8 |

All seven misses asked for more details. They covered report access, email alerts, single sign-on, invoices, duplicate contacts and API payload size. These results measure routing on this particular mix of examples. They do not establish production accuracy or whether an issue was resolved.

The four sets contain 188 distinct ticket texts in total. The original 108 informed development and are excluded from the validation score.

## What the audit caught

On the first run, 15 of 20 [audit cases](audit.json) matched. Four changes corrected four misses.

| Problem | Change |
| --- | --- |
| A report of HTTP 429 got a clarification question because “page” also matched the browser guide. | An explicit, recognized error code now counts more than general context words. |
| A company-wide access failure missed the escalation rule. | A group description paired with a failure signal can trigger incident review. |
| Exporting a single row was misread as a stuck export. | Separate procedural requests from failure reports. |
| A Slack channel rename triggered reconnection steps. | Require evidence of a fault before suggesting a troubleshooting-only guide for a how-to question. |

The rerun matched 19 of the same 20 labels. The remaining ticket reports meetings two hours early. The system requests clarification instead of recommending the time-zone guide. These examples informed the changes, so the rerun is a regression check.

## Reproduce the evaluation

Run `python evaluate.py` to refresh [the per-ticket results](static/results.json). The Evaluations tab calculates its counts and mismatches from those rows. The [development set](development.json) and [additional tickets](holdout.py) were also used during tuning. The three strategies in the development set run on the same tickets and differ in how they apply thresholds, incident checks and ambiguity rules.

After `python demo.py --hosted` and `python build_site.py`, run `node check_site.mjs` to compare the JavaScript router with Python and exercise model response validation. Agreement checks implementation consistency, not correctness of the labels.
