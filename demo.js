const { vocab, weights, vectors } = indexModel;
function classify(text) {
  const tokens = text.toLowerCase().match(/\w+/g) || [];
  const vector = vocab.map((word, i) => {
    const count = tokens.filter((t) => t === word).length;
    return count ? (1 + Math.log(count)) * weights[i] : 0;
  });
  const scores = vectors.map(
    (row) =>
      row.reduce((sum, x, i) => sum + x * vector[i], 0) /
      (Math.hypot(...vector) || 1),
  );
  const [a, b] = scores.map((_, i) => i).sort((i, j) => scores[j] - scores[i]);
  const doc = seed.docs[a];
  const urgent =
    /\b(breach|compromised|leak(ed)?|data loss|stole|stolen|theft|hacked|outage|production down|all users|everyone|unauthorized access|exposed)\b/i.test(
      text,
    );
  const unclear =
    (doc.category === "Billing" &&
      !/\b(invoice|receipt|payment|card|renewal|declined)\b/i.test(text)) ||
    scores[a] < 0.21 ||
    scores[a] - scores[b] < 0.065 ||
    /\b(cancel|stop|abort)\b/i.test(text) ||
    (a === 1 && !/\b(password|locked out|reset link)\b/i.test(text)) ||
    (scores[b] > 0.15 && /\bor\b/i.test(text));
  const fix = !urgent && !unclear;
  return {
    route: urgent ? "Escalated" : fix ? "Suggested fix" : "Needs info",
    reason: urgent
      ? "Possible incident. Notify the on-call lead and preserve redacted logs."
      : fix
        ? "The ticket matches “" +
          doc.title +
          "”. Verify the symptoms before applying these steps."
        : "Which feature failed, what error appeared and who is affected? Remove secrets and personal data.",
    source: fix ? doc.id : null,
    category: urgent ? "Incident" : fix ? doc.category : "General",
    priority: urgent ? "High" : fix ? "Medium" : "Low",
    mode: "Local retrieval",
  };
}
const enc = new TextEncoder();
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
let current = null;
async function saveWorkspace(data, profile) {
  const iv = random(12);
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    profile.key,
    enc.encode(JSON.stringify(data.tickets)),
  );
  localStorage.setItem(
    profile.name,
    JSON.stringify({
      iv: [...iv],
      salt: [...profile.salt],
      bytes: [...new Uint8Array(bytes)],
    }),
  );
}
window.unlock = async (name, password, create) => {
  const id = "supportiq.v2." + name;
  const stored = JSON.parse(localStorage.getItem(id) || "null");
  if (create && stored)
    throw Error("Workspace already exists in this browser.");
  if (!create && !stored)
    throw Error("Check your workspace name and password.");
  const salt = stored ? new Uint8Array(stored.salt) : random(16);
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const profile = { name: id, key, salt, data: structuredClone(seed) };
  if (create) await saveWorkspace(profile.data, profile);
  else
    try {
      const raw = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(stored.iv) },
        key,
        new Uint8Array(stored.bytes),
      );
      profile.data.tickets = JSON.parse(new TextDecoder().decode(raw));
    } catch {
      throw Error("Check your workspace name and password.");
    }
  current = profile;
  window.profileName = name;
};

window.demoRequest = async (path, opts) => {
  if (path === "/results.json") return fetch("./results.json");
  const data = current
    ? structuredClone(current.data)
    : JSON.parse(sessionStorage.getItem("supportiq.v2") || "null") ||
      structuredClone(seed);
  data.ai = seed.ai;
  if (opts) {
    if (path === "/api") {
      const ticket = JSON.parse(opts.body);
      let analysis;
      if (seed.ai) {
        const response = await fetch("/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-UI": "supportiq" },
          body: JSON.stringify({ title: ticket.title, body: ticket.body }),
        });
        if (!response.ok) return response;
        analysis = await response.json();
      } else {
        analysis = classify(ticket.title + " " + ticket.body);
      }
      data.tickets.unshift({
        ...ticket,
        id: data.tickets[0].id + 1,
        ...analysis,
      });
    } else {
      const [, , id, action] = path.split("/");
      data.tickets.find((t) => t.id === Number(id)).status =
        action === "Reopened" ? null : action;
    }
    if (current) {
      await saveWorkspace(data, current);
      current.data = data;
    } else sessionStorage.setItem("supportiq.v2", JSON.stringify(data));
  }
  return Response.json(data);
};
