import { useState } from "react";

interface Props {
  title: string;
  subtitle?: string;
  value: string;
  edited: boolean;
  onChange: (v: string) => void;
  onReset: () => void;
  embedded?: boolean;
}

export default function OutputBox({ title, subtitle, value, edited, onChange, onReset, embedded = false }: Props) {
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied");
    } catch {
      setStatus("Select and press Ctrl+C");
    }
    setTimeout(() => setStatus(""), 2500);
  }

  const id = title.toLowerCase().replace(/\W+/g, "-");
  return (
    <section className={embedded ? "p-5" : "card"}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id={id} className="font-editorial text-xl font-semibold text-[#0f1b27]">{title}</h2>
          {edited ? (
            <p className="mt-0.5 text-xs font-medium text-[#8c7474]">
              Hand-edited · changes to findings will not overwrite this text
            </p>
          ) : subtitle ? (
            <p className="mt-0.5 text-xs text-[#5b6672]">{subtitle}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {status && status !== "Copied" && <span role="status" className="text-xs font-semibold text-[#0f1b27]">{status}</span>}
          {edited && <button type="button" className="btn" onClick={onReset}>Discard my text edits</button>}
          <button type="button" className="btn btn-primary" onClick={copy}>
            {status === "Copied" ? "✓ Copied" : "Copy"}
          </button>
        </div>
      </div>
      <textarea
        aria-labelledby={id}
        className="field w-full border-[#e5e5e5] bg-[#fcfcfc] p-3.5 font-sans text-sm leading-7 text-[#0f1b27]"
        rows={Math.min(24, Math.max(10, value.split("\n").length + 2))}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </section>
  );
}