import type { CategoryKey, Expense, ID } from "./types";
import { monthKey, roundMoney } from "./utils";

/**
 * Model: every expense is fronted by `paidBy` and consumed via `splits`.
 * A person's net = (what they paid) − (what they consumed).
 * Positive net ⇒ they are owed money.
 */

/** Net for each member within a scope (+ ⇒ owed). */
export function memberNet(expenses: Expense[]): Map<ID, number> {
  const net = new Map<ID, number>();
  const add = (id: ID, v: number) => net.set(id, (net.get(id) ?? 0) + v);
  for (const e of expenses) {
    add(e.paidBy, e.amount);
    for (const s of e.splits) add(s.personId, -s.amount);
  }
  return net;
}

export interface Transfer {
  from: ID;
  to: ID;
  amount: number;
}

/** Greedy minimal settle-up plan for a set of net balances. */
export function simplifyDebts(net: Map<ID, number>): Transfer[] {
  const debtors: { id: ID; amt: number }[] = [];
  const creditors: { id: ID; amt: number }[] = [];
  for (const [id, v] of net) {
    if (v < -0.01) debtors.push({ id, amt: -v });
    else if (v > 0.01) creditors.push({ id, amt: v });
  }
  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    transfers.push({ from: debtors[i].id, to: creditors[j].id, amount: Math.round(pay * 100) / 100 });
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt < 0.01) i++;
    if (creditors[j].amt < 0.01) j++;
  }
  return transfers;
}

/** Minimal settle-up transactions across everyone (globally optimal). */
export function simplifiedPlan(expenses: Expense[]): Transfer[] {
  return simplifyDebts(memberNet(expenses));
}

/**
 * Your rows from the global simplified plan: `+amount` ⇒ they pay you,
 * `−amount` ⇒ you pay them. Payments are optimally routed (Splitwise-style).
 */
export function mySettleRows(expenses: Expense[], meId: ID): { personId: ID; amount: number }[] {
  const plan = simplifiedPlan(expenses);
  const map = new Map<ID, number>();
  for (const t of plan) {
    if (t.to === meId) map.set(t.from, (map.get(t.from) ?? 0) + t.amount);
    else if (t.from === meId) map.set(t.to, (map.get(t.to) ?? 0) - t.amount);
  }
  return toRows(map);
}

/**
 * Who you'd settle with, from a person → amount map: rounded to the paisa (sums
 * of paisa amounts drift in floating point, and these become settlements),
 * dust dropped, biggest owed-to-you first.
 */
function toRows(map: Map<ID, number>): { personId: ID; amount: number }[] {
  return [...map.entries()]
    .map(([personId, amount]) => ({ personId, amount: roundMoney(amount) }))
    .filter((r) => Math.abs(r.amount) > 0.01)
    .sort((a, b) => b.amount - a.amount);
}

const shareOf = (e: Expense, personId: ID) =>
  e.splits.reduce((sum, s) => (s.personId === personId ? sum + s.amount : sum), 0);

/** You paid: everyone else in the split owes you their share. */
function addTheirShares(e: Expense, meId: ID, add: (id: ID, v: number) => void) {
  for (const s of e.splits) if (s.personId !== meId) add(s.personId, s.amount);
}

/**
 * Your direct (non-group) balances, worked out pair by pair: `+amount` ⇒ they
 * pay you, `−amount` ⇒ you pay them. Never simplified. Each person only sees
 * the direct expenses they're part of, so routing one friend's debt through
 * another would give each of you a different answer, and those two friends
 * may not even know each other.
 */
export function directRows(expenses: Expense[], meId: ID): { personId: ID; amount: number }[] {
  const map = new Map<ID, number>();
  const add = (id: ID, v: number) => map.set(id, (map.get(id) ?? 0) + v);
  for (const e of expenses) {
    if (e.paidBy === meId) addTheirShares(e, meId, add);
    else add(e.paidBy, -shareOf(e, meId));
  }
  return toRows(map);
}

/* ---------- scoped balances ---------- *
 * Each group is its own ledger; non-group expenses are the "direct" ledger.
 * A group's balances are simplified *within* the group, so its settle-up is
 * independent of your direct dealings with the same person, and a settlement
 * recorded in one scope only clears that scope. The direct ledger is pairwise
 * (see directRows). `scopeId === null` means the direct ledger.
 */

export type ScopeId = ID | null;

export interface ScopeAmount {
  scopeId: ScopeId; // null ⇒ direct (non-group)
  amount: number; // + they owe you, − you owe them, within this scope
}

export interface PersonDebt {
  personId: ID;
  total: number; // sum across scopes
  scopes: ScopeAmount[]; // nonzero scopes, largest first
}

const DIRECT_KEY = "__direct__";

function bucketByScope(expenses: Expense[]): Map<string, Expense[]> {
  const m = new Map<string, Expense[]>();
  for (const e of expenses) {
    const key = e.groupId ?? DIRECT_KEY;
    const arr = m.get(key);
    if (arr) arr.push(e);
    else m.set(key, [e]);
  }
  return m;
}

/** Your net within a single scope (a group id, or null for the direct ledger). */
export function myScopeNet(expenses: Expense[], meId: ID, scopeId: ScopeId): number {
  let net = 0;
  for (const e of expenses) {
    if ((e.groupId ?? null) !== scopeId) continue;
    if (e.paidBy === meId) net += e.amount;
    for (const s of e.splits) if (s.personId === meId) net -= s.amount;
  }
  return net;
}

/** Per-person debts, broken down by scope: simplified within each group, pairwise for direct. */
export function scopedDebts(expenses: Expense[], meId: ID): PersonDebt[] {
  const byPerson = new Map<ID, ScopeAmount[]>();
  for (const [key, list] of bucketByScope(expenses)) {
    const scopeId: ScopeId = key === DIRECT_KEY ? null : key;
    const rows = scopeId === null ? directRows(list, meId) : mySettleRows(list, meId);
    for (const row of rows) {
      const arr = byPerson.get(row.personId);
      const entry: ScopeAmount = { scopeId, amount: row.amount };
      if (arr) arr.push(entry);
      else byPerson.set(row.personId, [entry]);
    }
  }

  const out: PersonDebt[] = [];
  for (const [personId, scopes] of byPerson) {
    const nonzero = scopes.filter((s) => Math.abs(s.amount) > 0.01);
    if (!nonzero.length) continue;
    nonzero.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    out.push({ personId, total: nonzero.reduce((a, s) => a + s.amount, 0), scopes: nonzero });
  }
  return out.sort((a, b) => b.total - a.total);
}

export interface ScopedTotals {
  net: number;
  owedToYou: number;
  youOwe: number;
}

/** Roll a person-debt list up into your overall net / owed / owe. */
export function scopedTotals(debts: PersonDebt[]): ScopedTotals {
  let owedToYou = 0;
  let youOwe = 0;
  for (const d of debts) {
    if (d.total > 0.01) owedToYou += d.total;
    else if (d.total < -0.01) youOwe += -d.total;
  }
  return { net: owedToYou - youOwe, owedToYou, youOwe };
}

/** Your personal share of one expense (0 for settlements). */
export function myShare(e: Expense, meId: ID): number {
  if (e.isSettlement) return 0;
  return e.splits.filter((s) => s.personId === meId).reduce((a, s) => a + s.amount, 0);
}

export function monthlySpend(expenses: Expense[], meId: ID, mKey: string): number {
  return expenses
    .filter((e) => !e.isSettlement && monthKey(e.date) === mKey)
    .reduce((a, e) => a + myShare(e, meId), 0);
}

export function categoryBreakdown(
  expenses: Expense[],
  meId: ID,
  mKey?: string,
): { category: CategoryKey; amount: number }[] {
  const totals = new Map<CategoryKey, number>();
  for (const e of expenses) {
    if (e.isSettlement) continue;
    if (mKey && monthKey(e.date) !== mKey) continue;
    const share = myShare(e, meId);
    if (share <= 0) continue;
    totals.set(e.category, (totals.get(e.category) ?? 0) + share);
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export interface SplitSide extends ScopedTotals {
  /** How many people you're square-less with on this side. */
  people: number;
  /** Distinct groups involved (0 for the direct ledger). */
  groups: number;
}

export interface SplitOverview {
  /** One-on-one splits, outside any group. */
  direct: SplitSide;
  /** Everything inside a group. */
  group: SplitSide;
  all: ScopedTotals;
}

/**
 * Splits broken into the two kinds people actually think in: what you owe a
 * friend directly, and what's outstanding inside your groups. Each side is
 * settled independently, so they're computed from their own slice of the
 * ledger rather than sliced out of a combined total.
 */
export function splitOverview(expenses: Expense[], meId: ID): SplitOverview {
  const side = (list: Expense[]): SplitSide => {
    const debts = scopedDebts(list, meId);
    const groups = new Set<string>();
    for (const e of list) if (e.groupId) groups.add(e.groupId);
    return { ...scopedTotals(debts), people: debts.length, groups: groups.size };
  };

  const direct = expenses.filter((e) => !e.groupId);
  const grouped = expenses.filter((e) => Boolean(e.groupId));
  return {
    direct: side(direct),
    group: side(grouped),
    all: scopedTotals(scopedDebts(expenses, meId)),
  };
}
