import { describe, expect, it } from "vitest";
import { friendDetail, searchFriends, visibleFriends } from "./friends";
import type { Person } from "./types";

const person = (id: string, name: string, o: Partial<Person> = {}): Person => ({ id, name, ...o }) as Person;

const ME = person("me", "Aarav Kapoor");
const RIYA = person("riya", "Riya Sharma", { upiId: "riya.s@okhdfcbank", email: "riya@example.com" });
const KABIR = person("kabir", "Kabir Mehta", { upiId: "kabir@paytm" });
const DEV = person("dev", "Dev", { email: "dev.k@example.com", pending: true });

describe("visibleFriends", () => {
  it("lists everyone but you, A–Z", () => {
    expect(visibleFriends([RIYA, ME, KABIR], "me", [], new Map()).map((p) => p.id)).toEqual(["kabir", "riya"]);
  });

  it("hides someone you removed, unless money is still owed either way", () => {
    expect(visibleFriends([RIYA, KABIR], "me", ["kabir"], new Map()).map((p) => p.id)).toEqual(["riya"]);
    expect(visibleFriends([RIYA, KABIR], "me", ["kabir"], new Map([["kabir", -320]])).map((p) => p.id)).toEqual([
      "kabir",
      "riya",
    ]);
    expect(visibleFriends([KABIR], "me", ["kabir"], new Map([["kabir", 0.004]]))).toEqual([]);
    // A paisa or less counts as settled; anything more keeps them on the list.
    expect(visibleFriends([KABIR], "me", ["kabir"], new Map([["kabir", 0.01]]))).toEqual([]);
    expect(visibleFriends([KABIR], "me", ["kabir"], new Map([["kabir", 0.02]]))).toHaveLength(1);
  });
});

describe("searchFriends", () => {
  const all = [KABIR, RIYA, DEV];

  it("matches the name or the line under it, ignoring case", () => {
    expect(searchFriends(all, "RIYA").map((p) => p.id)).toEqual(["riya"]);
    expect(searchFriends(all, "paytm").map((p) => p.id)).toEqual(["kabir"]);
    expect(searchFriends(all, "dev.k@").map((p) => p.id)).toEqual(["dev"]);
  });

  it("only searches what the row shows", () => {
    // Riya's email is on file but her row shows her UPI ID.
    expect(searchFriends(all, "riya@example")).toEqual([]);
    // Nor does "No UPI ID yet" match anyone.
    expect(searchFriends([person("m", "Meera")], "upi")).toEqual([]);
  });

  it("shows everyone for an empty query, and no one for a miss", () => {
    expect(searchFriends(all, "   ")).toBe(all);
    expect(searchFriends(all, "zzz")).toEqual([]);
  });
});

describe("friendDetail", () => {
  it("prefers a UPI ID you can pay", () => {
    expect(friendDetail(RIYA)).toEqual({ text: "riya.s@okhdfcbank", missing: false });
  });

  it("shows the invite email while they haven't joined", () => {
    expect(friendDetail(DEV)).toEqual({ text: "dev.k@example.com", missing: false });
  });

  it("prefers the UPI ID even while they're pending", () => {
    expect(friendDetail({ ...DEV, upiId: "dev@okaxis" })).toEqual({ text: "dev@okaxis", missing: false });
  });

  it("says when there's nowhere to pay them", () => {
    expect(friendDetail({ pending: true })).toEqual({ text: "No UPI ID yet", missing: true });
    expect(friendDetail({ email: "m@example.com" })).toEqual({ text: "No UPI ID yet", missing: true });
    expect(friendDetail({ upiId: "not a vpa" })).toEqual({ text: "No UPI ID yet", missing: true });
  });
});
