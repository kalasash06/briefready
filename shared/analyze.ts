import { hasVagueTerm } from "./lexicon.js";
import { findSpan } from "./match.js";
import { extractByRules, flagVagueTerms, isTentative, negationStart } from "./rules.js";
import { DECISIONS, rankFor, type Category, type Finding, type Label, type Proposal } from "./types.js";

/**
 * The only door into the findings list. A proposal is kept only if its quote
 * really is in the request, and the displayed text is the client's own words.
 */
export function verify(source: string, proposals: Proposal[]): Finding[] {
  const found: Finding[] = [];
  for (const p of proposals) {
    let span = findSpan(source, p.quote);
    if (!span) continue; // No proof, so it never appears.
    let category: Category = p.category;
    let label: Label = p.label;

    const negatedFrom = negationStart(source, span[0]);
    if (negatedFrom !== null) {
      span = [negatedFrom, span[1]];
      category = "constraint";
    }
    if (isTentative(source, span[0], span[1]) || hasVagueTerm(source.slice(...span), category)) label = "unclear";

    const quote = source.slice(span[0], span[1]).trim();
    found.push({
      id: "", category, label, text: quote, quote, span,
      severityRank: rankFor(category), userLocked: false,
    });
  }

  // Remove duplicates: same category and overlapping text. Keep the longer quote.
  const kept: Finding[] = [];
  for (const f of [...found].sort((a, b) => b.quote.length - a.quote.length)) {
    const clash = kept.find((k) => k.category === f.category && f.span![0] < k.span![1] && f.span![1] > k.span![0]);
    if (!clash) kept.push(f);
    else if (f.label === "unclear" && f.quote === clash.quote) clash.label = "unclear";
  }
  return kept.sort((a, b) => a.span![0] - b.span![0]);
}

export function analyze(source: string, aiProposals: Proposal[] | null): Finding[] {
  const proposals = [...(aiProposals ?? extractByRules(source)), ...flagVagueTerms(source)];
  const findings = verify(source, proposals);

  for (const d of DECISIONS) {
    if (findings.some((f) => f.category === d.category)) continue;
    findings.push({
      id: "", category: d.category, label: "missing", text: "", quote: "", span: null,
      severityRank: d.rank, userLocked: false,
    });
  }
  return findings.map((f, i) => ({ ...f, id: `f${i + 1}` }));
}

/** Add a user-entered open point and clear any stale Missing placeholder for that category. */
export function addCustomFinding(findings: Finding[], category: Category, rawText: string, id = `u${Date.now()}`): Finding[] {
  const text = rawText.trim();
  if (!text) return findings;
  const withoutMissing = findings.filter((f) => !(f.category === category && f.label === "missing"));
  return [
    ...withoutMissing,
    {
      id,
      category,
      label: "unclear",
      text,
      quote: "",
      span: null,
      severityRank: rankFor(category),
      userLocked: true,
    },
  ];
}

/** Update a finding while locking it and preventing unquoted items from becoming Confirmed. */
export function updateFinding(findings: Finding[], id: string, patch: Partial<Finding>): Finding[] {
  return findings.map((f) => {
    if (f.id !== id) return f;
    const nextLabel = patch.label === "confirmed" && !f.span ? "unclear" : (patch.label ?? f.label);
    return { ...f, ...patch, label: nextLabel, userLocked: true };
  });
}

/** Remove a finding and restore the Missing placeholder if a core kickoff decision becomes uncovered. */
export function removeFinding(findings: Finding[], id: string): Finding[] {
  const target = findings.find((f) => f.id === id);
  if (!target) return findings;
  const remaining = findings.filter((f) => f.id !== id);
  const decision = DECISIONS.find((d) => d.category === target.category);
  if (decision && !remaining.some((f) => f.category === target.category)) {
    remaining.push({
      id: `m-${decision.category}`,
      category: decision.category,
      label: "missing",
      text: "",
      quote: "",
      span: null,
      severityRank: decision.rank,
      userLocked: false,
    });
  }
  return remaining;
}
