"""Export only synthetic fixtures and the trained TF-IDF weights for static hosting."""

import os, tempfile, json, shutil, sys
from pathlib import Path

tmp = tempfile.TemporaryDirectory()
os.environ["SUPPORT_DB"] = tmp.name + "/seed.db"
from app import state
from engine import vectorizer, matrix, policy
from evaluate import save

save()

data = state()
data.update(ai="--hosted" in sys.argv, sf=False)
out = Path("dist")
out.mkdir(exist_ok=True)
for name in ["app.js", "results.json", "style.css"]:
    shutil.copyfile("static/" + name, out / name)
index = (
    Path("static/index.html")
    .read_text()
    .replace('href="/', 'href="./')
    .replace(
        '<script src="/app.js">',
        '<script src="./demo.js"></script><script src="./app.js">',
    )
)
(out / "index.html").write_text(index)
model = dict(
    policy=policy,
    vocab=vectorizer.get_feature_names_out().tolist(),
    weights=vectorizer.idf_.tolist(),
    vectors=matrix.toarray().tolist(),
)
(out / "demo.js").write_text(
    "const seed="
    + json.dumps(data)
    + ", indexModel="
    + json.dumps(model)
    + ";\n"
    + Path("routing.js").read_text()
    + "\n"
    + Path("demo.js").read_text()
)
