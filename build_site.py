"""Create a self-contained Sites worker after running python demo.py --hosted."""

from pathlib import Path
import json
from engine import MODEL, PROMPT

dist = Path("dist")
types = {
    "index.html": "text/html",
    "app.js": "text/javascript",
    "style.css": "text/css",
    "results.json": "application/json",
    "demo.js": "text/javascript",
}
assets = {name: [mime, (dist / name).read_text()] for name, mime in types.items()}
router = assets["demo.js"][1].removesuffix(Path("demo.js").read_text())
assert '"ai": true' in router and "function rank(" in router and "window.demoRequest" not in router
out = dist / "server"
out.mkdir(exist_ok=True)
(out / "index.js").write_text(
    "const assets="
    + json.dumps(assets)
    + ";\n"
    + "const modelName="
    + json.dumps(MODEL)
    + ", instructions="
    + json.dumps(PROMPT)
    + ";\n"
    + router
    + "\n"
    + Path("worker.js").read_text()
)
