import Welcome, { Logo } from "./welcome";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Inbox,
  BookOpen,
  ChartNoAxesColumn,
  Plus,
  Search,
  Sparkles,
  Check,
  ArrowUpRight,
  Copy,
  Cloud,
  X,
  ChevronRight,
  ArrowLeft,
  FileText,
} from "lucide-react";
const tabs = ["Inbox", "Knowledge base", "Evaluations"];
const status = (t) => t.status || t.route;
function Badge({ s }) {
  return <small className={s.split(" ")[0]}>{s}</small>;
}
function Avatar({ name }) {
  return (
    <i
      style={{
        background: ["#ffe5ca", "#dbedff", "#fce0eb", "#cdeee5", "#e7e0ff"][
          name.charCodeAt(0) % 5
        ],
      }}
    >
      {name
        .split(/ +/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()}
    </i>
  );
}
function Steps({ doc }) {
  return (
    <ol>
      {doc.steps.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}
function Report({ results }) {
  const [key, K] = state("Validation");
  const rows = results[key] || Object.values(results)[0];
  const misses = rows.filter((r) => r.actual !== r.expected);
  return (
    <section>
      <h1>Routing evaluations</h1>
      <p>
        Each synthetic ticket has an expected guide or action. The build runs
        these examples through the local search and routing rules. This checks
        routing, not the quality of Gemini’s writing.
      </p>
      <div className="panel">
        <h2>
          {rows.length - misses.length} of {rows.length} matched the expected
          decision
        </h2>
        <p>
          {key === "Validation"
            ? "New synthetic tickets covering all guides, clarification requests and incidents. The routing rules were frozen before this run."
            : key === "Routing audit"
              ? "New phrasing and requests outside the guides. These examples have since informed fixes."
              : key === "Additional tickets"
                ? "Earlier regression tests covering paraphrases and incidents."
                : "Development examples used to adjust the rules. These results do not measure accuracy on real customers."}
        </p>
        {misses.length > 0 && (
          <p>
            Example mismatch — “{misses[0].ticket}” returned {misses[0].actual}.
            Expected {misses[0].expected}.
          </p>
        )}
      </div>
      <h2 style={{ marginTop: 28, marginBottom: 16 }}>Compare test runs</h2>
      <div className="row">
        {Object.keys(results).map((k) => (
          <button
            className={key === k ? "primary" : ""}
            key={k}
            onClick={() => K(k)}
          >
            {k} · {results[k].filter((r) => r.actual === r.expected).length}/
            {results[k].length}
          </button>
        ))}
      </div>
      <table>
        <thead>
          <tr>
            {["Ticket", "Expected", "Actual", "Time (ms)"].map((s) => (
              <th key={s}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...misses, ...rows.filter((r) => r.expected === r.actual)].map(
            (r) => (
              <tr
                key={r.ticket}
                className={r.expected !== r.actual ? "fail" : ""}
              >
                <td>{r.ticket}</td>
                <td>{r.expected}</td>
                <td>{r.actual}</td>
                <td>{r.ms}</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </section>
  );
}
function App() {
  const [guide, G] = state("");
  const [data, D] = state(),
    [page, P] = state(0),
    [id, I] = state(),
    [query, Q] = state(""),
    [filter, F] = state("All tickets"),
    [modal, M] = state(),
    [busy, B] = state(false),
    [notice, N] = state(""),
    [mobile, H] = state(false);
  function toast(s) {
    N(s);
    clearTimeout(window.timer);
    window.timer = setTimeout(() => N(""), 4000);
  }
  useEffect(() => {
    Promise.all(
      ["/api", "/results.json"].map((s) =>
        (window.demoRequest || fetch)(s).then((r) => r.json()),
      ),
    )
      .then(([a, results]) => D({ ...a, results }))
      .catch(() => N("Workspace unavailable. Reload to retry."));
  }, []);
  if (!data) return <section>{notice || "Loading tickets…"}</section>;
  const { tickets, docs } = data;
  const visible = tickets.filter(
    (t) =>
      (filter === "All tickets" || status(t) === filter) &&
      [t.title, t.name, t.body]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const t = visible.find((t) => t.id === id) || visible[0],
    doc = docs.find((d) => d.id === t?.source);
  async function post(action, body) {
    B(true);
    try {
      const r = await (window.demoRequest || fetch)(
        "/api" + (action ? "/" + t.id + "/" + action : ""),
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-UI": "supportiq" },
          body: JSON.stringify(body),
        },
      );
      const j = await r.json();
      if (!r.ok)
        throw Error(
          typeof j.detail === "string"
            ? j.detail
            : "Check the inputs and try again.",
        );
      D({ ...data, ...j });
      M(null);
      if (!action) {
        I(j.tickets[0].id);
        F("All tickets");
        Q("");
        P(0);
        H(true);
      }
      toast(
        action === "sync"
          ? "Case created"
          : action
            ? "Ticket updated"
            : "Ticket analyzed",
      );
    } catch (e) {
      toast(e.message);
    } finally {
      B(false);
    }
  }
  const draft =
    t &&
    "Hi " +
      t.name.split(" ")[0] +
      ",\n\n" +
      (status(t) === "Escalated" || t.route === "Escalated"
        ? "Your ticket is flagged for human review. Please share the time the issue began and any redacted error details."
        : doc
          ? "Please try these steps:\n" +
            (t.generated || doc.steps)
              .map((s, i) => i + 1 + ". " + s)
              .join("\n") +
            "\n\nReference: " +
            doc.id
          : t.reason);
  return (
    <>
      <header>
        <Logo />
        <nav>
          {[Inbox, BookOpen, ChartNoAxesColumn].map((Icon, i) => (
            <button
              key={i}
              className={page === i ? "active" : ""}
              onClick={() => {
                P(i);
                H(false);
              }}
            >
              <Icon />
              {tabs[i]}
            </button>
          ))}
        </nav>
        <aside>
          {window.demoRequest
            ? window.profileName || "Guest demo"
            : data.ai
              ? "Gemini configured"
              : "Local mode"}
        </aside>
        <button className="exit" onClick={() => location.reload()}>
          {window.profileName ? "Sign out" : "Home"}
        </button>
      </header>
      {page === 0 ? (
        <main className={mobile ? "mobile" : ""}>
          <div className="queue">
            <div className="controls">
              <div className="row">
                <h1>
                  Tickets <em>{visible.length}</em>
                </h1>
                <button className="primary" onClick={() => M("new")}>
                  <Plus />
                  New ticket
                </button>
              </div>
              <label className="search">
                <Search />
                <input
                  placeholder="Search tickets…"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
              </label>
              <select
                aria-label="Filter tickets"
                value={filter}
                onChange={(e) => F(e.target.value)}
              >
                {[
                  "All tickets",
                  "Suggested fix",
                  "Needs info",
                  "Escalated",
                  "Resolved",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            {visible.map((a) => (
              <button
                key={a.id}
                className={"ticket " + (t === a ? "selected" : "")}
                onClick={() => {
                  I(a.id);
                  H(true);
                }}
              >
                <div>
                  <div className="row">
                    {a.name}
                    <span>#{1000 + a.id}</span>
                  </div>
                  <b>{a.title}</b>
                  <Badge s={status(a)} />
                </div>
              </button>
            ))}
            {!visible.length && (
              <p style={{ padding: 20 }}>No matching tickets</p>
            )}
          </div>
          <article>
            {t ? (
              <div className="detail" key={t.id}>
                <div className="row">
                  <button className="back" onClick={() => H(false)}>
                    <ArrowLeft />
                    Inbox
                  </button>
                  <span>Ticket #{1000 + t.id}</span>
                  <Badge s={status(t)} />
                </div>
                <h1>{t.title}</h1>
                <div className="meta">
                  <Avatar name={t.name} />
                  {t.name}
                  <span>·</span>
                  {t.category}
                  <span>·</span>
                  <ChartNoAxesColumn
                    color={t.priority === "High" ? "red" : "#dc9020"}
                  />
                  {t.priority} priority
                </div>
                <div className="message">
                  <h3>Customer message</h3>
                  <p className="body">{t.body}</p>
                </div>
                <div className="panel">
                  <div className="row">
                    <h2>
                      <BookOpen />
                      {status(t) === "Escalated" || t.route === "Escalated"
                        ? "Human review requested"
                        : doc
                          ? "Recommended steps"
                          : "Ask the customer"}
                    </h2>
                    <span>{t.mode}</span>
                  </div>
                  {status(t) === "Escalated" || t.route === "Escalated" ? (
                    <p>
                      Review the impact and collect redacted logs before
                      proceeding.
                    </p>
                  ) : (
                    !doc && <p>{t.reason}</p>
                  )}
                  {doc &&
                    status(t) !== "Escalated" &&
                    t.route !== "Escalated" && (
                      <>
                        <Steps
                          doc={t.generated ? { steps: t.generated } : doc}
                        />
                        <button className="source" onClick={() => M(doc)}>
                          <FileText />
                          Source · {doc.title}
                          <ChevronRight />
                        </button>
                      </>
                    )}
                </div>
                <div className="actions">
                  <button className="primary" onClick={() => M("reply")}>
                    <Copy />
                    Draft reply
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      post(status(t) === "Resolved" ? "Reopened" : "Resolved")
                    }
                  >
                    <Check />
                    {status(t) === "Resolved" ? "Reopen" : "Resolve"}
                  </button>
                  {!["Resolved", "Escalated"].includes(status(t)) && (
                    <button disabled={busy} onClick={() => post("Escalated")}>
                      <ArrowUpRight />
                      Escalate
                    </button>
                  )}
                  {data.sf && (
                    <button onClick={() => M("sf")}>
                      <Cloud />
                      {t.case ? "Case linked" : "Salesforce"}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p>Select a ticket by changing your filters.</p>
            )}
          </article>
        </main>
      ) : page === 1 ? (
        <section>
          <h1>Knowledge base</h1>
          <p>{docs.length} troubleshooting guides</p>
          <label className="search">
            <Search />
            <input
              placeholder="Search guides…"
              value={guide}
              onChange={(e) => G(e.target.value)}
            />
          </label>
          {docs
            .filter((d) =>
              (d.title + " " + d.keywords)
                .toLowerCase()
                .includes(guide.toLowerCase()),
            )
            .map((d) => (
              <details key={d.id}>
                <summary>
                  {d.id} · {d.title}
                </summary>
                <Steps doc={d} />
              </details>
            ))}
        </section>
      ) : (
        <Report results={data.results} />
      )}
      {modal && (
        <div
          className="shade"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !busy) M(null);
          }}
        >
          <div role="dialog" aria-modal="true" className="dialog">
            <button disabled={busy} className="close" onClick={() => M(null)}>
              <X />
            </button>
            {modal === "new" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  post("", Object.fromEntries(new FormData(e.target)));
                }}
              >
                <h2>New ticket</h2>
                <p>
                  Use sample data only.{" "}
                  {window.demoRequest &&
                    (window.profileName
                      ? "Tickets are saved in this browser. "
                      : "Tickets stay in this tab. ")}{" "}
                  {data.ai
                    ? "The subject and description may go to Gemini. Leave out private details."
                    : "New tickets use local guides without live Gemini."}
                </p>
                Requester
                <input name="name" required autoFocus maxLength="60" />
                Subject
                <input name="title" required maxLength="150" />
                Description
                <textarea name="body" required maxLength="3500" />
                <button disabled={busy} className="primary">
                  <Sparkles />
                  {busy ? "Analyzing…" : "Analyze ticket"}
                </button>
              </form>
            ) : modal === "reply" ? (
              <>
                <h2>Draft reply</h2>
                <textarea id="draft" defaultValue={draft} />
                <button
                  className="primary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        document.querySelector("#draft").value,
                      );
                      toast("Copied");
                    } catch {
                      document.querySelector("#draft").select();
                      toast("Use your keyboard to copy the selected text");
                    }
                  }}
                >
                  Copy reply
                </button>
              </>
            ) : modal === "sf" ? (
              <>
                <h2>Salesforce Case</h2>
                <p>
                  {t.case ||
                    (data.sf
                      ? "Send the subject, description and priority to your connected Salesforce org?"
                      : "Set SF_URL and SF_TOKEN on the server and restart to enable case creation.")}
                </p>
                {data.sf && !t.case && (
                  <button disabled={busy} onClick={() => post("sync")}>
                    Create case
                  </button>
                )}
              </>
            ) : (
              <>
                <h2>
                  {modal.id} · {modal.title}
                </h2>
                <Steps doc={modal} />
              </>
            )}
          </div>
        </div>
      )}
      {notice && <output>{notice}</output>}
    </>
  );
}
function Root() {
  const [open, set] = state(false);
  return open ? <App /> : <Welcome enter={() => set(true)} />;
}
createRoot(document.getElementById("root")).render(<Root />);
