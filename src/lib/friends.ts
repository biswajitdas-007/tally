import { SETTLED_EPSILON } from "@/lib/settle";
import { isValidVpa } from "@/lib/upi";
import type { ID, Person } from "@/lib/types";

/**
 * Who belongs on your friends list, A–Z. Someone you removed stays hidden,
 * unless there's still money between you: you never lose sight of a balance.
 */
export function visibleFriends(
  people: Person[],
  myId: ID,
  removed: readonly ID[],
  balances: ReadonlyMap<ID, number>,
): Person[] {
  const hidden = new Set(removed);
  return people
    .filter((p) => p.id !== myId)
    .filter((p) => !hidden.has(p.id) || Math.abs(balances.get(p.id) ?? 0) > SETTLED_EPSILON)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Friends whose name, or the detail line shown under it, contains the query
 * (ignoring case). Only what the row shows is searched, so a match is always
 * visible and a hidden email can't be probed for.
 */
export function searchFriends(friends: Person[], query: string): Person[] {
  const q = query.trim().toLowerCase();
  if (!q) return friends;
  return friends.filter((f) => {
    const detail = friendDetail(f);
    return f.name.toLowerCase().includes(q) || (!detail.missing && detail.text.toLowerCase().includes(q));
  });
}

/**
 * The line under a friend's name: where to pay them if they've added a UPI ID,
 * the email an invite went to while they haven't joined, or a nudge that
 * there's nowhere to pay them yet.
 */
export function friendDetail(friend: Pick<Person, "upiId" | "email" | "pending">): { text: string; missing: boolean } {
  if (friend.upiId && isValidVpa(friend.upiId)) return { text: friend.upiId, missing: false };
  if (friend.pending && friend.email) return { text: friend.email, missing: false };
  return { text: "No UPI ID yet", missing: true };
}
