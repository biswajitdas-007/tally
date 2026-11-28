"use client";

import { useMemo } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { LedgerEmpty } from "@/components/features/ledger-detail";
import { NetFigure } from "@/components/features/net-figure";
import { PersonBalanceRow } from "@/components/features/person-balance-row";
import { useStore } from "@/store/useStore";
import { directRows } from "@/lib/balances";
import { balanceBreakdown, counterparties, type BalanceItem } from "@/lib/direct";
import { firstName } from "@/lib/settle";
import { formatINR } from "@/lib/utils";
import type { Expense, ID, Person } from "@/lib/types";

/** The most lines a balance card lists before rolling the rest into one "Earlier" line. */
const MAX_LINES = 3;

const CARD = "overflow-hidden rounded-[20px] border-[1.5px] border-border";

function itemLabel(item: BalanceItem, name: string): string {
  if (!item.isSettlement) return item.description;
  return item.amount > 0 ? `You paid ${name}` : `${name} paid you`;
}

/** One line: what it was, and what it added to (or took off) the balance. */
function Line({ label, value }: Readonly<{ label: string; value: number }>) {
  return (
    <li className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
      <span className="min-w-0 truncate text-text-2">{label}</span>
      <span className="shrink-0 font-bold text-text tnum">
        {value < 0 && (
          <>
            <span aria-hidden>−</span>
            <span className="sr-only">minus </span>
          </>
        )}
        {formatINR(Math.abs(value))}
      </span>
    </li>
  );
}

/**
 * The lines behind a balance, signed against the way the balance runs, so they
 * add up to the figure above. Past MAX_LINES the older ones become one line.
 */
function Breakdown({ items, balance, name }: Readonly<{ items: BalanceItem[]; balance: number; name: string }>) {
  const direction = Math.sign(balance);
  const shown = items.slice(0, MAX_LINES);
  const earlier = items.slice(MAX_LINES);
  const earlierTotal = earlier.reduce((sum, i) => sum + i.amount * direction, 0);
  return (
    // pl lines the text up under the name: row padding + avatar + gap.
    <ul aria-label={`What makes up your balance with ${name}`} className="flex flex-col gap-1.5 bg-surface-2 py-2.5 pr-3.5 pl-[66px]">
      {shown.map((item) => (
        <Line key={item.id} label={itemLabel(item, name)} value={item.amount * direction} />
      ))}
      {earlier.length > 0 && <Line label={`Earlier (${earlier.length})`} value={earlierTotal} />}
    </ul>
  );
}

/** Someone you owe or who owes you, with what it's for underneath. */
function BalanceCard({
  person,
  amount,
  expenses,
  myId,
}: Readonly<{ person: Person; amount: number; expenses: Expense[]; myId: ID }>) {
  const items = useMemo(() => balanceBreakdown(expenses, myId, person.id), [expenses, myId, person.id]);
  return (
    <li className={CARD}>
      <PersonBalanceRow personId={person.id} amount={amount} groupId={null} />
      {items && <Breakdown items={items} balance={amount} name={firstName(person.name)} />}
    </li>
  );
}

/** Someone you've split with directly and are square with. */
function SquareRow({ person }: Readonly<{ person: Person }>) {
  return (
    <li className={`${CARD} flex items-center gap-3 px-3.5 py-3`}>
      <Avatar person={person} size="md" />
      <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-bold text-text">{person.name}</p>
      <NetFigure net={0} settled />
    </li>
  );
}

/** Who you're square with on the direct ledger, and who still owes what. */
export function DirectBalances({ expenses, myId }: Readonly<{ expenses: Expense[]; myId: ID }>) {
  const people = useStore((s) => s.people);
  const { owing, square } = useMemo(() => {
    const byId = new Map(people.map((p) => [p.id, p]));
    const rows = directRows(expenses, myId).flatMap((r) => {
      const person = byId.get(r.personId);
      return person ? [{ person, amount: r.amount }] : [];
    });
    const withBalance = new Set(rows.map((r) => r.person.id));
    const settled = counterparties(expenses, myId)
      .filter((id) => !withBalance.has(id))
      .flatMap((id) => byId.get(id) ?? []);
    return { owing: rows, square: settled };
  }, [expenses, myId, people]);

  if (owing.length === 0 && square.length === 0) {
    return <LedgerEmpty icon={ArrowLeftRight} title="All settled" description="No outstanding direct balances." />;
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {owing.map((r) => (
        <BalanceCard key={r.person.id} person={r.person} amount={r.amount} expenses={expenses} myId={myId} />
      ))}
      {square.map((p) => (
        <SquareRow key={p.id} person={p} />
      ))}
    </ul>
  );
}
