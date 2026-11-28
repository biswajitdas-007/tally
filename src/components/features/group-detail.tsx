"use client";

import { ArrowLeftRight, Info, MoreHorizontal, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarStack } from "@/components/ui/avatar";
import { GroupIcon } from "@/components/ui/group-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AccentName } from "@/components/app/accent-name";
import {
  LedgerAddButton,
  LedgerBalanceCard,
  LedgerBand,
  LedgerEmpty,
  ON_BAND_FOCUS,
} from "@/components/features/ledger-detail";
import { PersonBalanceRow } from "@/components/features/person-balance-row";
import { groupFill } from "@/lib/group-colour";
import type { Transfer } from "@/lib/balances";
import { formatINR, cn } from "@/lib/utils";
import type { Group, ID, Person } from "@/lib/types";

/** A translucent wash of the header's text colour, for controls sitting on the band. */
const ON_BAND_WASH =
  "bg-[color-mix(in_srgb,var(--on-tile)_16%,transparent)] hover:bg-[color-mix(in_srgb,var(--on-tile)_24%,transparent)]";

/** The group's options menu, on the band. */
function GroupMenu({ onInfo, onDelete }: Readonly<{ onInfo: () => void; onDelete: () => void }>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Group options"
            className={cn("size-11 rounded-[14px] text-on-tile hover:text-on-tile", ON_BAND_WASH, ON_BAND_FOCUS)}
          >
            <MoreHorizontal className="size-5" strokeWidth={1.8} aria-hidden />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onInfo}>
          <Info className="h-4 w-4" /> Group info
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2 className="h-4 w-4" /> Delete group
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The coloured band at the top: back link, options, icon, name and members. */
export function GroupHeader({
  group,
  members,
  onInfo,
  onDelete,
}: Readonly<{ group: Group; members: Person[]; onInfo: () => void; onDelete: () => void }>) {
  return (
    <LedgerBand fill={groupFill(group.color)} actions={<GroupMenu onInfo={onInfo} onDelete={onDelete} />}>
      <div className="mt-3 flex items-center gap-3.5">
        <span
          aria-hidden
          className="flex size-[60px] shrink-0 items-center justify-center rounded-[20px] bg-surface"
          style={{ color: groupFill(group.color) }}
        >
          <GroupIcon icon={group.icon} className="size-7" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-[1.875rem] leading-[1.1] font-semibold tracking-[-0.035em]">
            <AccentName name={group.name} />
          </h1>
          <div className="mt-1.5 flex items-center gap-2">
            <AvatarStack people={members} size="xs" max={5} ringClassName="ring-[var(--band)]" />
            <span className="text-[0.8125rem] font-semibold">
              {members.length} {members.length === 1 ? "member" : "members"}
            </span>
          </div>
        </div>
      </div>
    </LedgerBand>
  );
}

/** Your position in this group, floating over the band, with Invite and Add. */
export function GroupBalanceCard({
  net,
  onInvite,
  onAdd,
}: Readonly<{ net: number; onInvite: () => void; onAdd: () => void }>) {
  return (
    <LedgerBalanceCard label="Your balance here" net={net}>
      <Button
        variant="secondary"
        onClick={onInvite}
        className="shrink-0 rounded-full border-0 bg-surface-inset px-3.5 font-bold shadow-none"
      >
        <UserPlus className="size-4" strokeWidth={1.8} aria-hidden /> Invite
      </Button>
      <LedgerAddButton onClick={onAdd} />
    </LedgerBalanceCard>
  );
}

function TransferRow({
  transfer,
  myId,
  nameOf,
  onSettle,
}: Readonly<{ transfer: Transfer; myId: ID; nameOf: (id: ID) => string; onSettle: (t: Transfer) => void }>) {
  const iPay = transfer.from === myId;
  const involvesMe = iPay || transfer.to === myId;
  // "You pay Riya" / "Riya pays you": "You" only ever leads the sentence.
  const verb = iPay ? "pay" : "pays";
  const payee = transfer.to === myId ? "you" : nameOf(transfer.to);
  return (
    <li className="flex items-center gap-2.5 rounded-[18px] bg-surface-2 px-3.5 py-3">
      <span className="min-w-0 flex-1 text-sm text-text">
        <b className="font-bold">{nameOf(transfer.from)}</b> {verb} <b className="font-bold">{payee}</b>
      </span>
      <span className="text-[0.9375rem] font-semibold text-text tnum">{formatINR(transfer.amount)}</span>
      {involvesMe && (
        <Button
          size="sm"
          variant={iPay ? "primary" : "brass"}
          className="rounded-full font-bold"
          onClick={() => onSettle(transfer)}
        >
          {iPay ? "Pay" : "Remind"}
        </Button>
      )}
    </li>
  );
}

/** Who you're square with in this group, and the fewest payments that clear it. */
export function GroupBalances({
  groupId,
  myId,
  balances,
  transfers,
  nameOf,
  onSettle,
}: Readonly<{
  groupId: ID;
  myId: ID;
  balances: { personId: ID; amount: number }[];
  transfers: Transfer[];
  nameOf: (id: ID) => string;
  onSettle: (t: Transfer) => void;
}>) {
  return (
    <div className="flex flex-col gap-[18px]">
      {balances.length > 0 && (
        <section aria-labelledby="group-your-balances" className="flex flex-col gap-2.5">
          <h2 id="group-your-balances" className="text-lg font-semibold text-text">
            Your balances
          </h2>
          {balances.map((b) => (
            <PersonBalanceRow
              key={b.personId}
              personId={b.personId}
              amount={b.amount}
              groupId={groupId}
              className="rounded-[20px] border-[1.5px] border-border"
            />
          ))}
        </section>
      )}

      <section aria-labelledby="group-settle-plan" className="flex flex-col gap-2.5">
        <div>
          <h2 id="group-settle-plan" className="text-lg font-semibold text-text">
            Simplified settle-up
          </h2>
          {transfers.length > 0 && (
            <p className="text-[0.8125rem] text-text-2">
              {transfers.length === 1 ? "1 payment clears" : `${transfers.length} payments clear`} the whole group.
            </p>
          )}
        </div>
        {transfers.length > 0 ? (
          <ul className="flex flex-col gap-2.5">
            {transfers.map((t) => (
              <TransferRow key={`${t.from}-${t.to}`} transfer={t} myId={myId} nameOf={nameOf} onSettle={onSettle} />
            ))}
          </ul>
        ) : (
          <LedgerEmpty icon={ArrowLeftRight} title="All settled up" description="No one owes anything in this group." />
        )}
      </section>
    </div>
  );
}
