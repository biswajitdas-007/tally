"use client";

import { useMemo, useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchField } from "@/components/ui/search-field";
import { useToast } from "@/components/ui/toast";
import { FriendList } from "@/components/features/friends/friend-list";
import { PendingInvites } from "@/components/features/friends/pending-invites";
import { RemoveFriendSheet } from "@/components/features/friends/remove-friend-sheet";
import { useStore, useMyId } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { scopedDebts } from "@/lib/balances";
import { searchFriends, visibleFriends } from "@/lib/friends";
import { SETTLED_EPSILON } from "@/lib/settle";
import type { Person } from "@/lib/types";

function NoFriends({ onInvite }: Readonly<{ onInvite: () => void }>) {
  return (
    <Card>
      <EmptyState
        icon={Users}
        title="No friends yet"
        description="Invite a friend and they'll show up here once they join."
        action={
          <Button onClick={onInvite}>
            <UserPlus className="h-4 w-4" /> Invite a friend
          </Button>
        }
      />
    </Card>
  );
}

export default function FriendsPage() {
  const people = useStore((s) => s.people);
  const expenses = useStore((s) => s.expenses);
  const removedFriends = useStore((s) => s.removedFriends);
  const pendingInvites = useStore((s) => s.pendingInvites);
  const myId = useMyId() ?? "";
  const openInvite = useUI((s) => s.openInvite);
  const openSettle = useUI((s) => s.openSettle);
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  // Kept after close so the sheet's text survives its exit animation.
  const [toRemove, setToRemove] = useState<Person | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);

  const balances = useMemo(
    () => new Map(scopedDebts(expenses, myId).map((d) => [d.personId, d.total])),
    [expenses, myId],
  );
  const friends = useMemo(
    () => visibleFriends(people, myId, removedFriends, balances),
    [people, myId, removedFriends, balances],
  );
  const shown = useMemo(() => searchFriends(friends, query), [friends, query]);
  const invites = useMemo(
    () => pendingInvites.filter((i) => !i.groupId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [pendingInvites],
  );
  const invite = () => openInvite(null);

  function askRemove(friend: Person) {
    if (Math.abs(balances.get(friend.id) ?? 0) > SETTLED_EPSILON) {
      toast({ message: `Settle up with ${friend.name} first`, tone: "info" });
      return;
    }
    setToRemove(friend);
    setRemoveOpen(true);
  }

  return (
    <div className="flex flex-col gap-[18px] md:mx-auto md:w-full md:max-w-[720px]">
      <PageHeader
        title="Friends"
        className="mb-0"
        subtitle={`${friends.length} ${friends.length === 1 ? "person" : "people"}`}
        action={
          <Button onClick={invite} className="rounded-full px-[18px] font-bold">
            <UserPlus className="size-4" strokeWidth={2} aria-hidden /> Invite
          </Button>
        }
      />

      {friends.length === 0 ? (
        <NoFriends onInvite={invite} />
      ) : (
        <>
          <SearchField value={query} onChange={setQuery} label="Search friends" />
          <FriendList
            friends={shown}
            query={query}
            balanceOf={(id) => balances.get(id) ?? 0}
            onSettle={(f, amount) => openSettle({ personId: f.id, amount })}
            onRemove={askRemove}
          />
        </>
      )}

      {invites.length > 0 && <PendingInvites invites={invites} />}

      <RemoveFriendSheet friend={toRemove} open={removeOpen} onClose={() => setRemoveOpen(false)} />
    </div>
  );
}
