import type { Span } from "./types.js";

/** Normalise text, remembering where each output character came from. */
function normalise(input: string): { text: string; from: number[]; to: number[] } {
  let text = "";
  const from: number[] = [];
  const to: number[] = [];
  let i = 0;
  for (const ch of input) {
    const start = i;
    i += ch.length;
    const out = ch
      .normalize("NFKC")
      .replace(/[‘’ʼ]/g, "'")
      .replace(/[“”]/g, '"')
      .toLowerCase();
    for (const c of out) {
      const isSpace = /\s/.test(c);
      if (isSpace && text.endsWith(" ")) {
        to[to.length - 1] = i;
        continue;
      }
      const add = isSpace ? " " : c;
      text += add;
      for (let k = 0; k < add.length; k++) {
        from.push(start);
        to.push(i);
      }
    }
  }
  return { text, from, to };
}

const isWord = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);

/** Find a quote in the source. Returns offsets into the ORIGINAL text, or null. */
export function findSpan(source: string, quote: string): Span | null {
  const s = normalise(source);
  const q = normalise(quote).text.trim().replace(/^["']+|["']+$/g, "");
  if (!q) return null;
  let at = s.text.indexOf(q);
  while (at !== -1) {
    const end = at + q.length;
    // Whole words only, so "app" never matches inside "happy".
    const cutsStart = isWord(q[0]) && isWord(s.text[at - 1]);
    const cutsEnd = isWord(q[q.length - 1]) && isWord(s.text[end]);
    if (!cutsStart && !cutsEnd) return [s.from[at], s.to[end - 1]];
    at = s.text.indexOf(q, at + 1);
  }
  return null;
}
