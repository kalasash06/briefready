import type { ReactNode } from "react";
import type { Finding } from "../../shared/types";

/** The original wording, never editable, with cited phrases highlighted. */
export default function Source({ text, findings }: { text: string; findings: Finding[] }) {
  const marks = new Array<"" | "confirmed" | "unclear">(text.length).fill("");
  for (const f of findings) {
    if (!f.span || f.label === "missing") continue;
    for (let i = f.span[0]; i < f.span[1]; i++) if (marks[i] !== "unclear") marks[i] = f.label;
  }
  const parts: ReactNode[] = [];
  let start = 0;
  for (let i = 1; i <= text.length; i++) {
    if (i < text.length && marks[i] === marks[start]) continue;
    const piece = text.slice(start, i);
    const m = marks[start];
    parts.push(
      m === "" ? piece : (
        <mark
          key={start}
          className={
            m === "confirmed"
              ? "rounded-sm bg-[#dde3e9] px-1 py-0.5 text-[#0f1b27] border-b-2 border-[#0f1b27]"
              : "rounded-sm bg-[#ece2e2] px-1 py-0.5 text-[#0f1b27] border-b-2 border-dotted border-[#8c7474]"
          }
        >
          {piece}
        </mark>
      ),
    );
    start = i;
  }
  return <p className="whitespace-pre-wrap break-words text-[15px] leading-8 text-[#0f1b27]">{parts}</p>;
}