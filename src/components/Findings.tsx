import { useState } from "react";
import { addCustomFinding, removeFinding, updateFinding } from "../../shared/analyze";
import { CATEGORIES, CATEGORY_NAMES, type Category, type Finding, type Label } from "../../shared/types";

const GROUPS: { label: Label; title: string; icon: string; badgeClass: string; borderClass: string }[] = [
  { label: "confirmed", title: "Confirmed", icon: "✓", badgeClass: "bg-[#dde3e9] text-[#0f1b27]", borderClass: "border-l-[#0f1b27]" },
  { label: "unclear", title: "Unclear", icon: "?", badgeClass: "bg-[#ece2e2] text-[#0f1b27]", borderClass: "border-l-[#8c7474]" },
  { label: "missing", title: "Missing", icon: "!", badgeClass: "bg-[#e9e9e9] text-[#0f1b27]", borderClass: "border-l-[#94a3b8]" },
];

interface Props { findings: Finding[]; onChange: (f: Finding[]) => void }

export default function Findings({ findings, onChange }: Props) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category>("feature");
  const [filter, setFilter] = useState<"all" | Label>("all");
  const [missingNoteFor, setMissingNoteFor] = useState<Category | null>(null);
  const [missingNoteText, setMissingNoteText] = useState("");

  const update = (id: string, patch: Partial<Finding>) => onChange(updateFinding(findings, id, patch));

  // Points typed by the user have no client quote, so they can never be Confirmed.
  function add() {
    if (!text.trim()) return;
    onChange(addCustomFinding(findings, category, text));
    setText("");
  }

  function submitMissingNote(cat: Category) {
    if (!missingNoteText.trim()) return;
    onChange(addCustomFinding(findings, cat, missingNoteText));
    setMissingNoteFor(null);
    setMissingNoteText("");
  }

  const visibleGroups = filter === "all" ? GROUPS : GROUPS.filter((g) => g.label === filter);

  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[#0f1b27]">Review each point</h2>
          <p className="mt-0.5 text-xs text-[#5b6672]">Only a point with a verified client quote can be marked Confirmed.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter points by status">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filter === "all" ? "bg-[#0f1b27] text-white" : "bg-[#f2f2f2] text-[#5b6672] hover:text-[#0f1b27]"
            }`}
          >
            All ({findings.length})
          </button>
          {GROUPS.map((g) => {
            const count = findings.filter((f) => f.label === g.label).length;
            return (
              <button
                key={g.label}
                type="button"
                onClick={() => setFilter(g.label)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  filter === g.label ? "bg-[#0f1b27] text-white" : `${g.badgeClass} opacity-85 hover:opacity-100`
                }`}
              >
                {g.title} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-5">
        {visibleGroups.map((g) => {
          const list = findings.filter((f) => f.label === g.label);
          return (
            <div key={g.label}>
              <div className={`mb-2.5 flex items-center justify-between rounded-lg px-3 py-1.5 ${g.badgeClass}`}>
                <h3 className="text-xs font-bold tracking-wider uppercase">{g.icon} {g.title}</h3>
                <span className="text-xs font-semibold">{list.length}</span>
              </div>
              <ul className="space-y-2.5">
                {list.map((f) => (
                  <li key={f.id} className={`rounded-xl border border-[#d9d9d9] border-l-4 ${g.borderClass} bg-[#fafafa] p-3.5`}>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="mr-auto text-xs font-bold tracking-wide text-[#0f1b27] uppercase">
                        {CATEGORY_NAMES[f.category]}
                      </span>
                      {f.label === "missing" ? (
                        <button
                          type="button"
                          className="btn py-1 px-3 text-xs"
                          onClick={() => {
                            if (missingNoteFor === f.category) {
                              setMissingNoteFor(null);
                              setMissingNoteText("");
                            } else {
                              setMissingNoteFor(f.category);
                              setMissingNoteText("");
                            }
                          }}
                        >
                          {missingNoteFor === f.category ? "Cancel" : "+ Add note"}
                        </button>
                      ) : (
                        <>
                          <select
                            aria-label={`Label for ${f.text || f.quote}`}
                            className="field py-1 pr-7 pl-2.5 text-xs font-semibold"
                            value={f.label}
                            onChange={(e) => update(f.id, { label: e.target.value as Label })}
                          >
                            <option value="confirmed" disabled={!f.span}>Confirmed</option>
                            <option value="unclear">Unclear</option>
                          </select>
                          <button
                            type="button"
                            className="btn py-1 px-3 text-xs"
                            aria-label={`Remove ${f.text || f.quote}`}
                            onClick={() => onChange(removeFinding(findings, f.id))}
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                    {f.label === "missing" ? (
                      <div className="mt-1.5">
                        <p className="text-sm text-[#5b6672]">Not stated in the request. Left as “To be confirmed”.</p>
                        {missingNoteFor === f.category && (
                          <form
                            className="mt-2.5 flex flex-wrap gap-2"
                            onSubmit={(e) => {
                              e.preventDefault();
                              submitMissingNote(f.category);
                            }}
                          >
                            <input
                              autoFocus
                              aria-label={`Note for ${CATEGORY_NAMES[f.category]}`}
                              placeholder={`Add an open note for ${CATEGORY_NAMES[f.category].toLowerCase()}`}
                              className="field min-w-44 flex-1 py-1.5 text-sm"
                              value={missingNoteText}
                              onChange={(e) => setMissingNoteText(e.target.value)}
                            />
                            <button className="btn btn-primary py-1.5 text-xs">Save note</button>
                          </form>
                        )}
                      </div>
                    ) : (
                      <>
                        <input
                          aria-label={`Wording for ${CATEGORY_NAMES[f.category]}`}
                          className="field mt-2.5 w-full bg-white text-sm"
                          value={f.text}
                          onChange={(e) => update(f.id, { text: e.target.value })}
                        />
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5b6672]">
                          <span>
                            {!f.quote
                              ? "Added by you · stays open until confirmed by client"
                              : f.text !== f.quote
                                ? <>Client wrote: <span className="font-medium text-[#0f1b27]">“{f.quote}”</span> · Edited by you</>
                                : f.label === "unclear"
                                  ? "Quoted verbatim · needs client clarification"
                                  : "Quoted verbatim from request"}
                          </span>
                          {f.quote && f.text !== f.quote && (
                            <button
                              type="button"
                              className="font-semibold text-[#0f1b27] underline decoration-[#bfafaf] underline-offset-2 hover:decoration-[#0f1b27]"
                              onClick={() => update(f.id, { text: f.quote })}
                            >
                              Restore quote
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </li>
                ))}
                {!list.length && <li className="px-1 text-xs text-[#5b6672]">No points in this group.</li>}
              </ul>
            </div>
          );
        })}
      </div>

      <form className="mt-5 flex flex-wrap gap-2 border-t border-[#d9d9d9] pt-4" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <select
          aria-label="Category of new point"
          className="field py-2 text-xs font-medium"
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
        >
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_NAMES[c]}</option>)}
        </select>
        <input
          aria-label="New point"
          placeholder="Add a point to check with the client"
          className="field min-w-40 flex-1 py-2 text-sm"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn btn-primary">Add</button>
      </form>
    </section>
  );
}