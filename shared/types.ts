import { z } from "zod";

export const MAX_CHARS = 8000;

export const CATEGORIES = [
  "deliverable", "feature", "scope", "content", "done", "date", "budget", "style", "constraint",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_NAMES: Record<Category, string> = {
  deliverable: "Deliverable",
  feature: "Feature",
  scope: "Pages and scope",
  content: "Content and responsibilities",
  done: "Definition of done",
  date: "Deadline",
  budget: "Budget",
  style: "Visual style",
  constraint: "Constraint or exclusion",
};

export type Label = "confirmed" | "unclear" | "missing";
export type Span = [number, number];

export interface Finding {
  id: string;
  category: Category;
  label: Label;
  text: string;
  quote: string;
  span: Span | null;
  severityRank: number;
  userLocked: boolean;
}

/** What the AI (or the rules) proposes. Nothing here is trusted until verified. */
export const ProposalSchema = z.object({
  category: z.enum(CATEGORIES),
  label: z.enum(["confirmed", "unclear"]),
  quote: z.string().min(1).max(400),
});
export type Proposal = z.infer<typeof ProposalSchema>;
export const ProposalListSchema = z.object({ items: z.array(ProposalSchema).max(60) });

/** The six kickoff decisions, in the order questions are asked. */
export const DECISIONS: { category: Category; rank: number; question: string }[] = [
  { category: "scope", rank: 1, question: "Which pages or screens do you need, and what should each one do?" },
  { category: "content", rank: 2, question: "Who will provide the text, photos and logo, and by when?" },
  { category: "done", rank: 3, question: "What must be working for you to call this project finished and sign it off?" },
  { category: "date", rank: 4, question: "What exact date do you need this by?" },
  { category: "budget", rank: 5, question: "What is your budget range for this project?" },
  { category: "style", rank: 6, question: "What look do you want? Please share one or two examples you like." },
];

export const rankFor = (c: Category): number =>
  DECISIONS.find((d) => d.category === c)?.rank ?? (c === "deliverable" || c === "feature" ? 1 : 5);
