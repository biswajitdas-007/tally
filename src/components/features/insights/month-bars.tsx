"use client";

import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn, formatINR } from "@/lib/utils";
import type { MonthSpend } from "@/lib/insights";

/** On the violet card: inactive bars at 65% of the card's ink clear 3:1; the picked one is solid. */
const BAR = "bg-[color-mix(in_srgb,var(--on-tile)_65%,var(--violet))]";

/**
 * Your share for each month as bars. Hover or focus a bar to read its month
 * above; tap, click, or Space/Enter picks it so the reading stays. The latest
 * month is picked to start with. A month with nothing spent draws no bar.
 */
export function MonthBars({ months }: Readonly<{ months: MonthSpend[] }>) {
  const latest = months.at(-1)?.key ?? "";
  const [picked, setPicked] = useState(latest);
  const [hovered, setHovered] = useState<string | null>(null);
  const shown = months.find((m) => m.key === (hovered ?? picked)) ?? months.at(-1);
  const max = Math.max(...months.map((m) => m.value), 1);

  return (
    <div className="mt-3.5">
      <p aria-hidden className="h-[22px] text-[0.8125rem] font-bold">
        {shown && `${shown.long} · ${formatINR(shown.value, { decimals: false })}`}
      </p>
      <ToggleGroup
        aria-label="Your share by month"
        value={[picked]}
        onValueChange={(next) => next[0] && setPicked(next[0])}
        className="grid h-[124px] w-full items-end gap-2.5 border-b border-[color-mix(in_srgb,var(--on-tile)_35%,var(--violet))]"
        style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
      >
        {months.map((m) => (
          <ToggleGroupItem
            key={m.key}
            value={m.key}
            aria-label={`${m.long}: ${formatINR(m.value, { decimals: false })}`}
            onPointerEnter={() => setHovered(m.key)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(m.key)}
            onBlur={() => setHovered(null)}
            className="group/bar h-full min-w-0 items-end rounded-none bg-transparent p-0 hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--on-tile)] focus-visible:ring-0 data-pressed:bg-transparent"
          >
            <span
              className={cn(
                "block w-full max-w-[30px] rounded-t-[4px] group-data-pressed/bar:bg-on-tile",
                m.key === hovered ? "bg-on-tile" : BAR,
              )}
              style={{ height: m.value > 0 ? `${Math.max((m.value / max) * 100, 3)}%` : 0 }}
            />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div
        aria-hidden
        className="mt-2 grid gap-2.5 text-center text-xs font-bold text-[color-mix(in_srgb,var(--on-tile)_85%,var(--violet))]"
        style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
      >
        {months.map((m) => (
          <span key={m.key}>{m.short}</span>
        ))}
      </div>
    </div>
  );
}
