// Finds the passages that answer a question. Used by the API and by the live search on the site.
const STOP = new Set(("a an and are as at be been but by can could did do does for from had has have how i if in into is it its " +
  "me my of on or our so that the their them then there these they this to was we were what when where which who why will " +
  "with would you your about any all also just than too very more most some such only own same should shall may might " +
  "tell know find show give get got").split(" "));

const stem = (w) => (w.length > 5 && w.endsWith("ing") ? w.slice(0, -3) : w.length > 4 && w.endsWith("ed") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
export const tokenize = (s) => String(s).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem);

/** BM25 over passages; the page title and heading count as part of each passage. */
export function searchChunks(chunks, query, k = 5) {
  const q = [...new Set(tokenize(query))];
  if (!q.length || !chunks.length) return { results: [], coverage: 0 };
  const docsTokens = chunks.map((c) => tokenize(`${c.title} ${c.heading} ${c.text}`));
  const N = chunks.length;
  const avg = docsTokens.reduce((s, t) => s + t.length, 0) / N || 1;
  const df = new Map();
  for (const toks of docsTokens) for (const t of new Set(toks)) df.set(t, (df.get(t) || 0) + 1);
  const k1 = 1.2, b = 0.75;

  const scored = docsTokens.map((toks, i) => {
    const tf = new Map();
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    let score = 0, matched = 0;
    for (const term of q) {
      const f = tf.get(term) || 0;
      if (!f) continue;
      matched++;
      const idf = Math.log(1 + (N - df.get(term) + 0.5) / (df.get(term) + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * toks.length) / avg)));
    }
    return { i, score, coverage: matched / q.length };
  }).filter((s) => s.score > 0).sort((a, b2) => b2.score - a.score);

  // At most two passages per page, so one long page cannot crowd out the rest.
  const perPage = new Map();
  const results = [];
  for (const s of scored) {
    const c = chunks[s.i];
    const n = perPage.get(c.documentId) || 0;
    if (n >= 2) continue;
    perPage.set(c.documentId, n + 1);
    results.push({ ...c, score: s.score, coverage: s.coverage });
    if (results.length >= k) break;
  }
  return { results, coverage: results[0]?.coverage ?? 0 };
}

/** The line of a passage that matches the question best (used for snippets and the no-AI answer). */
export function bestLine(text, question) {
  const q = new Set(tokenize(question));
  let best = "", bestScore = -1;
  for (const line of text.split("\n")) {
    const score = tokenize(line).filter((t) => q.has(t)).length;
    if (score > bestScore) { best = line; bestScore = score; }
  }
  return { line: best, score: bestScore };
}

export const MIN_COVERAGE = 0.5;
