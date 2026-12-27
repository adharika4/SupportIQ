"""Generate the evaluation view from labeled examples, separately from guide data."""

import json, sys, time
from pathlib import Path
from engine import analyze
from holdout import examples

ROOT = Path(__file__).parent
cases = json.loads((ROOT / "development.json").read_text())
additional = [dict(ticket=q, expected=answer) for q, answer in examples]


def run(live=False, guarded=True, strict=True, dataset=None):
    rows = []
    for case in cases if dataset is None else dataset:
        start = time.perf_counter()
        result = analyze(case["ticket"], live, guarded, strict)
        rows.append(
            dict(
                **case,
                actual=result["source"] or result["route"],
                mode=result["mode"],
                ms=round((time.perf_counter() - start) * 1000, 2)
            )
        )
    return rows


audit = json.loads((ROOT / "audit.json").read_text())
validation = json.loads((ROOT / "validation.json").read_text())


def report():
    return {
        "Validation": run(dataset=validation),
        "Routing audit": run(dataset=audit),
        "Additional tickets": run(dataset=additional),
        "Nearest article": run(guarded=False),
        "Score + risk": run(strict=False),
        "Guarded retrieval": run(),
    }


def save():
    results = report()
    (ROOT / "static/results.json").write_text(json.dumps(results, indent=2))
    return results


if __name__ == "__main__":
    results = save()
    if "--live" in sys.argv:
        results["Live model"] = run(live=True)
    for key, rows in results.items():
        print(
            key, len(rows), [r["ticket"] for r in rows if r["expected"] != r["actual"]]
        )
