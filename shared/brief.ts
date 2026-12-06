import { CATEGORY_NAMES, DECISIONS, type Category, type Finding } from "./types.js";

const ORDER: Category[] = ["deliverable", "feature", "scope", "content", "date", "budget", "style", "constraint", "done"];
const ALWAYS = new Set<Category>(["deliverable", ...DECISIONS.map((d) => d.category)]);
export const MAX_QUESTIONS = 6;

const of = (findings: Finding[], c: Category) => findings.filter((f) => f.category === c);
const confirmed = (list: Finding[]) => list.filter((f) => f.label === "confirmed" && f.text.trim());
const unclearWords = (list: Finding[]) =>
  list.filter((f) => f.label === "unclear" && f.quote).map((f) => `“${f.quote}”`).join(", ");
/** Points the user typed, and notes added to a client quote. Never stated as facts. */
const userNotes = (list: Finding[]) =>
  list.filter((f) => f.label === "unclear" && f.text.trim() && f.text !== f.quote).map((f) => f.text.trim());

/** The brief states confirmed details only. Everything else is "To be confirmed". */
export function buildBrief(findings: Finding[]): string {
  const lines = ["PROJECT BRIEF (draft)", ""];
  for (const c of ORDER) {
    const list = of(findings, c);
    if (!list.length && !ALWAYS.has(c)) continue;
    lines.push(`${CATEGORY_NAMES[c]}:`);
    const yes = confirmed(list);
    yes.forEach((f) => lines.push(`- ${f.text.trim()}`));
    const vague = unclearWords(list);
    if (vague) lines.push(`- To be confirmed (client wrote ${vague})`);
    const notes = userNotes(list);
    notes.forEach((n) => lines.push(`- To be confirmed (your note): ${n}`));
    if (!vague && !notes.length && !yes.length) lines.push("- To be confirmed");
    lines.push("");
  }
  return lines.join("\n").trim();
}

export function buildChecklist(findings: Finding[]): string {
  const items = findings.filter((f) => f.category === "deliverable" || f.category === "feature");
  const lines = ["DELIVERABLES CHECKLIST", ""];
  confirmed(items).forEach((f) => lines.push(`[ ] ${f.text.trim()}`));
  items.filter((f) => f.label === "unclear").forEach((f) => {
    const edited = f.text.trim();
    const display = edited && edited !== f.quote ? edited : (f.quote ? `“${f.quote}”` : edited);
    lines.push(`[ ] To be confirmed: ${display}`);
  });
  if (!items.some((f) => f.label !== "missing")) lines.push("[ ] To be confirmed: what is being delivered");
  for (const d of DECISIONS.slice(0, 3)) {
    if (!confirmed(of(findings, d.category)).length) lines.push(`[ ] To be confirmed: ${CATEGORY_NAMES[d.category].toLowerCase()}`);
  }
  return lines.join("\n");
}

export function buildQuestions(findings: Finding[]): string[] {
  const out: { rank: number; text: string }[] = [];
  if (!findings.some((f) => f.category === "deliverable" && f.label !== "missing")) {
    out.push({ rank: 0, text: "What exactly should we build (for example a website, an app or a design)?" });
  }
  for (const d of DECISIONS) {
    const list = of(findings, d.category);
    const vague = unclearWords(list);
    const notes = userNotes(list.filter((f) => !f.quote));
    notes.forEach((n) => out.push({ rank: d.rank, text: `Can you confirm this: ${n}?` }));
    if (vague) out.push({ rank: d.rank, text: `You mentioned ${vague}. ${d.question}` });
    else if (!notes.length && !confirmed(list).length) out.push({ rank: d.rank, text: d.question });
  }
  for (const f of findings) {
    if (f.label === "unclear" && (f.category === "feature" || f.category === "deliverable" || f.category === "constraint")) {
      const labelText = f.text.trim();
      const text = f.quote && (!labelText || labelText === f.quote)
        ? `You mentioned “${f.quote}”. Should this be included, and what exactly do you need?`
        : `Can you confirm this: ${labelText || f.quote}?`;
      out.push({ rank: 1.5, text });
    }
  }
  return out.sort((a, b) => a.rank - b.rank).slice(0, MAX_QUESTIONS).map((q) => q.text);
}

export const formatQuestions = (questions: string[]) => questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
