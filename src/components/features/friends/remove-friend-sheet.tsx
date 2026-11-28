"use client";

import { useState } from "react";
import { UserMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetFooter } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/store/useStore";
import type { Person } from "@/lib/types";

/** Confirms removing a friend you're square with. */
export function RemoveFriendSheet({
  friend,
  open,
  onClose,
}: Readonly<{ friend: Person | null; open: boolean; onClose: () => void }>) {
  const deleteFriend = useStore((s) => s.deleteFriend);
  const { toast } = useToast();
  const [removing, setRemoving] = useState(false);

  async function remove() {
    if (!friend || removing) return;
    setRemoving(true);
    const res = await deleteFriend(friend.id);
    setRemoving(false);
    if (!res.ok && !res.unsettled) {
      toast({ message: "Couldn't remove — please try again", tone: "error" });
      return;
    }
    // Unsettled means a balance turned up since the list was drawn; close and let them settle first.
    toast(res.ok ? { message: `Removed ${friend.name}` } : { message: `Settle up with ${friend.name} first`, tone: "info" });
    onClose();
  }

  return (
    <Sheet
      open={open}
      // Ignore dismissal while removing, but keep the handle and close button in place
      // (dismissable={false} would hide them and make the sheet jump).
      onClose={() => {
        if (!removing) onClose();
      }}
      title="Remove friend?"
      description={friend ? `${friend.name} will come off your friends list.` : undefined}
    >
      <p className="text-sm leading-relaxed text-text-2">
        You&apos;re all settled up, so this is safe. They stay in any groups you share, and they&apos;ll come back here
        if you split with them again.
      </p>
      <SheetFooter className="mt-5 flex gap-2">
        <Button variant="secondary" size="lg" className="flex-1" onClick={onClose} disabled={removing}>
          Cancel
        </Button>
        <Button variant="destructive" size="lg" className="flex-1" loading={removing} onClick={() => void remove()}>
          <UserMinus className="size-4" aria-hidden /> Remove
        </Button>
      </SheetFooter>
    </Sheet>
  );
}
