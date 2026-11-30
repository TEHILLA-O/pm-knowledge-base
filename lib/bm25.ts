const STOP = new Set(
  `a an the of to and or in on for with from by at as is are was were be been being it this that these those we our their they you your i into over after before about than then so if not no yes do does did how what why when which who whom whose should could would can any some there here than within without across per via also just than`.split(
    /\s+/,
  ),
);

export function stem(token: string): string {
  let value = token;
  if (value.length > 5 && value.endsWith("ing")) value = value.slice(0, -3);
  else if (value.length > 4 && value.endsWith("ed")) value = value.slice(0, -2);
  else if (value.length > 4 && value.endsWith("es")) value = value.slice(0, -2);
  else if (value.length > 3 && value.endsWith("s") && !value.endsWith("ss")) value = value.slice(0, -1);
  if (value.length > 4 && value.endsWith("e")) value = value.slice(0, -1);
  return value;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP.has(token))
    .map(stem)
    .filter((token) => token.length > 1);
}

export function uniqueTokens(text: string): string[] {
  return [...new Set(tokenize(text))];
}

export function coverage(query: string, text: string): number {
  const wanted = uniqueTokens(query);
  if (wanted.length === 0) return 0;
  const have = new Set(tokenize(text));
  const hits = wanted.filter((token) => have.has(token)).length;
  return hits / wanted.length;
}

type Prepared = {
  id: string;
  tf: Map<string, number>;
  length: number;
};

export function bm25Scores(docs: { id: string; text: string }[], query: string): Map<string, number> {
  const k1 = 1.2;
  const b = 0.75;
  const prepared: Prepared[] = docs.map((doc) => {
    const tokens = tokenize(doc.text);
    const tf = new Map<string, number>();
    for (const token of tokens) tf.set(token, (tf.get(token) ?? 0) + 1);
    return { id: doc.id, tf, length: tokens.length };
  });
  const avg = prepared.reduce((sum, doc) => sum + doc.length, 0) / (prepared.length || 1);
  const df = new Map<string, number>();
  for (const doc of prepared) {
    for (const token of doc.tf.keys()) df.set(token, (df.get(token) ?? 0) + 1);
  }
  const terms = uniqueTokens(query);
  const total = prepared.length;
  const scores = new Map<string, number>();
  for (const doc of prepared) {
    let score = 0;
    for (const term of terms) {
      const docsWithTerm = df.get(term) ?? 0;
      if (!docsWithTerm) continue;
      const idf = Math.log(1 + (total - docsWithTerm + 0.5) / (docsWithTerm + 0.5));
      const freq = doc.tf.get(term) ?? 0;
      const denom = freq + k1 * (1 - b + (b * doc.length) / (avg || 1));
      score += idf * ((freq * (k1 + 1)) / (denom || 1));
    }
    scores.set(doc.id, score);
  }
  return scores;
}
