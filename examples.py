"""Generate drafts for the fictional starter tickets, for review before publishing."""

from app import samples
from engine import analyze
import json

out = {}
for _, title, body in samples:
    result = analyze(title + " " + body, True)
    print(title, result["mode"], result["source"])
    if result["generated"]:
        out[title] = dict(generated=result["generated"], mode="Saved Gemini example")
print(json.dumps(out, indent=2))
