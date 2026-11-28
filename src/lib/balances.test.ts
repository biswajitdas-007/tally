import { describe, expect, it } from "vitest";
import { directRows, myScopeNet, scopedDebts, splitOverview } from "./balances";
import type { Expense } from "./types";

const E = (o: Partial<Expense>): Expense =>
  ({
    id: "x", groupId: null, description: "", amount: 0, category: "food",
    paidBy: "me", splits: [], date: "", createdBy: "me", createdAt: "", ...o,
  }) as Expense;

describe("splitOverview", () => {
  // Group balances are simplified within each group; direct ones are pairwise
  // (see "direct balances" below) — the same model the rest of the app shows.
  const exp = [
    E({ id: "d1", amount: 1000, paidBy: "me", splits: [{ personId: "me", amount: 500 }, { personId: "A", amount: 500 }] }),
    E({ id: "d2", amount: 600, paidBy: "B", splits: [{ personId: "me", amount: 300 }, { personId: "B", amount: 300 }] }),
    E({ id: "g1", groupId: "g1", amount: 900, paidBy: "me",
        splits: [{ personId: "me", amount: 300 }, { personId: "C", amount: 300 }, { personId: "D", amount: 300 }] }),
    E({ id: "g2", groupId: "g2", amount: 400, paidBy: "C",
        splits: [{ personId: "me", amount: 200 }, { personId: "C", amount: 200 }] }),
  ];

  it("separates one-on-one from group", () => {
    const o = splitOverview(exp, "me");
    expect(o.direct.net).toBe(200); // owed 500, owe 300
    expect(o.group.net).toBe(400); // owed 600, owe 200
    expect(o.direct.groups).toBe(0);
    expect(o.group.groups).toBe(2);
  });

  it("adds up to the overall net", () => {
    const o = splitOverview(exp, "me");
    expect(Math.round(o.all.net)).toBe(Math.round(o.direct.net + o.group.net));
  });

  it("reports the owing side when you're behind", () => {
    const owing = [E({ amount: 1000, paidBy: "A", splits: [{ personId: "me", amount: 700 }, { personId: "A", amount: 300 }] })];
    const o = splitOverview(owing, "me");
    expect([o.direct.owedToYou, o.direct.youOwe]).toEqual([0, 700]);
    expect(o.group.people).toBe(0);
  });

  it("goes square once settled", () => {
    const owing = E({ id: "o1", amount: 1000, paidBy: "A", splits: [{ personId: "me", amount: 700 }, { personId: "A", amount: 300 }] });
    const settle = E({ id: "s1", amount: 700, paidBy: "me", splits: [{ personId: "A", amount: 700 }], isSettlement: true });
    expect(splitOverview([owing, settle], "me").direct.net).toBe(0);
  });
});

describe("legacy account link", () => {
  it("never affects split balances", () => {
    // Older expenses still carry `accountId` in the database; the ledger must
    // compute exactly the same with or without it.
    const plain = [
      E({ id: "a", amount: 900, paidBy: "me", splits: [{ personId: "me", amount: 300 }, { personId: "A", amount: 600 }] }),
      E({ id: "s", amount: 200, paidBy: "A", splits: [{ personId: "me", amount: 200 }], isSettlement: true }),
    ];
    const linked = plain.map((e) => ({ ...e, accountId: "acc-hdfc" }) as Expense);
    expect(splitOverview(linked, "me")).toEqual(splitOverview(plain, "me"));
    expect(scopedDebts(linked, "me")).toEqual(scopedDebts(plain, "me"));
  });
});

describe("direct balances", () => {
  // You paid Sana's concert ticket; Kabir paid your lunch and lent you ₹1,500.
  const concert = E({ id: "c", amount: 2400, paidBy: "me", splits: [{ personId: "me", amount: 1200 }, { personId: "sana", amount: 1200 }] });
  const lunch = E({ id: "l", amount: 640, paidBy: "kabir", splits: [{ personId: "me", amount: 320 }, { personId: "kabir", amount: 320 }] });
  const loan = E({ id: "s", amount: 1500, paidBy: "kabir", splits: [{ personId: "me", amount: 1500 }], isSettlement: true });

  it("are worked out pair by pair, never routed through someone else", () => {
    expect(directRows([concert, lunch, loan], "me")).toEqual([
      { personId: "sana", amount: 1200 },
      { personId: "kabir", amount: -1820 },
    ]);
    expect(scopedDebts([concert, lunch, loan], "me").map((d) => [d.personId, d.total])).toEqual([
      ["sana", 1200],
      ["kabir", -1820],
    ]);
  });

  it("agree with what the other person sees", () => {
    // Sana can't see the lunch with Kabir, and still gets the same answer.
    const mine = scopedDebts([concert, lunch, loan], "me").find((d) => d.personId === "sana")?.total;
    const hers = scopedDebts([concert], "sana").find((d) => d.personId === "me")?.total;
    expect(mine).toBe(-(hers ?? 0));
  });

  it("only count what's between you and each person", () => {
    // Kabir paid for you and Sana: you owe Kabir your share; nothing moves between you and Sana.
    const three = E({ id: "t", amount: 900, paidBy: "kabir", splits: [{ personId: "me", amount: 300 }, { personId: "sana", amount: 300 }, { personId: "kabir", amount: 300 }] });
    expect(directRows([three], "me")).toEqual([{ personId: "kabir", amount: -300 }]);
    // Someone else's expense you're not in moves nothing.
    expect(directRows([E({ paidBy: "kabir", amount: 50, splits: [{ personId: "sana", amount: 50 }] })], "me")).toEqual([]);
  });

  it("clear when you pay someone back", () => {
    const back = E({ id: "b", amount: 320, paidBy: "me", splits: [{ personId: "kabir", amount: 320 }], isSettlement: true });
    expect(directRows([lunch, back], "me")).toEqual([]);
  });

  it("add up several splits for the same person", () => {
    const twice = E({ amount: 300, paidBy: "me", splits: [{ personId: "sana", amount: 100 }, { personId: "sana", amount: 200 }] });
    expect(directRows([twice], "me")).toEqual([{ personId: "sana", amount: 300 }]);
  });

  it("round to the paisa, so a settlement never records float drift", () => {
    const a = E({ id: "a", amount: 20.2, paidBy: "me", splits: [{ personId: "me", amount: 10.1 }, { personId: "sana", amount: 10.1 }] });
    const b = E({ id: "b", amount: 40.4, paidBy: "me", splits: [{ personId: "me", amount: 20.2 }, { personId: "sana", amount: 20.2 }] });
    expect(10.1 + 20.2).not.toBe(30.3);
    expect(directRows([a, b], "me")).toEqual([{ personId: "sana", amount: 30.3 }]);
    // and anything under a paisa is dust
    expect(directRows([E({ amount: 0.01, paidBy: "me", splits: [{ personId: "sana", amount: 0.004 }] })], "me")).toEqual([]);
  });

  it("add up to your direct net", () => {
    const all = [concert, lunch, loan, E({ id: "t", amount: 900, paidBy: "me", splits: [{ personId: "me", amount: 300 }, { personId: "sana", amount: 300 }, { personId: "kabir", amount: 300 }] })];
    const sum = directRows(all, "me").reduce((s, r) => s + r.amount, 0);
    expect(sum).toBeCloseTo(myScopeNet(all, "me", null), 2);
  });

  it("keep simplifying inside a group", () => {
    // In a group everyone sees everything, so Sana pays Kabir and you only owe him the rest.
    const inGroup = [concert, lunch, loan].map((e) => ({ ...e, groupId: "g" }));
    expect(scopedDebts(inGroup, "me").map((d) => [d.personId, d.total])).toEqual([["kabir", -620]]);
  });
});
