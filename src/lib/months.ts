/** Calendar-month helpers shared by Insights and its month picker. */

/** `YYYY-MM` for the month `d` falls in (local time). */
export function monthKeyOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "October": the month alone, for "Up from ₹X in October". */
export function monthName(mKey: string): string {
  const [y, m] = mKey.split("-").map(Number);
  return new Date(y, m - 1).toLocaleDateString("en-IN", { month: "long" });
}

/** "Sept 2026": short enough for a chart's centre. */
export function shortMonthLabel(mKey: string): string {
  const [y, m] = mKey.split("-").map(Number);
  return new Date(y, m - 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function monthLabel(mKey: string): string {
  const [y, m] = mKey.split("-").map(Number);
  return new Date(y, m - 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

/** First of `d`'s month, never later than the current one — there's nothing to
 *  show in a month that hasn't happened. */
export function clampMonth(d: Date, now = new Date()): Date {
  const ceiling = new Date(now.getFullYear(), now.getMonth(), 1);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  return first > ceiling ? ceiling : first;
}

/**
 * Reads a "YYYY-MM" URL parameter into the first of that month, so moving
 * between Insights and the report keeps the month you were looking at.
 * Anything unparseable falls back to the current month.
 */
export function monthFromParam(param: string | null | undefined, now = new Date()): Date {
  const match = param?.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!match) return clampMonth(now, now);
  return clampMonth(new Date(Number(match[1]), Number(match[2]) - 1, 1), now);
}
