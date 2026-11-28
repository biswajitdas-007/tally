import { monthlySpend, myShare } from "./balances";
import { CATEGORIES } from "./categories";
import { monthKeyOf, monthLabel } from "./months";
import type { CategoryKey, Expense, Group } from "./types";
// "Nov": utils' short month, as the trend's axis labels.
import { monthLabel as shortMonth } from "./utils";

export interface GroupSpend {
  /** The group id, or "personal" for one-on-one splits. */
  id: string;
  personal: boolean;
  name: string;
  /** The group's stored icon (null for personal, or a group that no longer exists). */
  icon: string | null;
  amount: number;
}

/** Your share of all split spending, per group (and one-on-one), largest first. */
export function spendByGroup(expenses: Expense[], groups: Group[], myId: string): GroupSpend[] {
  const totals = new Map<string, number>();
  for (const e of expenses) {
    if (e.isSettlement) continue;
    const key = e.groupId ?? "personal";
    totals.set(key, (totals.get(key) ?? 0) + myShare(e, myId));
  }
  return [...totals.entries()]
    .map(([id, amount]) => {
      const group = groups.find((g) => g.id === id);
      const personal = id === "personal";
      return {
        id,
        personal,
        name: personal ? "Personal / 1-on-1" : (group?.name ?? "—"),
        icon: group?.icon ?? null,
        amount,
      };
    })
    .filter((g) => g.amount > 0.5)
    .sort((a, b) => b.amount - a.amount);
}

/** One month in the spend trend. */
export interface MonthSpend {
  /** `YYYY-MM`. */
  key: string;
  /** "Nov". */
  short: string;
  /** "November 2026". */
  long: string;
  value: number;
}

/** Your share of split spending for the `count` months ending with `end`'s, oldest first. */
export function spendTrend(expenses: Expense[], myId: string, end: Date, count = 6): MonthSpend[] {
  return Array.from({ length: count }, (_, i) => {
    const key = monthKeyOf(new Date(end.getFullYear(), end.getMonth() - (count - 1 - i), 1));
    return { key, short: shortMonth(key), long: monthLabel(key), value: monthlySpend(expenses, myId, key) };
  });
}

export interface SpendChange {
  /** Whole percent, never negative. */
  pct: number;
  /** "flat" when the change rounds to 0%. */
  trend: "up" | "down" | "flat";
}

/** How this month compares with the last, or null when there's nothing last month to compare with. */
export function spendChange(thisSpend: number, lastSpend: number): SpendChange | null {
  if (lastSpend <= 0) return null;
  const pct = Math.round((Math.abs(thisSpend - lastSpend) / lastSpend) * 100);
  if (pct === 0) return { pct, trend: "flat" };
  return { pct, trend: thisSpend > lastSpend ? "up" : "down" };
}

export interface CategorySlice {
  key: CategoryKey;
  label: string;
  color: string;
  amount: number;
}

/**
 * At most `max` slices (at least one), largest first. Past that, the smallest
 * categories fold into "Other" (along with anything already filed as Other),
 * which then goes last, so a chart never needs more colours than it can tell apart.
 */
export function foldCategories(breakdown: { category: CategoryKey; amount: number }[], max = 5): CategorySlice[] {
  const slice = (key: CategoryKey, amount: number): CategorySlice => ({
    key,
    label: CATEGORIES[key].label,
    color: CATEGORIES[key].color,
    amount,
  });
  const limit = Math.max(1, max);
  const sorted = [...breakdown].sort((a, b) => b.amount - a.amount);
  if (sorted.length <= limit) return sorted.map((b) => slice(b.category, b.amount));
  const named = sorted.filter((b) => b.category !== "other").slice(0, limit - 1);
  const keep = new Set(named.map((b) => b.category));
  const rest = sorted.filter((b) => !keep.has(b.category)).reduce((sum, b) => sum + b.amount, 0);
  return [...named.map((b) => slice(b.category, b.amount)), slice("other", rest)];
}
