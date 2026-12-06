import type { Category } from "./types.js";

/** Words that sound like a requirement but do not settle anything. */
export const VAGUE_TERMS: Partial<Record<Category, string[]>> = {
  style: [
    "modern", "simple", "clean", "nice", "beautiful", "professional", "sleek", "cool", "elegant",
    "minimal", "attractive", "fancy", "premium", "good looking", "good-looking", "eye-catching",
    "stylish", "catchy", "creative", "unique", "classy", "fresh",
  ],
  date: [
    "asap", "as soon as possible", "quickly", "quick", "soon", "fast", "urgent", "urgently",
    "shortly", "no rush", "when possible", "in a while",
  ],
  budget: ["cheap", "affordable", "low budget", "reasonable", "flexible", "not too expensive", "budget friendly", "budget-friendly"],
  scope: ["a few", "some", "several", "etc", "and so on", "stuff", "basic", "something like", "similar to", "redesign", "revamp", "user-friendly", "user friendly", "easy to use"],
};

export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const wordRe = (term: string, flags = "i") =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(term)}(?![\\p{L}\\p{N}])`, flags + "u");

export const hasVagueTerm = (text: string, category: Category) =>
  (VAGUE_TERMS[category] ?? []).some((t) => wordRe(t).test(text));
