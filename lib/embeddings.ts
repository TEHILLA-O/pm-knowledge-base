import { tokenize } from "@/lib/bm25";

export const EMBEDDING_DIM = 256;

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic hashing vectors. No model download and no API key. */
export function embedLocal(text: string): number[] {
  const vector = new Float64Array(EMBEDDING_DIM);
  const tokens = tokenize(text);
  const grams = [...tokens];
  for (const token of tokens) {
    const padded = ` ${token} `;
    for (let i = 0; i < padded.length - 2; i += 1) grams.push(padded.slice(i, i + 3));
  }
  for (const gram of grams) {
    const hashed = hash(gram);
    const index = hashed % EMBEDDING_DIM;
    const sign = (hashed & 1) === 0 ? 1 : -1;
    vector[index] += sign;
  }
  let norm = 0;
  for (const value of vector) norm += value * value;
  norm = Math.sqrt(norm) || 1;
  return Array.from(vector, (value) => value / norm);
}

export function cosine(left: number[], right: number[]): number {
  const length = Math.min(left.length, right.length);
  let score = 0;
  for (let i = 0; i < length; i += 1) score += left[i] * right[i];
  return score;
}
