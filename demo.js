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
window.demoRequest = async (path, opts) => {
  if (path === "/results.json") return fetch("./results.json");
  const data =
    JSON.parse(sessionStorage.getItem("supportiq") || "null") || seed;
  if (opts) {
    if (path === "/api") {
      const ticket = JSON.parse(opts.body);
      data.tickets.unshift({
        ...ticket,
        id: data.tickets[0].id + 1,
        ...classify(ticket.title + " " + ticket.body),
      });
    } else {
      const [, , id, action] = path.split("/");
      data.tickets.find((t) => t.id === Number(id)).status =
        action === "Reopened" ? null : action;
    }
    sessionStorage.setItem("supportiq", JSON.stringify(data));
  }
  return Response.json(data);
};
