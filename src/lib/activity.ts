import type { Expense } from "./types";
import { monthKey } from "./utils";

/** Split expenses and settlements, newest first. */
export function recentActivity(expenses: Expense[], limit = 8): Expense[] {
  return [...expenses].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, limit);
}

export interface DayGroup {
  /** Local calendar day, `YYYY-MM-DD`. */
  key: string;
  /** "Today", "Yesterday" or a short date (with the year when it isn't this year). */
  label: string;
  items: Expense[];
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dayLabel(d: Date, now: Date): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dayKey(d) === dayKey(now)) return "Today";
  if (dayKey(d) === dayKey(yesterday)) return "Yesterday";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** Expenses bucketed by local day, newest day first and newest first within a day. */
export function groupByDay(expenses: Expense[], now: Date = new Date()): DayGroup[] {
  const groups = new Map<string, DayGroup>();
  for (const e of recentActivity(expenses, expenses.length)) {
    const d = new Date(e.date);
    const key = dayKey(d);
    let group = groups.get(key);
    if (!group) {
      group = { key, label: dayLabel(d, now), items: [] };
      groups.set(key, group);
    }
    group.items.push(e);
  }
  return [...groups.values()];
}

export type ActivityFilter = "all" | "expenses" | "settlements";

/**
 * The ledger a row names: the group, "Direct" for non-group money, or null
 * when the group isn't known here (the row then shows a date instead).
 */
export function ledgerLabel(e: Expense, groupName?: string): string | null {
  if (groupName) return groupName;
  return e.groupId ? null : "Direct";
}

/** Your side of a settlement: you paid, you received, or it was between two others. */
export function settlementSide(e: Expense, myId: string | null): "paid" | "received" | "settled" {
  if (e.paidBy === myId) return "paid";
  return e.splits[0]?.personId === myId ? "received" : "settled";
}

/**
 * What a row in the activity list shows, as one lowercase string to search:
 * "X paid Y", "settlement" and your side for a settlement; the description and
 * "X paid" for an expense; plus the ledger. Searching only this keeps every
 * match visible on screen.
 */
export function activityText(
  e: Expense,
  nameOf: (id: string) => string,
  myId: string | null,
  groupName?: string,
): string {
  const where = ledgerLabel(e, groupName) ?? "";
  const payer = nameOf(e.paidBy);
  const text = e.isSettlement
    ? `${payer} paid ${nameOf(e.splits[0]?.personId ?? "")} settlement ${settlementSide(e, myId)} ${where}`
    : `${e.description} ${payer} paid ${where}`;
  return text.trim().toLowerCase();
}

/** Newest first, narrowed to one kind and to rows whose text contains the query. */
export function filterActivity(
  expenses: Expense[],
  filter: ActivityFilter,
  query: string,
  textOf: (e: Expense) => string,
): Expense[] {
  const q = query.trim().toLowerCase();
  return recentActivity(expenses, expenses.length).filter((e) => {
    if (filter === "expenses" && e.isSettlement) return false;
    if (filter === "settlements" && !e.isSettlement) return false;
    return !q || textOf(e).includes(q);
  });
}

export interface MonthGroup {
  /** `YYYY-MM`, local time. */
  key: string;
  /** "November 2026". */
  label: string;
  items: Expense[];
}

/** Already-sorted expenses bucketed by local calendar month, in the order given. */
export function groupByMonth(expenses: Expense[]): MonthGroup[] {
  const groups = new Map<string, MonthGroup>();
  for (const e of expenses) {
    const key = monthKey(e.date);
    let group = groups.get(key);
    if (!group) {
      const label = new Date(e.date).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      group = { key, label, items: [] };
      groups.set(key, group);
    }
    group.items.push(e);
  }
  return [...groups.values()];
}
