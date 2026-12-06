import { useEffect, useState } from "react";
import { buildBrief, buildChecklist, buildQuestions, formatQuestions } from "../shared/brief";
import { MAX_CHARS } from "../shared/types";
import { analyzeRequest } from "./api";
import Findings from "./components/Findings";
import OutputBox from "./components/OutputBox";
import Source from "./components/Source";
import { loadDraft, saveDraft, type Draft } from "./storage";

const EXAMPLES = [
  ["Bakery website", "Hi! I need a modern website for my bakery with an online menu. Need it ASAP so customers can see prices."],
  ["Landing page", "We need a landing page by 20 May. Budget is $500. We'll send the logo and text. It must be mobile friendly."],
  ["Booking app", "Can you build a booking app like Calendly? Something cheap. No payments needed for now."],
  ["E-commerce", "e-commerce website, must work on mobile, budget ₹25,000, done when checkout accepts payments."],
];

type OutputTab = "brief" | "checklist" | "questions" | "all";

export default function App() {
  const [draft, setDraft] = useState<Draft | null>(loadDraft);
  const [stashedDraft, setStashedDraft] = useState<Draft | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<OutputTab>("brief");
  const [copiedAll, setCopiedAll] = useState(false);

  useEffect(() => saveDraft(draft), [draft]);

  async function run() {
    if (!input.trim() || busy) return;
    setBusy(true);
    const source = input.trim();
    const { findings, mode } = await analyzeRequest(source);
    setDraft({ source, findings, mode, brief: null, checklist: null, questions: null });
    setStashedDraft(null);
    setTab("brief");
    setBusy(false);
  }

  function editSource() {
    if (!draft) return;
    setStashedDraft(draft);
    setInput(draft.source);
    setDraft(null);
  }

  function cancelEditSource() {
    if (!stashedDraft) return;
    setDraft(stashedDraft);
    setStashedDraft(null);
    setInput("");
  }

  function clear() {
    if (!window.confirm("Delete this draft from your browser?")) return;
    setDraft(null);
    setStashedDraft(null);
    setInput("");
  }

  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));
  const decided = draft
    ? {
        confirmed: draft.findings.filter((f) => f.label === "confirmed").length,
        open: draft.findings.filter((f) => f.label !== "confirmed").length,
      }
    : null;

  const generatedQuestions = draft ? buildQuestions(draft.findings) : [];
  const briefText = draft ? (draft.brief ?? buildBrief(draft.findings)) : "";
  const checklistText = draft ? (draft.checklist ?? buildChecklist(draft.findings)) : "";
  const questionsText = draft ? (draft.questions ?? formatQuestions(generatedQuestions)) : "";

  async function copyAll() {
    if (!draft) return;
    const combined = [briefText, checklistText, `QUESTIONS FOR THE CLIENT\n\n${questionsText}`].join("\n\n---\n\n");
    try {
      await navigator.clipboard.writeText(combined);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2500);
    } catch {
      // Fallback handled by individual boxes if clipboard is blocked.
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top application bar */}
      <header className="sticky top-0 z-20 border-b border-[#d9d9d9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f1b27] text-xs font-bold tracking-wider text-white">
              BR
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-editorial text-xl font-semibold text-[#0f1b27]">BriefReady</h1>
                <span className="hidden rounded-full border border-[#d9d9d9] bg-[#f2f2f2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5b6672] sm:inline-block">
                  Project Brief Review
                </span>
              </div>
              <p className="text-xs text-[#5b6672]">Turn a vague project request into a clear brief, without guessing.</p>
            </div>
          </div>

          {draft ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden rounded-full bg-[#dde3e9] px-3 py-1 text-xs font-semibold text-[#0f1b27] md:inline-block">
                {decided!.confirmed} confirmed · {decided!.open} open
              </span>
              <span className="hidden rounded-full border border-[#d9d9d9] bg-[#fafafa] px-2.5 py-1 text-[11px] font-semibold text-[#5b6672] sm:inline-block">
                {draft.mode === "ai" ? "AI + Quote Verified" : "Rules Fallback"}
              </span>
              <button className="btn" onClick={editSource}>Edit request</button>
              <button className="btn" onClick={clear}>Clear draft and start again</button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 text-xs text-[#5b6672] sm:flex">
              <span className="rounded-full border border-[#d9d9d9] bg-[#fafafa] px-3 py-1">Zero database</span>
              <span className="rounded-full border border-[#d9d9d9] bg-[#fafafa] px-3 py-1">Quote-verified</span>
            </div>
          )}
        </div>
      </header>

      {!draft ? (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Editorial intro column */}
            <div className="space-y-6 lg:col-span-5">
              <div>
                <span className="inline-block rounded-full border border-[#bfafaf] bg-[#ece2e2] px-3 py-1 text-[11px] font-bold tracking-wider text-[#0f1b27] uppercase">
                  No silent assumptions
                </span>
                <h2 className="font-editorial mt-3 text-3xl font-semibold leading-tight text-[#0f1b27] sm:text-4xl">
                  Separate client facts from unmade decisions before work starts.
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#5b6672]">
                  Paste a messy chat or email request. BriefReady quotes only what the client actually wrote, flags vague wording, and turns missing gaps into questions you can send right away.
                </p>
              </div>

              <div className="space-y-3 border-t border-[#d9d9d9] pt-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 rounded-md bg-[#dde3e9] px-2 py-0.5 text-[11px] font-bold text-[#0f1b27]">CONFIRMED</span>
                  <p className="text-xs leading-5 text-[#5b6672]">Every confirmed requirement cites an exact phrase from the original request.</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 rounded-md bg-[#ece2e2] px-2 py-0.5 text-[11px] font-bold text-[#0f1b27]">UNCLEAR</span>
                  <p className="text-xs leading-5 text-[#5b6672]">Subjective terms like “modern”, “simple”, or “ASAP” are flagged instead of guessed.</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 rounded-md bg-[#e9e9e9] px-2 py-0.5 text-[11px] font-bold text-[#0f1b27]">MISSING</span>
                  <p className="text-xs leading-5 text-[#5b6672]">Unsettled fields stay marked “To be confirmed” and surface as prioritised client questions.</p>
                </div>
              </div>
            </div>

            {/* Composer card */}
            <section className="card lg:col-span-7">
              {stashedDraft && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bfafaf] bg-[#f8f5f5] px-3.5 py-2.5 text-xs text-[#0f1b27]">
                  <span>Editing request — your previous review is saved until you re-analyze.</span>
                  <button type="button" className="btn py-1 px-3 text-xs" onClick={cancelEditSource}>
                    Back to current review
                  </button>
                </div>
              )}
              <div className="mb-2 flex items-center justify-between gap-2">
                <label htmlFor="request" className="font-editorial text-lg font-semibold text-[#0f1b27]">
                  Paste the client’s request
                </label>
                <div className="flex items-center gap-3">
                  {input.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setInput("")}
                      className="text-xs font-semibold text-[#5b6672] underline decoration-[#d9d9d9] underline-offset-2 hover:text-[#0f1b27]"
                    >
                      Clear
                    </button>
                  )}
                  <span className="text-xs font-medium text-[#5b6672]">{input.length} / {MAX_CHARS}</span>
                </div>
              </div>
              <textarea
                id="request"
                className="field w-full bg-[#fafafa] text-sm leading-7"
                rows={8}
                maxLength={MAX_CHARS}
                placeholder="e.g. Build a modern website quickly."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    run();
                  }
                }}
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#5b6672]">Try an example:</span>
                {EXAMPLES.map(([name, text]) => (
                  <button key={name} type="button" className="btn py-1 px-3 text-xs" onClick={() => setInput(text)}>{name}</button>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button className="btn btn-primary flex-1 py-2.5 text-sm" disabled={!input.trim() || busy} onClick={run}>
                  {busy ? "Reviewing…" : stashedDraft ? "Re-analyze request" : "Review request"}
                </button>
                {stashedDraft && (
                  <button type="button" className="btn py-2.5 text-sm" onClick={cancelEditSource}>
                    Cancel
                  </button>
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-[#5b6672]">
                Remove names, phone numbers and other personal details first. The text may be sent to Google’s Gemini AI.
                BriefReady has no database; your draft stays in this browser. Tip: press Ctrl+Enter to submit.
              </p>
            </section>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* Left workspace: status + source + interactive findings */}
            <div className="min-w-0 space-y-5 lg:col-span-6">
              <p role="status" className="rounded-xl border border-[#d9d9d9] border-l-4 border-l-[#bfafaf] bg-white px-4 py-3 text-sm text-[#0f1b27] shadow-xs">
                <span className="font-semibold">{decided!.confirmed} confirmed · {decided!.open} still open.</span>{" "}
                {draft.mode === "ai"
                  ? "Extracted with AI, and every quote checked against the request."
                  : "AI was unavailable, so basic rules were used. They may miss details: please check and add points."}
              </p>

              <section className="card">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-semibold text-[#0f1b27]">Original request</h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#5b6672]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-3 w-4 rounded-sm border-b-2 border-[#0f1b27] bg-[#dde3e9]" />
                      Confirmed
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-3 w-4 rounded-sm border-b-2 border-dotted border-[#8c7474] bg-[#ece2e2]" />
                      Unclear
                    </span>
                  </div>
                </div>
                <div className="max-h-[38vh] overflow-y-auto rounded-xl border border-[#e5e5e5] bg-[#fafafa] p-4">
                  <Source text={draft.source} findings={draft.findings} />
                </div>
              </section>

              <Findings findings={draft.findings} onChange={(findings) => patch({ findings })} />
            </div>

            {/* Right workspace: sticky tabbed output shell */}
            <div className="min-w-0 lg:sticky lg:top-22 lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[#d9d9d9] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9d9d9] bg-[#fafafa] px-4 py-2.5">
                  <div className="flex flex-wrap gap-1" role="tablist" aria-label="Generated deliverables">
                    {(
                      [
                        ["brief", "Project brief"],
                        ["checklist", "Checklist"],
                        ["questions", `Questions (${generatedQuestions.length})`],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        role="tab"
                        aria-selected={tab === key}
                        onClick={() => setTab(key)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          tab === key
                            ? "bg-[#0f1b27] text-white"
                            : "text-[#5b6672] hover:bg-[#ececec] hover:text-[#0f1b27]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={copyAll}
                      className="rounded-full border border-[#d9d9d9] bg-white px-3 py-1 text-xs font-semibold text-[#0f1b27] transition hover:border-[#0f1b27]"
                    >
                      {copiedAll ? "✓ Copied all" : "Copy all"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab(tab === "all" ? "brief" : "all")}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        tab === "all"
                          ? "border-[#0f1b27] bg-[#0f1b27] text-white"
                          : "border-[#d9d9d9] bg-white text-[#5b6672] hover:text-[#0f1b27]"
                      }`}
                    >
                      {tab === "all" ? "Tabbed view" : "Show all"}
                    </button>
                  </div>
                </div>

                {tab === "all" ? (
                  <div className="divide-y divide-[#d9d9d9]">
                    <OutputBox
                      embedded
                      title="Project brief"
                      subtitle="Confirmed facts only — open items stay marked “To be confirmed”."
                      value={briefText}
                      edited={draft.brief !== null}
                      onChange={(brief) => patch({ brief })}
                      onReset={() => patch({ brief: null })}
                    />
                    <OutputBox
                      embedded
                      title="Deliverables checklist"
                      subtitle="Deliverables, features, and core kickoff blockers."
                      value={checklistText}
                      edited={draft.checklist !== null}
                      onChange={(checklist) => patch({ checklist })}
                      onReset={() => patch({ checklist: null })}
                    />
                    <OutputBox
                      embedded
                      title="Questions for the client"
                      subtitle="Up to 6 plain-English questions ranked by kickoff risk."
                      value={questionsText}
                      edited={draft.questions !== null}
                      onChange={(questions) => patch({ questions })}
                      onReset={() => patch({ questions: null })}
                    />
                  </div>
                ) : tab === "brief" ? (
                  <OutputBox
                    embedded
                    title="Project brief"
                    subtitle="Confirmed facts only — open items stay marked “To be confirmed”."
                    value={briefText}
                    edited={draft.brief !== null}
                    onChange={(brief) => patch({ brief })}
                    onReset={() => patch({ brief: null })}
                  />
                ) : tab === "checklist" ? (
                  <OutputBox
                    embedded
                    title="Deliverables checklist"
                    subtitle="Deliverables, features, and core kickoff blockers."
                    value={checklistText}
                    edited={draft.checklist !== null}
                    onChange={(checklist) => patch({ checklist })}
                    onReset={() => patch({ checklist: null })}
                  />
                ) : (
                  <OutputBox
                    embedded
                    title="Questions for the client"
                    subtitle="Up to 6 plain-English questions ranked by kickoff risk."
                    value={questionsText}
                    edited={draft.questions !== null}
                    onChange={(questions) => patch({ questions })}
                    onReset={() => patch({ questions: null })}
                  />
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      <footer className="border-t border-[#d9d9d9] bg-white/70 py-4 text-center text-xs text-[#5b6672]">
        Drafts are suggestions. Verify quoted requirements and open questions before sending to a client.
      </footer>
    </div>
  );
}