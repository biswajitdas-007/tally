"use client";

import Link from "next/link";
import { ChevronLeft, Plus, Receipt, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExpenseRow } from "@/components/features/expense-row";
import { groupByDay } from "@/lib/activity";
import { SETTLED_EPSILON } from "@/lib/settle";
import { cn, formatINR, roundMoney } from "@/lib/utils";
import type { Expense } from "@/lib/types";

/*
 * The pieces every ledger screen (a group, or the direct ledger) is built from:
 * a coloured band, a balance card floating over it, and Expenses/Balances tabs.
 */

/** The brand ring vanishes on some band colours; the on-band text colour is ≥4.5:1 on all of them. */
export const ON_BAND_FOCUS = "focus-visible:outline-[var(--on-tile)] focus-visible:ring-0";

/**
 * The coloured band at the top of a ledger, with the back link to Ledgers.
 * `fill` is the band colour; text uses `--on-tile`, which every group colour and
 * the brand colour are paired with (white in light mode, ink in dark).
 */
export function LedgerBand({
  fill,
  actions,
  children,
}: Readonly<{ fill: string; actions?: React.ReactNode; children: React.ReactNode }>) {
  return (
    <header
      className="relative -mx-4 -mt-4 overflow-hidden px-4 pt-3 pb-16 text-on-tile md:mx-0 md:mt-0 md:rounded-[28px] md:px-6 md:pt-5"
      style={{ "--band": fill, background: "var(--band)" } as React.CSSProperties}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-10 -right-8 size-[140px] rounded-full bg-[color-mix(in_srgb,var(--on-tile)_12%,transparent)]"
      />
      <div className="relative flex items-center justify-between">
        <Link
          href="/groups"
          className={cn("-ml-1 flex h-11 items-center gap-1 rounded-[12px] pr-2 pl-1 text-[0.9375rem] font-bold", ON_BAND_FOCUS)}
        >
          <ChevronLeft className="size-5" strokeWidth={1.8} aria-hidden /> Ledgers
        </Link>
        {actions}
      </div>
      <div className="relative">{children}</div>
    </header>
  );
}

/** Rounded and thresholded exactly like the balance rows (see toRows in lib/balances). */
const isSettled = (net: number) => Math.abs(roundMoney(net)) <= SETTLED_EPSILON;

function netTone(net: number): string {
  if (isSettled(net)) return "text-text";
  return net > 0 ? "text-positive" : "text-negative";
}

/** Your position in a ledger, floating over its band, with the ledger's actions beside it. */
export function LedgerBalanceCard({
  label,
  net,
  children,
}: Readonly<{ label: string; net: number; children: React.ReactNode }>) {
  // Same threshold as the balance rows, so the card never says "Settled" above a row that isn't.
  const settled = isSettled(net);
  return (
    <section
      aria-label={label}
      className="relative -mt-11 flex flex-wrap items-center gap-3 rounded-[26px] border border-transparent bg-surface p-[18px] shadow-[var(--shadow-lg)] md:mx-4 dark:border-border"
    >
      {/* flex-wrap + a max-content minimum: a long amount pushes the actions onto their own row instead of running under them. */}
      <div className={cn("min-w-[min(100%,max-content)] flex-1", netTone(net))}>
        <p className="text-[0.8125rem] font-semibold text-text-2">{label}</p>
        <p className="text-[1.875rem] leading-tight font-semibold tracking-[-0.03em] tnum">
          {settled ? "Settled" : formatINR(Math.abs(net))}
        </p>
        {!settled && <p className="text-[0.8125rem] font-semibold">{net > 0 ? "you are owed" : "you owe"}</p>}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-3">{children}</div>
    </section>
  );
}

/** The primary Add button on a balance card. */
export function LedgerAddButton({ onClick }: Readonly<{ onClick: () => void }>) {
  return (
    <Button onClick={onClick} className="shrink-0 rounded-full px-4 font-bold">
      <Plus className="size-4" strokeWidth={2} aria-hidden /> Add
    </Button>
  );
}

const TAB = "rounded-full";

/** Expenses and Balances, as pill tabs. */
export function LedgerTabs({
  label,
  count,
  expenses,
  balances,
}: Readonly<{ label: string; count: number; expenses: React.ReactNode; balances: React.ReactNode }>) {
  return (
    <Tabs defaultValue="expenses">
      <TabsList aria-label={label} className="w-full rounded-full p-1">
        <TabsTrigger value="expenses" className={TAB}>
          Expenses ({count})
        </TabsTrigger>
        <TabsTrigger value="balances" className={TAB}>
          Balances
        </TabsTrigger>
      </TabsList>
      <TabsContent value="expenses">{expenses}</TabsContent>
      <TabsContent value="balances">{balances}</TabsContent>
    </Tabs>
  );
}

/** A ledger's expenses under day headings, or an invitation to add the first. */
export function LedgerExpenses({
  expenses,
  onAdd,
  emptyDescription,
}: Readonly<{ expenses: Expense[]; onAdd: () => void; emptyDescription: string }>) {
  if (expenses.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Receipt}
          title="No expenses yet"
          description={emptyDescription}
          action={
            <Button onClick={onAdd}>
              <Plus className="h-4 w-4" /> Add expense
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {groupByDay(expenses).map((day) => (
        <div key={day.key}>
          <h2 className="py-1 text-xs font-semibold tracking-[0.06em] text-text-2 uppercase">{day.label}</h2>
          <div className="-mx-4 flex flex-col md:-mx-2">
            {day.items.map((e) => (
              <ExpenseRow key={e.id} expense={e} detail="none" className="rounded-[16px] py-2 md:px-2" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A centred "nothing here" card for a ledger section. */
export function LedgerEmpty({
  icon,
  title,
  description,
}: Readonly<{ icon: LucideIcon; title: string; description: string }>) {
  return (
    <Card>
      <EmptyState icon={icon} title={title} description={description} />
    </Card>
  );
}
