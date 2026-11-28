import { SETTLED_EPSILON } from "@/lib/settle";
import type { Expense, ID } from "@/lib/types";

/** One line behind a balance with someone. */
export interface BalanceItem {
  id: ID;
  description: string;
  /** What it moved between the two of you: + they owe you more, − you owe them more. */
  amount: number;
  isSettlement: boolean;
}

const sumFor = (e: Expense, personId: ID) =>
  e.splits.reduce((sum, s) => (s.personId === personId ? sum + s.amount : sum), 0);

/**
 * What one expense moves between you and one other person. Only the payer is
 * owed: if you paid, their share is owed to you; if they paid, yours is owed to
 * them. A settlement is stored the same way (payer → payee split), so it nets
 * out the lines it pays off.
 */
export function pairEffect(e: Expense, myId: ID, personId: ID): number {
  if (e.paidBy === myId) return sumFor(e, personId);
  if (e.paidBy === personId) return -sumFor(e, myId);
  return 0;
}

const chronological = (a: Expense, b: Expense) =>
  Date.parse(a.date) - Date.parse(b.date) || Date.parse(a.createdAt) - Date.parse(b.createdAt);

/**
 * The lines behind your balance with one person, newest first, counting only
 * what's happened since the two of you were last square. They add up to that
 * person's `directRows` balance, which is worked out from the same pairs.
 * Null when there's nothing outstanding.
 */
export function balanceBreakdown(expenses: Expense[], myId: ID, personId: ID): BalanceItem[] | null {
  let running = 0;
  let items: BalanceItem[] = [];
  for (const e of [...expenses].sort(chronological)) {
    const amount = pairEffect(e, myId, personId);
    if (Math.abs(amount) < SETTLED_EPSILON) continue;
    running += amount;
    items.push({ id: e.id, description: e.description, amount, isSettlement: Boolean(e.isSettlement) });
    if (Math.abs(running) < SETTLED_EPSILON) {
      running = 0;
      items = [];
    }
  }
  return items.length ? [...items].reverse() : null;
}

/**
 * Everyone money has moved between you and on this ledger, most recent first.
 * Someone who was only on the same bill (a third person paid) isn't counted:
 * nothing ever passed between the two of you.
 */
export function counterparties(expenses: Expense[], myId: ID): ID[] {
  const seen = new Set<ID>();
  for (const e of [...expenses].sort((a, b) => chronological(b, a))) {
    for (const id of [e.paidBy, ...e.splits.map((s) => s.personId)]) {
      if (id !== myId && pairEffect(e, myId, id) !== 0) seen.add(id);
    }
  }
  return [...seen];
}
