import os, sqlite3, json, re
from contextlib import closing
from pathlib import Path
import httpx
from fastapi import FastAPI, HTTPException, Header
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from engine import analyze, docs

app = FastAPI()
db = os.getenv("SUPPORT_DB", "tickets.db")
samples = [
    (
        "Maya Chen",
        "API requests returning 429",
        "Our nightly sync started failing with HTTP 429 (Too Many Requests) after we increased the batch size. How can we keep the sync running without hitting the rate limit?",
    ),
    (
        "Noah Patel",
        "Unable to sign in with MFA",
        "I lost my phone and cannot get the authenticator verification code.",
    ),
    (
        "Ava Brooks",
        "Workspace unavailable",
        "Production down for all users since this morning.",
    ),
    ("Eli Wilson", "Something went wrong", "I tried again but it still doesn't work."),
    (
        "Isla Davis",
        "CSV import keeps failing",
        "CSV upload failed with invalid column header errors.",
    ),
    (
        "Leo Park",
        "Webhook delivery timeout",
        "Our webhook endpoint times out during delivery.",
    ),
    ("Zoe Green", "Missing sales dashboard", "Permission denied on the report folder."),
]


def insert(conn, name, title, body, live=False):
    data = dict(name=name, title=title, body=body, **analyze(title + " " + body, live))
    conn.execute("insert into tickets(data) values(?)", (json.dumps(data),))


with closing(sqlite3.connect(db)) as conn, conn:
    conn.execute(
        "create table if not exists tickets(id integer primary key autoincrement,data text)"
    )
    if not conn.execute("select count(*) from tickets").fetchone()[0]:
        for sample in reversed(samples):
            insert(conn, *sample)


class Ticket(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=60)
    title: str = Field(min_length=1, max_length=150)
    body: str = Field(min_length=1, max_length=3500)


def salesforce():
    return bool(
        os.getenv("SF_TOKEN")
        and re.fullmatch(
            r"https://[a-zA-Z0-9.-]+\.my\.salesforce\.com", os.getenv("SF_URL", "")
        )
    )


@app.get("/api")
def state():
    with closing(sqlite3.connect(db)) as conn:
        return dict(
            tickets=[
                dict(id=i, **json.loads(s))
                for i, s in conn.execute("select * from tickets order by id desc")
            ],
            docs=docs,
            ai=bool(os.getenv("GEMINI_API_KEY")),
            sf=salesforce(),
        )


@app.post("/api")
def create(t: Ticket):
    with closing(sqlite3.connect(db)) as conn, conn:
        insert(conn, t.name, t.title, t.body, True)
    return state()


@app.post("/api/{i}/{action}")
def update(i: int, action: str, x_ui: str = Header()):
    if x_ui != "supportiq":
        raise HTTPException(403)
    with closing(sqlite3.connect(db, timeout=20)) as conn, conn:
        conn.execute("begin immediate")
        row = conn.execute("select data from tickets where id=?", (i,)).fetchone()
        if not row:
            raise HTTPException(404)
        t = json.loads(row[0])
        if action == "sync" and salesforce() and not t.get("case"):
            try:
                r = httpx.post(
                    os.environ["SF_URL"] + "/services/data/v62.0/sobjects/Case",
                    headers={"Authorization": "Bearer " + os.environ["SF_TOKEN"]},
                    json=dict(
                        Subject=t["title"],
                        Description=t["body"],
                        Priority=t["priority"],
                        Origin="Web",
                    ),
                    timeout=12,
                )
                r.raise_for_status()
                t["case"] = r.json()["id"]
            except (httpx.HTTPError, ValueError, LookupError, TypeError):
                raise HTTPException(
                    502, "Check Salesforce for an existing case before retrying."
                )
        elif action in ("Resolved", "Escalated", "Reopened"):
            t["status"] = action if action != "Reopened" else None
        else:
            raise HTTPException(409)
        conn.execute("update tickets set data=? where id=?", (json.dumps(t), i))
    return state()


app.mount("/", StaticFiles(directory="static", html=True))
