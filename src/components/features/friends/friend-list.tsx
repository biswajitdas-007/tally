"use client";

import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { FriendRow } from "@/components/features/friends/friend-row";
import type { ID, Person } from "@/lib/types";

/** What a search turned up, for screen readers (sighted users see the list change). */
function resultText(count: number): string {
  if (count === 0) return "No one matches";
  return count === 1 ? "1 friend" : `${count} friends`;
}

/** The (possibly filtered) friends list, or a "no one matches" state for a search that missed. */
export function FriendList({
  friends,
  query,
  balanceOf,
  onSettle,
  onRemove,
}: Readonly<{
  friends: Person[];
  query: string;
  balanceOf: (id: ID) => number;
  onSettle: (friend: Person, amount: number) => void;
  onRemove: (friend: Person) => void;
}>) {
  const searching = query.trim().length > 0;
  return (
    <>
      <p role="status" className="sr-only">
        {searching ? resultText(friends.length) : ""}
      </p>
      {friends.length === 0 ? (
        <EmptyState icon={SearchX} title="No one matches" description={`No friends match “${query.trim()}”.`} />
      ) : (
        // role="list": Safari drops list semantics once list-style is none.
        <ul role="list" aria-label="Friends">
          {friends.map((f) => {
            const amount = balanceOf(f.id);
            return (
              <FriendRow
                key={f.id}
                friend={f}
                amount={amount}
                onSettle={() => onSettle(f, amount)}
                onRemove={() => onRemove(f)}
              />
            );
          })}
        </ul>
      )}
    </>
  );
}
