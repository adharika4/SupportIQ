import React, { useState } from "react";
import {
  Send,
  ArrowRight,
  BookOpen,
  Inbox,
  FileCheck2,
  ArrowLeft,
} from "lucide-react";
export function Logo() {
  return (
    <strong>
      <span>
        <Send />
      </span>
      SupportIQ
    </strong>
  );
}
function Sky() {
  return (
    <svg
      className="sky"
      viewBox="0 0 1440 720"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="haze" x2="0" y2="1">
          <stop stopColor="#dbeaff" />
          <stop offset=".65" stopColor="#fff3df" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="mist">
          <stop stopColor="#f7faff" />
          <stop offset=".37" stopColor="#f7faff" stopOpacity=".93" />
          <stop offset=".79" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wing" x2=".75" y2="1">
          <stop stopColor="#7eb4ff" />
          <stop offset="1" stopColor="#2456dc" />
        </linearGradient>
        <linearGradient id="front" x2=".4" y2="1">
          <stop stopColor="#517df0" />
          <stop offset="1" stopColor="#143e97" />
        </linearGradient>
      </defs>
      <path fill="url(#haze)" d="M0 0H1440V720H0Z" />
      <circle cx="1175" cy="365" r="134" fill="#fffcef" />
      <g fill="#fff" opacity=".8">
        <path d="M680 211q45-22 102-22q62-93 136-19q44-13 89 28Z" />
        <path d="M1208 302q26-22 68-24q49-79 107-23q40-7 85 26Z" />
        <path d="M650 421q86-45 155-34q68-91 141-14l96 26Z" />
      </g>
      <path
        fill="#c8dafa"
        d="M0 633L630 507 777 533 955 447 1024 468 1140 413 1240 460 1440 365V720H0Z"
      />
      <path
        fill="#a2c1fa"
        d="M0 680L675 589 857 517 938 531 1052 492 1164 523 1372 397 1440 421V720H0Z"
      />
      <path
        fill="#749ff3"
        d="M0 710L639 590 816 568 976 602 1200 507 1295 494 1440 425V720H0Z"
      />
      <path fill="#4879df" d="M0 720L785 649 1065 554 1225 590 1440 498V720Z" />
      <path fill="url(#front)" d="M0 720Q607 572 881 636T1440 543V720Z" />
      <path fill="#153f92" d="M942 720Q1190 678 1440 574V720Z" />
      <path fill="url(#mist)" d="M0 0H1440V720H0Z" />
      <path
        d="M590 566C788 561 930 357 822 362S784 566 1013 319"
        fill="none"
        stroke="#3a69c8"
        strokeWidth="3"
        strokeDasharray="9 11"
        strokeLinecap="round"
      />
      <g transform="translate(870 127) rotate(-6 185 111)">
        <path fill="url(#wing)" d="M0 99L382 0 126 147Z" />
        <path fill="#143d9b" d="M126 147L382 0 152 230Z" />
        <path fill="#82aafa" d="M152 230L170 160 382 0Z" />
        <path fill="url(#front)" d="M170 160L382 0 299 239Z" />
        <path fill="#f7fbff" d="M126 147L382 0 110 140Z" />
      </g>
    </svg>
  );
}
export default function Welcome({ enter }) {
  const [page, set] = useState("home"),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const signup = page === "create",
    demo = !!window.demoRequest;
  function go(p) {
    set(p);
    E("");
  }
  async function submit(e) {
    e.preventDefault();
    B(true);
    try {
      const f = new FormData(e.currentTarget);
      await window.unlock(
        f.get("name").trim().toLowerCase(),
        f.get("password"),
        signup,
      );
      enter();
    } catch (err) {
      E(err.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="welcome">
      <div className="hero">
        <Sky />
        <div className="top">
          <Logo />
          {page === "home" ? (
            demo && (
              <button onClick={() => go("login")}>
                Sign in <ArrowRight />
              </button>
            )
          ) : (
            <button onClick={() => go("home")}>
              <ArrowLeft />
              Back
            </button>
          )}
        </div>
        {page === "home" ? (
          <div className="intro">
            <div className="eyebrow">Technical support workspace</div>
            <h1>
              From ticket to
              <br />
              <span>clear next steps.</span>
            </h1>
            <p>
              Find the right guide, review a suggested fix and draft a reply
              your customer can follow.
            </p>
            <div className="cta">
              <button
                className="primary"
                onClick={() => (demo ? go("create") : enter())}
              >
                {demo ? "Get started" : "Open workspace"} <ArrowRight />
              </button>
              {demo && <button onClick={enter}>Explore demo</button>}
            </div>
          </div>
        ) : (
          <form className="auth" onSubmit={submit}>
            <h1>{signup ? "Create a workspace" : "Sign in"}</h1>
            <p>
              {signup
                ? "Your tickets are encrypted in this browser. Clearing site data removes them. Use a unique password."
                : "Open a workspace saved in this browser."}
            </p>
            <label>
              Workspace name
              <input
                name="name"
                autoFocus
                required
                pattern="[A-Za-z0-9_]{3,32}"
                title="3–32 letters, numbers or underscores"
                autoComplete="username"
                placeholder="e.g. support_team"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete={signup ? "new-password" : "current-password"}
                minLength="10"
                required
                placeholder="At least 10 characters"
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? "Opening…" : signup ? "Create workspace" : "Sign in"}
              <ArrowRight />
            </button>
            <button
              type="button"
              className="link"
              onClick={() => go(signup ? "login" : "create")}
            >
              {signup
                ? "Already registered? Sign in"
                : "New here? Create a workspace"}
            </button>
            <button type="button" className="link" onClick={enter}>
              Explore as guest
            </button>
          </form>
        )}
      </div>
      <div className="features">
        {[
          [Inbox, "Review the ticket", "See the issue and who it affects."],
          [BookOpen, "Check the source", "Search 32 troubleshooting guides."],
          [FileCheck2, "Prepare a reply", "Edit each response before sharing."],
        ].map(([Icon, title, desc]) => (
          <div key={title}>
            <Icon />
            <div>
              <b>{title}</b>
              <p>{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
