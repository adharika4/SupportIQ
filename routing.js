// Shared by the browser-only demo and the server-side Sites worker.
// The Python build exports the trained vocabulary, weights and policy.
const { vocab, weights, vectors, policy } = indexModel;
function matches(rule, text) {
  return new RegExp(policy[rule], "i").test(text);
}
function rank(text) {
  const clean = text.replace(new RegExp(policy.negated, "gi"), "");
  const counts = new Map();
  for (const word of clean.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || [])
    counts.set(word, (counts.get(word) || 0) + 1);
  const query = vocab.map((w, i) =>
    counts.has(w) ? (1 + Math.log(counts.get(w))) * weights[i] : 0,
  );
  const active = query.map((v, i) => (v ? i : -1)).filter((i) => i !== -1);
  const codes = active.filter((i) => /^\d+$/.test(vocab[i]));
  const norm = Math.hypot(...query) || 1;
  const scores = vectors.map((row) => {
    const score = active.reduce((n, i) => n + row[i] * query[i], 0) / norm;
    return codes.length === 1
      ? 0.65 * score + (row[codes[0]] ? 0.35 : 0)
      : score;
  });
  const [a, b] = scores.map((_, i) => i).sort((i, j) => scores[j] - scores[i]);
  const doc = seed.docs[a];
  const terms = active.filter((i) => vectors[a][i] > 0).map((i) => vocab[i]);
  const distinctive = terms.some(
    (t) =>
      /^\d+$/.test(t) ||
      doc.keywords.split(" ").includes(t.toUpperCase()) ||
      (active.length === 1 &&
        vectors.filter((row) => row[active[0]] > 0).length === 1 &&
        doc.title.toLowerCase().split(" ").includes(t)),
  );
  const urgent =
    matches("incident", clean) ||
    (matches("group", clean) && matches("scope", clean));
  const unsupported =
    matches("request", clean) &&
    !matches("symptom", clean) &&
    !codes.length &&
    !doc.procedural;
  const unclear =
    scores[a] < policy.min_score ||
    scores[a] - scores[b] < policy.min_gap ||
    codes.length > 1 ||
    (terms.length < 2 && !distinctive) ||
    unsupported ||
    matches("cancel", text) ||
    (scores[b] > 0.15 && /\bor\b/i.test(text));
  const fix = !urgent && !unclear;
  return {
    articles: [doc, seed.docs[b]],
    result: {
      route: urgent ? "Escalated" : fix ? "Suggested fix" : "Needs info",
      reason: urgent
        ? "Possible incident. Review the impact and preserve redacted logs."
        : fix
          ? "The ticket matches “" +
            doc.title +
            "”. Verify the symptoms before applying these steps."
          : "Which feature failed, what error appeared and who is affected? Remove secrets and personal data.",
      source: fix ? doc.id : null,
      category: urgent ? "Incident" : fix ? doc.category : "General",
      priority: urgent ? "High" : fix ? "Medium" : "Low",
      mode: "Local retrieval",
      generated: null,
    },
  };
}
