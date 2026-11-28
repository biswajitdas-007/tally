import { describe, expect, it } from "vitest";
import { foldCategories, spendByGroup, spendChange, spendTrend } from "./insights";
import type { Expense, Group } from "./types";

const E = (o: Partial<Expense>): Expense =>
  ({ id: "x", groupId: null, description: "", amount: 0, category: "food", paidBy: "me",
     splits: [], date: "2026-11-01T00:00:00Z", createdBy: "me", createdAt: "", ...o }) as Expense;
const G = (id: string, name: string, icon: string): Group =>
  ({ id, name, icon, color: "var(--cat-rent)", memberIds: ["me"], createdAt: "" }) as Group;

describe("spendByGroup", () => {
  const groups = [G("g1", "Goa", "trip"), G("g2", "Flat", "home")];
  const split = (amount: number, groupId: string | null, mine: number) =>
    E({ amount, groupId, splits: [{ personId: "me", amount: mine }, { personId: "x", amount: amount - mine }] });

  it("sums your share per group and one-on-one, largest first", () => {
    const rows = spendByGroup(
      [split(1000, "g1", 500), split(600, "g1", 300), split(400, "g2", 200), split(300, null, 150)],
      groups,
      "me",
    );
    expect(rows.map((r) => [r.id, r.amount])).toEqual([["g1", 800], ["g2", 200], ["personal", 150]]);
    expect(rows[0]).toMatchObject({ name: "Goa", icon: "trip", personal: false });
    expect(rows[2]).toMatchObject({ name: "Personal / 1-on-1", icon: null, personal: true });
  });

  it("skips settlements and tiny amounts, and copes with a deleted group", () => {
    const rows = spendByGroup(
      [E({ amount: 500, groupId: "g1", isSettlement: true, splits: [{ personId: "me", amount: 500 }] }),
       split(10, "g2", 0.2),
       split(200, "gone", 100)],
      groups,
      "me",
    );
    expect(rows).toEqual([{ id: "gone", personal: false, name: "—", icon: null, amount: 100 }]);
  });
});

describe("spendTrend", () => {
  const share = (date: string, amount: number) => E({ date, amount: amount * 2, splits: [{ personId: "me", amount }] });

  it("gives your share for each of the last months, oldest first", () => {
    const list = [share("2026-11-10T10:00:00", 300), share("2026-09-10T10:00:00", 100), share("2026-04-10T10:00:00", 999)];
    const trend = spendTrend(list, "me", new Date(2026, 10, 1), 3);
    expect(trend.map((m) => [m.key, m.value])).toEqual([
      ["2026-09", 100],
      ["2026-10", 0],
      ["2026-11", 300],
    ]);
    expect(trend[2].long).toMatch(/November 2026/);
    expect(trend[2].short).toMatch(/Nov/);
  });

  it("crosses a year boundary and defaults to six months", () => {
    const trend = spendTrend([], "me", new Date(2026, 1, 1));
    expect(trend.map((m) => m.key)).toEqual(["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
  });
});

describe("spendChange", () => {
  it("rounds the change and says which way it went", () => {
    expect(spendChange(14750, 13170)).toEqual({ pct: 12, trend: "up" });
    expect(spendChange(500, 1000)).toEqual({ pct: 50, trend: "down" });
  });

  it("is flat when it rounds to 0%", () => {
    expect(spendChange(13200, 13170)).toEqual({ pct: 0, trend: "flat" });
    expect(spendChange(500, 500)).toEqual({ pct: 0, trend: "flat" });
  });

  it("has nothing to compare with when last month was empty", () => {
    expect(spendChange(500, 0)).toBeNull();
  });
});

describe("foldCategories", () => {
  const b = (category: Expense["category"], amount: number) => ({ category, amount });

  it("keeps up to the limit, largest first, with labels and colours", () => {
    expect(foldCategories([b("travel", 10), b("food", 30)])).toEqual([
      { key: "food", label: "Food & Drink", color: "var(--cat-food)", amount: 30 },
      { key: "travel", label: "Travel", color: "var(--cat-travel)", amount: 10 },
    ]);
  });

  it("doesn't fold at exactly the limit", () => {
    const list = [b("food", 5), b("travel", 4), b("rent", 3)];
    expect(foldCategories(list, 3).map((s) => s.key)).toEqual(["food", "travel", "rent"]);
  });

  it("puts Other last once folding, even when it's the largest", () => {
    const out = foldCategories([b("other", 90), b("food", 5), b("travel", 4)], 2);
    expect(out.map((s) => [s.key, s.amount])).toEqual([
      ["food", 5],
      ["other", 94],
    ]);
  });

  it("never returns more than the limit, and at least one slice", () => {
    const list = [b("food", 5), b("travel", 4)];
    expect(foldCategories(list, 1).map((s) => [s.key, s.amount])).toEqual([["other", 9]]);
    expect(foldCategories(list, 0)).toHaveLength(1);
  });

  it("folds the smallest into Other past the limit, merging any existing Other", () => {
    const list = [b("food", 50), b("other", 3), b("travel", 40), b("rent", 30), b("fun", 20), b("health", 5), b("bills", 2)];
    const out = foldCategories(list, 5);
    expect(out.map((s) => [s.key, s.amount])).toEqual([
      ["food", 50],
      ["travel", 40],
      ["rent", 30],
      ["fun", 20],
      ["other", 10],
    ]);
  });
});
