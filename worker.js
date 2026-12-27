// Sites entry point. build_site.py prepends the public assets, model and shared router.
const attempts = [];
function available() {
  const now = Date.now();
  while (attempts.length && attempts[0] <= now - 86400000) attempts.shift();
  if (attempts.length >= 60 || attempts.at(-5) > now - 60000) return false;
  attempts.push(now);
  return true;
}
const respond = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
async function handleTicket(request, env) {
  if (
    request.method !== "POST" ||
    request.headers.get("X-UI") !== "supportiq" ||
    !request.headers.get("content-type")?.startsWith("application/json") ||
    request.headers.get("Sec-Fetch-Site") === "cross-site"
  )
    return respond({ detail: "Invalid request" }, 403);
  const size = Number(request.headers.get("content-length"));
  if (size > 24576) return respond({ detail: "Ticket too long" }, 413);
  let title, body;
  try {
    const input = await request.json();
    if (Object.keys(input).length !== 2) throw Error();
    title = input.title.trim();
    body = input.body.trim();
    if (!title || title.length > 150 || !body || body.length > 3500)
      throw Error();
  } catch {
    return respond(
      { detail: "Enter a subject and description within the size limits." },
      422,
    );
  }
  const ticket = title + " " + body;
  const { result, articles } = rank(ticket);
  if (!result.source) return respond(result);
  if (matches("secret", ticket))
    return respond({ ...result, mode: "Local only · sensitive input" });
  const fallback = (why) =>
    respond({ ...result, mode: "Local fallback", fallback: why });
  if (!env.GEMINI_API_KEY) return fallback("unconfigured");
  if (!available()) return fallback("budget");
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    modelName +
    ":generateContent";
  try {
    const r = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [
          {
            role: "user",
            parts: [{ text: JSON.stringify({ ticket, articles }) }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0,
          maxOutputTokens: 1024,
        },
      }),
    });
    if (!r.ok) return fallback("provider-" + r.status);
    const output = await r.json();
    const selection = JSON.parse(output.candidates[0].content.parts[0].text);
    if (!Object.hasOwn(selection, "id")) return fallback("format");
    if (selection.id !== result.source)
      return respond({
        ...result,
        category: "General",
        route: "Needs info",
        priority: "Low",
        source: null,
        reason:
          "The guide match is uncertain. Can you confirm the affected feature and exact error code?",
        mode: "Gemini + retrieval",
      });
    const steps = selection.steps;
    if (
      !Array.isArray(steps) ||
      steps.length !== 3 ||
      new Set(steps).size !== 3 ||
      steps.some(
        (s) =>
          typeof s !== "string" ||
          s.trim().length < 5 ||
          s.length > 320 ||
          matches("unsafe", s) ||
          matches("secret", s),
      )
    )
      return fallback("validation");
    return respond({ ...result, generated: steps, mode: "Gemini + retrieval" });
  } catch {
    return fallback("request");
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/analyze") return handleTicket(request, env);
    if (path === "/healthz")
      return respond({
        ok: true,
        gemini_configured: Boolean(env.GEMINI_API_KEY),
        guides: seed.docs.length,
      });
    const name = path === "/" ? "index.html" : path.slice(1);
    if (!Object.hasOwn(assets, name))
      return new Response("Not found", { status: 404 });
    const [type, body] = assets[name];
    return new Response(request.method === "HEAD" ? null : body, {
      headers: {
        "Content-Type": type + "; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  },
};
