"use client";

import { ArrowLeftRight, MoreHorizontal, UserMinus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NetFigure } from "@/components/features/net-figure";
import { friendDetail } from "@/lib/friends";
import { SETTLED_EPSILON } from "@/lib/settle";
import { cn, initials } from "@/lib/utils";
import type { Person } from "@/lib/types";

const ROW = "flex min-w-0 flex-1 items-center gap-3 py-3 pr-2 pl-1 text-left";

/** Someone who's been invited but hasn't joined: a dashed outline instead of a filled avatar. */
function PendingAvatar({ name }: Readonly<{ name: string }>) {
  return (
    <span
      aria-hidden
      className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-text-3 text-sm font-bold text-text-2"
    >
      {initials(name)}
    </span>
  );
}

/** Who they are and where to pay them. */
function FriendIdentity({ friend }: Readonly<{ friend: Person }>) {
  const detail = friendDetail(friend);
  return (
    <>
      {friend.pending ? <PendingAvatar name={friend.name} /> : <Avatar person={friend} size="lg" />}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-base font-bold text-text">{friend.name}</span>
          {friend.pending && <Badge tone="warning">pending</Badge>}
        </span>
        <span className={cn("block truncate text-[0.8125rem]", detail.missing ? "text-warning" : "text-text-2")}>
          {detail.text}
        </span>
      </span>
    </>
  );
}

/**
 * One friend: who they are, where to pay them, and what's between you. Tapping
 * opens Settle up when there's a balance; the menu holds the rest.
 */
export function FriendRow({
  friend,
  amount,
  onSettle,
  onRemove,
}: Readonly<{ friend: Person; amount: number; onSettle: () => void; onRemove: () => void }>) {
  const settled = Math.abs(amount) <= SETTLED_EPSILON;
  const figure = <NetFigure net={amount} settled={settled} perspective="person" />;

  return (
    <li className="flex items-center gap-1 border-b-[1.5px] border-border last:border-b-0">
      {settled ? (
        <div className={ROW}>
          <FriendIdentity friend={friend} />
          {figure}
        </div>
      ) : (
        <Button variant="ghost" onClick={onSettle} className={cn(ROW, "h-auto justify-start rounded-[16px] font-normal")}>
          <span className="sr-only">Settle up with </span>
          <FriendIdentity friend={friend} />
          {figure}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon" aria-label={`Options for ${friend.name}`} className="rounded-full text-text-2">
              <MoreHorizontal className="size-5" strokeWidth={1.8} aria-hidden />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-auto min-w-44">
          {!settled && (
            <DropdownMenuItem onClick={onSettle}>
              <ArrowLeftRight className="h-4 w-4" /> Settle up
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onClick={onRemove}>
            <UserMinus className="h-4 w-4" /> Remove friend
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
