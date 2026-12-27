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
  data.docs = seed.docs;
  // Refresh old built-in examples without changing user-created tickets.
  for (const ticket of data.tickets) {
    const original = seed.tickets.find(
      (t) =>
        t.id === ticket.id &&
        t.title === ticket.title &&
        t.body === ticket.body,
    );
    if (original) Object.assign(ticket, original);
  }
  if (opts) {
    if (path === "/api") {
      const ticket = JSON.parse(opts.body);
      for (const key of ["name", "title", "body"]) {
        ticket[key] = ticket[key]?.trim();
        if (!ticket[key])
          return Response.json(
            { detail: "Fill in all fields." },
            { status: 422 },
          );
      }
      const text = ticket.title + " " + ticket.body;
      let analysis;
      if (matches("secret", text)) {
        analysis = {
          ...rank(text).result,
          mode: "Local only · sensitive input",
        };
      } else if (seed.ai) {
        try {
          const response = await fetch("/analyze", {
            method: "POST",
            signal: AbortSignal.timeout(48000),
            headers: {
              "Content-Type": "application/json",
              "X-UI": "supportiq",
            },
            body: JSON.stringify({ title: ticket.title, body: ticket.body }),
          });
          if (response.status >= 500 || response.status === 429)
            throw Error("Unavailable");
          if (!response.ok) return response;
          analysis = await response.json();
        } catch {
          analysis = { ...rank(text).result, mode: "Local fallback" };
        }
      } else {
        analysis = rank(text).result;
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
