import type { Finding } from "../shared/types";

export interface Draft {
  source: string;
  findings: Finding[];
  mode: "ai" | "rules";
  /** Hand-edited versions. null means "generate from the findings". */
  brief: string | null;
  checklist: string | null;
  questions: string | null;
}

const KEY = "briefready.draft.v1";

export function loadDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return d && typeof d.source === "string" && Array.isArray(d.findings) ? d : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: Draft | null) {
  try {
    if (d) localStorage.setItem(KEY, JSON.stringify(d));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked; the app still works without it.
  }
}
