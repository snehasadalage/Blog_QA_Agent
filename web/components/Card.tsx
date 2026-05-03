import { ReactNode } from "react";

export function Card({
  label,
  children,
  className = "",
}: {
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl bg-surface border border-border/80 shadow-card p-5 sm:p-6 ${className}`}
    >
      {label && <div className="eyebrow mb-4">{label}</div>}
      {children}
    </section>
  );
}
