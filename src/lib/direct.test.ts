import { describe, expect, it } from "vitest";
import { balanceBreakdown, counterparties, pairEffect } from "./direct";
import { directRows } from "./balances";
import type { Expense } from "./types";

const expense = (o: Partial<Expense>): Expense =>
  ({
    id: "e", groupId: null, description: "x", amount: 0, category: "other", paidBy: "me", splits: [],
    date: "2026-11-20T10:00:00.000Z", createdBy: "me", createdAt: "2026-11-20T10:00:00.000Z", ...o,
  }) as Expense;

const split = (me: number, them: number, other = 0) =>
  [
    { personId: "me", amount: me },
    { personId: "sana", amount: them },
    ...(other ? [{ personId: "kabir", amount: other }] : []),
  ];

const CONCERT = expense({ id: "concert", description: "Concert tickets", amount: 2400, splits: split(1200, 1200), date: "2026-11-21T10:00:00.000Z" });
const CAB = expense({ id: "cab", description: "Cab to airport", amount: 560, splits: split(280, 280), date: "2026-11-22T10:00:00.000Z" });

describe("pairEffect", () => {
  it("owes the payer the other person's share", () => {
    expect(pairEffect(CONCERT, "me", "sana")).toBe(1200);
    expect(pairEffect({ ...CONCERT, paidBy: "sana" }, "me", "sana")).toBe(-1200);
  });

  it("moves nothing between you two when someone else paid", () => {
    expect(pairEffect({ ...CONCERT, paidBy: "kabir" }, "me", "sana")).toBe(0);
  });
});

describe("balanceBreakdown", () => {
  it("lists what makes up the balance, newest first", () => {
    expect(balanceBreakdown([CONCERT, CAB], "me", "sana")).toEqual([
      { id: "cab", description: "Cab to airport", amount: 280, isSettlement: false },
      { id: "concert", description: "Concert tickets", amount: 1200, isSettlement: false },
    ]);
  });

  it("starts over each time you were square", () => {
    const paid = expense({ id: "paid", isSettlement: true, paidBy: "sana", amount: 1200, splits: [{ personId: "me", amount: 1200 }], date: "2026-11-21T12:00:00.000Z" });
    expect(balanceBreakdown([CAB, paid, CONCERT], "me", "sana")?.map((i) => i.id)).toEqual(["cab"]);
  });

  it("keeps a part payment as a line of its own", () => {
    const part = expense({ id: "part", isSettlement: true, paidBy: "sana", amount: 200, splits: [{ personId: "me", amount: 200 }], date: "2026-11-23T10:00:00.000Z" });
    const items = balanceBreakdown([CONCERT, CAB, part], "me", "sana");
    expect(items?.[0]).toEqual({ id: "part", description: "x", amount: -200, isSettlement: true });
    expect(items).toHaveLength(3);
  });

  it("orders same-day lines by when they were added", () => {
    const a = expense({ id: "a", amount: 200, splits: split(100, 100), createdAt: "2026-11-20T09:00:00.000Z" });
    const b = expense({ id: "b", amount: 200, splits: split(100, 100), createdAt: "2026-11-20T11:00:00.000Z" });
    expect(balanceBreakdown([b, a], "me", "sana")?.map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("adds up to the balance shown for that person", () => {
    const part = expense({ id: "part", isSettlement: true, paidBy: "sana", amount: 200, splits: [{ personId: "me", amount: 200 }], date: "2026-11-23T10:00:00.000Z" });
    const lunch = expense({ id: "lunch", paidBy: "sana", amount: 640, splits: split(320, 320), date: "2026-11-19T10:00:00.000Z" });
    const all = [lunch, CONCERT, CAB, part];
    const sum = (balanceBreakdown(all, "me", "sana") ?? []).reduce((s, i) => s + i.amount, 0);
    expect(sum).toBeCloseTo(directRows(all, "me")[0].amount, 2);
  });

  it("has nothing to show when you're square", () => {
    const paid = expense({ id: "paid", isSettlement: true, paidBy: "sana", amount: 1200, splits: [{ personId: "me", amount: 1200 }] });
    expect(balanceBreakdown([CONCERT, paid], "me", "sana")).toBeNull();
    expect(balanceBreakdown([], "me", "sana")).toBeNull();
  });
});

describe("balanceBreakdown edge cases", () => {
  it("skips bills where a third person paid", () => {
    const kabirPaid = expense({ id: "k", paidBy: "kabir", amount: 900, splits: split(300, 300, 300) });
    expect(balanceBreakdown([kabirPaid, CAB], "me", "sana")?.map((i) => i.id)).toEqual(["cab"]);
  });

  it("works the same way when you're the one who owes", () => {
    const sanaPaid = expense({ id: "s", paidBy: "sana", amount: 800, splits: split(400, 400), date: "2026-11-20T10:00:00.000Z" });
    const back = expense({ id: "b", isSettlement: true, paidBy: "me", amount: 100, splits: [{ personId: "sana", amount: 100 }], date: "2026-11-21T10:00:00.000Z" });
    expect(balanceBreakdown([sanaPaid, back], "me", "sana")).toEqual([
      { id: "b", description: "x", amount: 100, isSettlement: true },
      { id: "s", description: "x", amount: -400, isSettlement: false },
    ]);
  });

  it("treats float drift as square", () => {
    const a = expense({ id: "a", amount: 0.2, splits: split(0.1, 0.1), date: "2026-11-20T10:00:00.000Z" });
    const b = expense({ id: "b", amount: 0.4, splits: split(0.2, 0.2), date: "2026-11-21T10:00:00.000Z" });
    const paid = expense({ id: "p", isSettlement: true, paidBy: "sana", amount: 0.3, splits: [{ personId: "me", amount: 0.3 }], date: "2026-11-22T10:00:00.000Z" });
    expect(balanceBreakdown([a, b, paid], "me", "sana")).toBeNull();
  });
});

describe("counterparties", () => {
  it("lists everyone money moved between you and, most recent first", () => {
    const withKabir = expense({ id: "k", paidBy: "kabir", amount: 300, splits: split(100, 100, 100), date: "2026-11-25T10:00:00.000Z" });
    // Kabir paid you and Sana: you owe him, but nothing moved between you and Sana on that one.
    expect(counterparties([withKabir], "me")).toEqual(["kabir"]);
    expect(counterparties([CONCERT, withKabir], "me")).toEqual(["kabir", "sana"]);
  });

  it("counts someone you've only settled with", () => {
    const paid = expense({ isSettlement: true, paidBy: "meera", amount: 50, splits: [{ personId: "me", amount: 50 }] });
    expect(counterparties([paid], "me")).toEqual(["meera"]);
  });

  it("skips expenses you weren't part of", () => {
    const notMine = expense({ paidBy: "kabir", splits: [{ personId: "sana", amount: 50 }] });
    expect(counterparties([notMine], "me")).toEqual([]);
  });
});
