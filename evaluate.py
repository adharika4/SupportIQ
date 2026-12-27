import json, time, sys
from engine import analyze, extra

cases = [
    ("429 too many requests", 101),
    ("API throttled during sync", 101),
    ("forgot my password", 102),
    ("reset link expired", 102),
    ("lost my authenticator", 103),
    ("2FA code rejected", 103),
    ("OAuth invalid_grant", 104),
    ("401 refresh token expired", 104),
    ("invalid csv column", 105),
    ("import failed on header", 105),
    ("webhook timeout", 106),
    ("callback delivery failure", 106),
    ("report permission denied", 107),
    ("dashboard visibility", 107),
    ("Need help", 0),
    ("broken again", 0),
    ("change billing address", 0),
    ("login", 0),
    ("token or password", 0),
    ("CSV or webhook", 0),
    ("all users seeing 429", -1),
    ("account compromised password reset", -1),
    ("webhook data leak", -1),
    ("production down", -1),
    ("please reset my subscription", 0),
    ("I forgot my username", 0),
]


cases.extend((q, i) for i, row in enumerate(extra, 108) for q in row[6:])


def run(live=False, guarded=True, strict=True):
    rows = []
    for ticket, target in cases:
        expected = (
            f"KB-{target}"
            if target > 0
            else "Needs info" if target == 0 else "Escalated"
        )
        start = time.perf_counter()
        a = analyze(ticket, live, guarded, strict)
        rows.append(
            dict(
                ticket=ticket,
                expected=expected,
                actual=a["source"] or a["route"],
                mode=a["mode"],
                ms=round((time.perf_counter() - start) * 1000, 2),
            )
        )
    return rows


if __name__ == "__main__":
    results = {
        "Nearest article": run(guarded=False),
        "Score + risk": run(strict=False),
        "Guarded retrieval": run(),
    }
    if "--live" in sys.argv:
        import os

        assert os.getenv("GEMINI_API_KEY")
        results["Model check"] = run(True)
    with open("static/results.json", "w") as out:
        json.dump(results, out, indent=2)
    for key, rows in results.items():
        print(
            key, len(rows), [r["ticket"] for r in rows if r["expected"] != r["actual"]]
        )
