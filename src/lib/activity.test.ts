import { describe, expect, it } from "vitest";
import { activityText, filterActivity, groupByDay, groupByMonth, ledgerLabel, recentActivity, settlementSide } from "./activity";
import type { Expense } from "./types";

const E = (o: Partial<Expense>): Expense =>
  ({ id: "x", groupId: null, description: "", amount: 0, category: "food",
     paidBy: "me", splits: [], date: "", createdBy: "me", createdAt: "", ...o }) as Expense;

const exp = [
  E({ id: "e1", date: "2026-07-05T00:00:00Z" }),
  E({ id: "s1", date: "2026-07-06T00:00:00Z", isSettlement: true }),
  E({ id: "e2", date: "2026-07-01T00:00:00Z" }),
];

describe("recentActivity", () => {
  it("lists splits and settlements newest first", () => {
    expect(recentActivity(exp, 10).map((e) => e.id)).toEqual(["s1", "e1", "e2"]);
  });

  it("respects the limit, leaves the input untouched and copes with nothing", () => {
    expect(recentActivity(exp, 2).map((e) => e.id)).toEqual(["s1", "e1"]);
    expect(exp.map((e) => e.id)).toEqual(["e1", "s1", "e2"]);
    expect(recentActivity([], 5)).toHaveLength(0);
  });
});

describe("groupByDay", () => {
  // Local-time dates so the buckets don't depend on the machine's timezone.
  const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();
  const now = new Date(2026, 10, 28, 18);

  it("buckets by local day, newest first, with friendly labels", () => {
    const days = groupByDay(
      [
        E({ id: "old", date: at(2025, 12, 31) }),
        E({ id: "today-am", date: at(2026, 11, 28, 9) }),
        E({ id: "yday", date: at(2026, 11, 27) }),
        E({ id: "today-pm", date: at(2026, 11, 28, 17) }),
        E({ id: "earlier", date: at(2026, 11, 20) }),
      ],
      now,
    );
    expect(days.map((d) => d.label)).toEqual(["Today", "Yesterday", "20 Nov", "31 Dec 2025"]);
    expect(days[0].items.map((e) => e.id)).toEqual(["today-pm", "today-am"]);
    expect(days[0].key).toBe("2026-11-28");
  });

  it("copes with nothing", () => {
    expect(groupByDay([], now)).toEqual([]);
  });
});

describe("ledgerLabel", () => {
  it("names the group, or Direct for non-group money", () => {
    expect(ledgerLabel(E({ groupId: "g" }), "Goa trip")).toBe("Goa trip");
    expect(ledgerLabel(E({ groupId: null }))).toBe("Direct");
  });

  it("is null for a group that isn't known here", () => {
    expect(ledgerLabel(E({ groupId: "gone" }))).toBeNull();
  });
});

describe("settlementSide", () => {
  const s = (paidBy: string, to: string) => E({ isSettlement: true, paidBy, splits: [{ personId: to, amount: 5 }] });

  it("is your side of it", () => {
    expect(settlementSide(s("me", "kabir"), "me")).toBe("paid");
    expect(settlementSide(s("kabir", "me"), "me")).toBe("received");
    expect(settlementSide(s("meera", "kabir"), "me")).toBe("settled");
    expect(settlementSide(s("meera", "kabir"), null)).toBe("settled");
  });
});

describe("activityText", () => {
  const nameOf = (id: string) => ({ me: "You", kabir: "Kabir", riya: "Riya" })[id] ?? "Someone";

  it("is what a settlement row says", () => {
    const s = E({ isSettlement: true, paidBy: "kabir", splits: [{ personId: "me", amount: 5 }] });
    expect(activityText(s, nameOf, "me")).toBe("kabir paid you settlement received direct");
    expect(activityText({ ...s, groupId: "g" }, nameOf, "me", "Goa trip")).toBe("kabir paid you settlement received goa trip");
  });

  it("is an expense's description, payer and ledger", () => {
    expect(activityText(E({ description: "Beach Dinner", paidBy: "riya", groupId: "g" }), nameOf, "me", "Goa trip")).toBe(
      "beach dinner riya paid goa trip",
    );
    expect(activityText(E({ description: "Cab" }), nameOf, "me")).toBe("cab you paid direct");
  });

  it("doesn't claim Direct for a group that isn't known here", () => {
    expect(activityText(E({ description: "Cab", groupId: "gone" }), nameOf, "me")).toBe("cab you paid");
  });

  it("copes with a settlement missing its payee", () => {
    expect(activityText(E({ isSettlement: true, paidBy: "kabir" }), nameOf, "me")).toBe("kabir paid someone settlement settled direct");
  });
});

describe("filterActivity", () => {
  const text = (e: Expense) => (e.isSettlement ? "kabir paid you settlement" : `${e.id} dinner`);

  it("keeps everything, newest first, for All with no query", () => {
    expect(filterActivity(exp, "all", "", text).map((e) => e.id)).toEqual(["s1", "e1", "e2"]);
  });

  it("narrows to one kind", () => {
    expect(filterActivity(exp, "expenses", "", text).map((e) => e.id)).toEqual(["e1", "e2"]);
    expect(filterActivity(exp, "settlements", "", text).map((e) => e.id)).toEqual(["s1"]);
  });

  it("matches the row text, ignoring case and spacing", () => {
    expect(filterActivity(exp, "all", "  KABIR ", text).map((e) => e.id)).toEqual(["s1"]);
    expect(filterActivity(exp, "settlements", "dinner", text)).toEqual([]);
  });
});

describe("groupByMonth", () => {
  it("buckets by local month, keeping the order given", () => {
    const list = [
      E({ id: "n2", date: "2026-11-20T10:00:00" }),
      E({ id: "n1", date: "2026-11-02T10:00:00" }),
      E({ id: "o1", date: "2026-10-15T10:00:00" }),
    ];
    const groups = groupByMonth(list);
    expect(groups.map((g) => g.key)).toEqual(["2026-11", "2026-10"]);
    expect(groups[0].items.map((e) => e.id)).toEqual(["n2", "n1"]);
    expect(groups[0].label).toMatch(/November 2026/);
  });

  it("is empty for nothing", () => {
    expect(groupByMonth([])).toEqual([]);
  });
});
