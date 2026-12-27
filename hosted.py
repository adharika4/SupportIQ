"""Single-process public portfolio demo. No access to the local inbox or CRM."""

from collections import deque
from pathlib import Path
import os
from threading import Lock
from time import monotonic

from fastapi import FastAPI, Header, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from engine import analyze

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
attempts = deque()
lock = Lock()


class Problem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=150)
    body: str = Field(min_length=1, max_length=3500)


def allow_generation():
    """Bound model use across visitors on a single instance. Restarts reset it."""
    with lock:
        now = monotonic()
        while attempts and attempts[0] <= now - 86400:
            attempts.popleft()
        if len(attempts) >= 60 or (len(attempts) >= 5 and attempts[-5] > now - 60):
            return False
        attempts.append(now)
        return True


@app.get("/healthz")
def health():
    return {"ok": True, "gemini_configured": bool(os.getenv("GEMINI_API_KEY"))}


@app.post("/analyze")
def suggest(problem: Problem, x_ui: str = Header(default="")):
    if x_ui != "supportiq":
        raise HTTPException(403)
    ticket = problem.title + " " + problem.body
    result = analyze(ticket)
    if result["source"]:
        if os.getenv("GEMINI_API_KEY") and allow_generation():
            return analyze(ticket, live=True)
        result["mode"] = "Local fallback"
    return result


app.mount(
    "/",
    StaticFiles(directory=Path(__file__).with_name("dist"), html=True, check_dir=False),
)
