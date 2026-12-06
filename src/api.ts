import { analyze } from "../shared/analyze";
import { ProposalListSchema, type Finding } from "../shared/types";

export interface Result { findings: Finding[]; mode: "ai" | "rules" }

/** Ask the AI; if anything at all goes wrong, use the rules instead. */
export async function analyzeRequest(text: string): Promise<Result> {
  try {
    const r = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(14_000),
    });
    if (!r.ok) throw new Error(`API ${r.status}`);
    const { items } = ProposalListSchema.parse(await r.json());
    return { findings: analyze(text, items), mode: "ai" };
  } catch {
    return { findings: analyze(text, null), mode: "rules" };
  }
}
