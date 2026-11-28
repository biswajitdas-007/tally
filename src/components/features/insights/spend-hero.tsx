import { useId } from "react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { MonthBars } from "@/components/features/insights/month-bars";
import { spendChange, type MonthSpend, type SpendChange } from "@/lib/insights";
import { monthLabel, monthName } from "@/lib/months";
import { cn, formatINR } from "@/lib/utils";

/** The card's ink at 85% over violet: still ≥4.5:1 in both themes. */
const MUTED = "text-[color-mix(in_srgb,var(--on-tile)_85%,var(--violet))]";

const TREND = {
  up: { Icon: TrendingUp, tone: "text-negative", said: " more than", caption: "Up from" },
  down: { Icon: TrendingDown, tone: "text-positive", said: " less than", caption: "Down from" },
  flat: { Icon: Minus, tone: "text-text-2", said: " change from", caption: "About the same as" },
} as const;

function caption(prevKey: string, lastSpend: number, change: SpendChange | null): string {
  if (!change) return "Your share of every split";
  if (change.trend === "flat") return `${TREND.flat.caption} ${monthName(prevKey)}`;
  return `${TREND[change.trend].caption} ${formatINR(lastSpend, { decimals: false })} in ${monthName(prevKey)}`;
}

/** What your splits cost you this month, against last month, with the last six months as bars. */
export function SpendHero({
  thisKey,
  prevKey,
  isCurrent,
  spend,
  lastSpend,
  months,
}: Readonly<{
  thisKey: string;
  prevKey: string;
  isCurrent: boolean;
  spend: number;
  lastSpend: number;
  months: MonthSpend[];
}>) {
  const headingId = useId();
  const change = spendChange(spend, lastSpend);
  const trend = change ? TREND[change.trend] : null;

  return (
    <section aria-labelledby={headingId} className="rounded-[28px] bg-violet p-5 text-on-tile">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className={cn("text-sm font-semibold", MUTED)}>
            {isCurrent ? "You spent this month" : `You spent in ${monthLabel(thisKey)}`}
          </h2>
          <p className="mt-0.5 text-[2.5rem] leading-tight font-semibold tracking-[-0.04em] tnum">
            {formatINR(spend, { decimals: false })}
          </p>
        </div>
        {change && trend && (
          <span
            className={cn(
              "mt-1 flex shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 py-1.5 text-[0.8125rem] font-bold",
              trend.tone,
            )}
          >
            <trend.Icon className="size-3.5" strokeWidth={2.2} aria-hidden />
            {change.pct}%<span className="sr-only">{trend.said} the month before</span>
          </span>
        )}
      </div>
      <p className={cn("mt-0.5 text-[0.8125rem]", MUTED)}>{caption(prevKey, lastSpend, change)}</p>
      <MonthBars key={thisKey} months={months} />
    </section>
  );
}
