import { useId } from "react";
import { formatINR } from "@/lib/utils";
import type { GroupSpend } from "@/lib/insights";

/** Insights: how your split spending divides between groups (all time), bars scaled to the largest. */
export function GroupSpendCard({ rows }: Readonly<{ rows: GroupSpend[] }>) {
  const max = Math.max(...rows.map((r) => r.amount), 1);
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3.5">
      <h2 id={headingId} className="text-lg font-semibold text-text">
        Split spending by group <span className="text-[0.8125rem] font-semibold text-text-2">(all time)</span>
      </h2>
      <ul className="flex flex-col gap-3.5">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-bold text-text">{r.name}</span>
              <span className="shrink-0 font-bold text-text tnum">{formatINR(r.amount, { decimals: false })}</span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-surface-inset">
              <div className="h-full rounded-full bg-brand" style={{ width: `${(r.amount / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
