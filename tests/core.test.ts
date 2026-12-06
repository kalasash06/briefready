import { describe, expect, it } from "vitest";
import { addCustomFinding, analyze, removeFinding, updateFinding, verify } from "../shared/analyze";
import { buildBrief, buildChecklist, buildQuestions, MAX_QUESTIONS } from "../shared/brief";
import { findSpan } from "../shared/match";
import { FIXTURES } from "./fixtures";

const quotes = (text: string, label: string) => analyze(text, null).filter((f) => f.label === label).map((f) => f.quote.toLowerCase());

describe("quote matcher", () => {
  it("ignores case, curly quotes and extra spaces but returns original offsets", () => {
    const source = "We’ll   send PHOTOS today";
    const span = findSpan(source, "we'll send photos")!;
    expect(source.slice(...span)).toBe("We’ll   send PHOTOS");
  });
  it("does not match inside another word", () => {
    expect(findSpan("happy customers", "app")).toBeNull();
  });
});

describe("the core rule: no proof, no claim", () => {
  it("drops an AI item whose quote is not in the request", () => {
    expect(verify("I need a website", [{ category: "budget", label: "confirmed", quote: "$5000" }])).toEqual([]);
  });
  it("shows the client's words, never invented wording", () => {
    const [f] = verify("I need a WEBSITE", [{ category: "deliverable", label: "confirmed", quote: "website" }]);
    expect(f.text).toBe("WEBSITE");
  });
  it("does not let the AI confirm a vague term", () => {
    const [f] = verify("Need it ASAP", [{ category: "date", label: "confirmed", quote: "ASAP" }]);
    expect(f.label).toBe("unclear");
  });
});

describe("labels", () => {
  it("handles the bakery example", () => {
    expect(quotes(FIXTURES[0], "confirmed")).toEqual(["website for my bakery", "online menu"]);
    expect(quotes(FIXTURES[0], "unclear")).toEqual(["modern", "asap"]);
  });
  it("treats a negated feature as an exclusion", () => {
    const f = analyze("No payments needed.", null).find((x) => x.quote === "No payments")!;
    expect(f.category).toBe("constraint");
  });
  it("treats questions and hedges as unclear", () => {
    expect(quotes("Can you add online booking?", "confirmed")).toEqual([]);
    expect(quotes("Maybe a blog too.", "unclear")).toContain("blog");
  });
  it("reads concrete dates, budgets and responsibilities", () => {
    expect(quotes(FIXTURES[6], "confirmed")).toEqual(["landing page", "by 20 may", "budget is $500", "we'll send the logo and text"]);
    expect(quotes(FIXTURES[7], "confirmed")).toEqual(["website", "home, about and contact pages", "no payments"]);
    expect(quotes(FIXTURES[11], "confirmed")).toContain("budget ₹25,000");
  });
});

describe("outputs", () => {
  it("never puts vague words into the brief as facts", () => {
    const brief = buildBrief(analyze(FIXTURES[5], null));
    expect(brief).toContain("To be confirmed (client wrote “modern”)");
    expect(brief).not.toMatch(/^- modern/m);
  });
  it("shows a user-added point as open, never as fact", () => {
    const added = { id: "u1", category: "feature" as const, label: "unclear" as const, text: "gift cards", quote: "", span: null, severityRank: 1, userLocked: true };
    const findings = [...analyze("I need a website", null), added];
    expect(buildBrief(findings)).toContain("To be confirmed (your note): gift cards");
    expect(buildChecklist(findings)).toContain("To be confirmed: gift cards");
    expect(buildQuestions(findings)).toContain("Can you confirm this: gift cards?");
  });
  it("uses edited wording on unclear quoted items in checklist and questions", () => {
    const edited = { id: "f1", category: "feature" as const, label: "unclear" as const, text: "online booking for 3 staff", quote: "online booking", span: [0, 14] as [number, number], severityRank: 1, userLocked: true };
    expect(buildChecklist([edited])).toContain("To be confirmed: online booking for 3 staff");
    expect(buildQuestions([edited])).toContain("Can you confirm this: online booking for 3 staff?");
  });
  it("asks about scope first", () => {
    expect(buildQuestions(analyze(FIXTURES[0], null))[0]).toMatch(/pages or screens/);
  });
  it.each(FIXTURES)("works end to end: %s", (text) => {
    const findings = analyze(text, null);
    for (const f of findings) {
      if (f.label !== "missing") expect(text.slice(...f.span!).trim()).toBe(f.quote);
    }
    expect(buildBrief(findings)).toContain("PROJECT BRIEF");
    expect(buildChecklist(findings)).toContain("DELIVERABLES");
    expect(buildQuestions(findings).length).toBeLessThanOrEqual(MAX_QUESTIONS);
  });
});

describe("finding edits", () => {
  it("replaces a missing placeholder when adding a note for that decision", () => {
    const base = analyze("I need a website", null);
    expect(base.some((f) => f.category === "budget" && f.label === "missing")).toBe(true);
    const updated = addCustomFinding(base, "budget", "Ask if budget is under $1,000", "u-budget");
    expect(updated.some((f) => f.category === "budget" && f.label === "missing")).toBe(false);
    expect(updated.find((f) => f.id === "u-budget")?.label).toBe("unclear");
    expect(buildQuestions(updated)).toContain("Can you confirm this: Ask if budget is under $1,000?");
  });

  it("restores the missing placeholder when removing the last item of a core decision", () => {
    const base = analyze("Need it ASAP", null);
    const dateItem = base.find((f) => f.category === "date")!;
    const afterRemove = removeFinding(base, dateItem.id);
    expect(afterRemove.some((f) => f.category === "date" && f.label === "missing")).toBe(true);
  });

  it("never lets an unquoted note be promoted to confirmed", () => {
    const base = addCustomFinding(analyze("I need a website", null), "feature", "dark mode", "u-dark");
    const after = updateFinding(base, "u-dark", { label: "confirmed" });
    expect(after.find((f) => f.id === "u-dark")?.label).toBe("unclear");
  });
});
