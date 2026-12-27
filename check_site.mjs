import assert from "node:assert/strict";
import fs from "node:fs";
const source = fs.readFileSync("dist/server/index.js", "utf8");
const worker = (
  await import(
    "data:text/javascript;base64," + Buffer.from(source).toString("base64")
  )
).default;
const all = JSON.parse(fs.readFileSync("static/results.json"));
async function submit(title, body = ".", env = {}) {
  return worker
    .fetch(
      new Request("https://example.com/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-UI": "supportiq" },
        body: JSON.stringify({ title, body }),
      }),
      env,
    )
    .then((r) => r.json());
}
let checked = 0;
for (const name of [
  "Validation",
  "Guarded retrieval",
  "Additional tickets",
  "Routing audit",
]) {
  for (const row of all[name]) {
    const actual = await submit(row.ticket);
    assert.equal(actual.source || actual.route, row.actual, row.ticket);
    checked++;
  }
}
console.log("Browser/worker and Python agree on", checked, "routes");
const mockKey = { GEMINI_API_KEY: "test" };
globalThis.fetch = async () => {
  throw Error("Unexpected external call");
};
assert.equal(
  (await submit("API 429", "My access token: abcdefg", mockKey)).mode,
  "Local only · sensitive input",
);
const setAnswer = (ans) =>
  (globalThis.fetch = async () =>
    Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(ans) }] } }],
    }));
setAnswer({
  id: "KB-101",
  steps: ["Check the status.", "Wait before retrying.", "Try one call."],
});
assert.equal(
  (await submit("429", "API limit", mockKey)).mode,
  "Gemini + retrieval",
);
setAnswer({
  id: "KB-101",
  steps: ["Share your password", "Retry later.", "Test once."],
});
assert.equal(
  (await submit("429", "API limit", mockKey)).mode,
  "Local fallback",
);
setAnswer({ id: null });
assert.equal((await submit("429", "API limit", mockKey)).route, "Needs info");
console.log("Worker model response checks passed");
