import { useId } from "react";
import { ChartPie } from "lucide-react";
import { Donut } from "@/components/charts/donut";
import { EmptyState } from "@/components/ui/empty-state";
import type { CategorySlice } from "@/lib/insights";
import { formatINR, percentShares } from "@/lib/utils";

/** "Where it went": a donut of this month's categories with a legend that carries the numbers. */
export function CategoryCard({
  slices,
  total,
  centreLabel,
  emptyTitle,
  emptyDescription,
}: Readonly<{
  slices: CategorySlice[];
  total: number;
  centreLabel: string;
  emptyTitle: string;
  emptyDescription: string;
}>) {
  const shares = percentShares(slices.map((s) => s.amount));
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3.5 rounded-[28px] border-[1.5px] border-border p-[18px]">
      <h2 id={headingId} className="text-lg font-semibold text-text">
        Where it went
      </h2>
      {slices.length === 0 ? (
        <EmptyState icon={ChartPie} title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="flex items-center gap-[18px]">
          {/* The legend beside it says everything the donut shows. */}
          <div aria-hidden>
            <Donut data={slices.map((s) => ({ label: s.label, value: s.amount, color: s.color }))} size={132} stroke={18}>
              <span className="text-[0.6875rem] font-bold text-text-2">{centreLabel}</span>
              <span className="text-lg font-semibold text-text tnum">{formatINR(total, { compact: true })}</span>
            </Donut>
          </div>
          <ul className="flex min-w-0 flex-1 flex-col gap-2.5" aria-label="Share by category">
            {slices.map((s, i) => (
              <li key={s.key} className="flex items-center gap-2 text-[0.8125rem]">
                <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} />
                <span className="min-w-0 flex-1 truncate font-semibold text-text">{s.label}</span>
                <span className="font-bold text-text tnum">{shares[i]}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
