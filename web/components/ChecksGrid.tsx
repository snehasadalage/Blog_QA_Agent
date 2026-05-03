"use client";
import { Check } from "lucide-react";

export type CheckOption = { id: string; label: string };

export function ChecksGrid({
  options,
  selected,
  onToggle,
}: {
  options: CheckOption[];
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {options.map((opt) => {
        const checked = selected.has(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onToggle(opt.id)}
            className={`group flex items-center gap-3 rounded-xl border bg-surface-2 px-4 py-3 text-left transition
              ${checked ? "border-border-strong" : "border-border hover:border-border-strong"}`}
          >
            <span
              className={`relative h-5 w-5 shrink-0 rounded-md grid place-items-center transition
                ${checked
                  ? "bg-accent border-accent"
                  : "bg-surface-3 border border-border-strong group-hover:border-muted-2"}`}
            >
              {checked && <Check size={13} strokeWidth={3} className="text-white" />}
            </span>
            <span className="text-sm text-ink">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
