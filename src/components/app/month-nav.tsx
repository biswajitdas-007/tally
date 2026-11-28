"use client";

import type { Dispatch, SetStateAction } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clampMonth, monthKeyOf, monthLabel } from "@/lib/months";
import { cn } from "@/lib/utils";

/** Step back and forward through months. Never past the current one — there's
 *  nothing to see in a month that hasn't happened. */
export function MonthNav({
  value,
  onChange,
  className,
}: Readonly<{
  /** First of the month being viewed. */
  value: Date;
  /**
   * A state setter, not a plain callback: two quick clicks land in the same
   * React batch, and computing the next month from `value` would read a stale
   * closure both times and lose a step.
   */
  onChange: Dispatch<SetStateAction<Date>>;
  className?: string;
}>) {
  const key = monthKeyOf(value);
  const atLatest = key >= monthKeyOf(new Date());
  const shift = (n: number) => onChange((d) => clampMonth(new Date(d.getFullYear(), d.getMonth() + n, 1)));

  return (
    <div className={cn("flex items-center justify-between rounded-full bg-surface-2 p-1", className)}>
      <Button
        variant="secondary"
        size="icon"
        onClick={() => shift(-1)}
        aria-label="Previous month"
        className="rounded-full border-0"
      >
        <ChevronLeft className="size-5" strokeWidth={2} aria-hidden />
      </Button>
      {/* Announced when it changes, so stepping months by keyboard says where you are. */}
      <span aria-live="polite" className="text-[0.9375rem] font-bold text-text">
        {monthLabel(key)}
      </span>
      <Button
        variant="secondary"
        size="icon"
        onClick={() => shift(1)}
        disabled={atLatest}
        // Stepping forward onto the latest month disables this; keep focus on it rather than losing it.
        focusableWhenDisabled
        aria-label="Next month"
        className="rounded-full border-0 data-disabled:bg-transparent data-disabled:shadow-none"
      >
        <ChevronRight className="size-5" strokeWidth={2} aria-hidden />
      </Button>
    </div>
  );
}
