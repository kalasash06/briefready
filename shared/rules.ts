import { VAGUE_TERMS, wordRe } from "./lexicon.js";
import type { Category, Proposal } from "./types.js";

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY = "(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)";
const NUM = "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)";
const PAGE = "(?:home|about(?: us)?|contact(?: us)?|menu|services|gallery|pricing|blog|product|checkout|faq|portfolio)";

const PATTERNS: [Category, string][] = [
  ["deliverable", "(?:web ?site|web ?app|mobile app|android app|ios app|app|landing page|home ?page|online store|e-?commerce (?:store|site|website)|portfolio(?: (?:site|website))?|logo|dashboard|brochure|poster|flyer)(?: for (?:my|our|a|an|the) [\\p{L}'-]+(?: (?:shop|store|business|company|studio|clinic|brand))?)?"],
  ["feature", "(?:online menu|contact form|booking (?:system|flow|form|page|app)|online (?:booking|ordering|payments?)|payment gateway|payments?|log ?in|sign ?up|user accounts?|search|photo gallery|gallery|shopping cart|checkout|blog|live chat|chatbot|newsletter|admin (?:panel|dashboard)|google map|map|calendar(?: sync)?|reviews|testimonials|price list|multi-?language)"],
  ["scope", `${NUM}[ -](?:pages?|screens?|sections?|products?)`],
  ["scope", `${PAGE}(?:(?:, ?| and |, and )${PAGE})+ pages?`],
  ["content", "(?:i|we)(?:'ll| will| can| shall)(?: also)? (?:send|provide|supply|share|give|write|upload)[^.!?;\\n]*"],
  ["content", "(?:you(?:'ll| will| need to| should| have to)) (?:write|provide|create|take|design|source)[^.!?;\\n]*"],
  ["done", "(?:done when|finished when|complete when|definition of done|acceptance criteria|sign[- ]off)[^.!?\\n]*"],
  ["date", `(?:by|before|on|until|due|launch(?:ing)?) (?:the )?(?:\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH}|${MONTH} \\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?|(?:next |this )?${DAY}|next (?:week|month)|end of (?:the )?(?:week|month|year|${MONTH}))`],
  ["date", `(?:in|within) ${NUM} (?:days?|weeks?|months?)`],
  ["date", `${NUM} (?:days?|weeks?|wks?|months?)`],
  ["budget", "(?:budget(?: is| of|:)? ?(?:around |about |under |up to )?)?(?:₹|\\$|€|£|rs\\.? ?|inr |usd )\\d+(?:,\\d+)*(?:\\.\\d+)? ?(?:k|lakh)?"],
  ["budget", "budget(?: is| of|:) ?(?:around |about |under |up to )?\\d+(?:,\\d+)*(?: ?(?:k|lakh|rupees|dollars))?"],
  ["constraint", "(?:must|should) (?:be|work|use|run|support)[^.!?;,\\n]*"],
  ["constraint", "(?:mobile[- ]friendly|responsive|wordpress|shopify|hosting|domain name)"],
];

const NEGATION = /(?:\bno|\bnot|\bwithout|\bdon't|\bdo not|\bdoesn't|\bwon't|\bskip|\bexclude|\bexcluding)(?:\s+(?:need|needs|needed|want|include|require|any|a|an|the|to have))*\s*$/i;
const HEDGE = /\b(?:maybe|might|may be|possibly|perhaps|not sure|ideally|around|roughly|or so|if possible|probably|thinking of)\b|\babout(?=\s+(?:\d|[\$₹€£]|a\s+(?:week|month|day|year)|one|two|three|four|five|six|seven|eight|nine|ten))/i;

/** If the words just before a match negate it, return where the negation starts. */
export function negationStart(source: string, start: number): number | null {
  const before = source.slice(Math.max(0, start - 40), start).replace(/’/g, "'");
  const m = NEGATION.exec(before);
  return m ? start - (before.length - m.index) : null;
}

function sentenceAround(source: string, start: number, end: number): string {
  const head = source.slice(0, start);
  const from = Math.max(head.lastIndexOf("."), head.lastIndexOf("!"), head.lastIndexOf("?"), head.lastIndexOf("\n")) + 1;
  const rest = source.slice(end).search(/[.!?\n]/);
  return source.slice(from, rest === -1 ? source.length : end + rest + 1);
}

/** A question or hedged sentence cannot confirm anything. */
export function isTentative(source: string, start: number, end: number): boolean {
  const s = sentenceAround(source, start, end);
  return s.trim().endsWith("?") || HEDGE.test(s);
}

export function extractByRules(source: string): Proposal[] {
  // Same length as the source, so match offsets stay valid.
  const text = source.replace(/[‘’]/g, "'");
  const hits: { category: Category; start: number; end: number }[] = [];
  for (const [category, pattern] of PATTERNS) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, "giu");
    for (const m of text.matchAll(re)) {
      const start = m.index;
      const end = start + m[0].trimEnd().length;
      // Skip matches inside a longer match of the same category.
      if (hits.some((h) => h.category === category && start < h.end && end > h.start)) continue;
      hits.push({ category, start, end });
    }
  }
  // "We'll send the logo" is about who supplies it, not about building a logo.
  const supplied = hits.filter((h) => h.category === "content");
  return hits
    .filter((h) => !((h.category === "deliverable" || h.category === "feature") && supplied.some((c) => h.start >= c.start && h.end <= c.end)))
    .sort((a, b) => a.start - b.start)
    .map((h) => ({ category: h.category, label: "confirmed" as const, quote: source.slice(h.start, h.end) }));
}

export function flagVagueTerms(source: string): Proposal[] {
  const out: Proposal[] = [];
  for (const [category, terms] of Object.entries(VAGUE_TERMS) as [Category, string[]][]) {
    for (const term of terms) {
      const m = wordRe(term).exec(source);
      if (m) out.push({ category, label: "unclear", quote: m[0] });
    }
  }
  // "like Calendly": a comparison to another product is not a specification.
  for (const m of source.matchAll(/\b[Ll]ike [A-Z][\w.]+/g)) out.push({ category: "scope", label: "unclear", quote: m[0] });
  return out;
}
