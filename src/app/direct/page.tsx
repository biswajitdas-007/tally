"use client";

import { useMemo } from "react";
import { AccentName } from "@/components/app/accent-name";
import { DirectBalances } from "@/components/features/direct/direct-balances";
import {
  LedgerAddButton,
  LedgerBalanceCard,
  LedgerBand,
  LedgerExpenses,
  LedgerTabs,
} from "@/components/features/ledger-detail";
import { useStore, useMyId } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { myScopeNet } from "@/lib/balances";

/** The direct ledger: everything you've split with friends outside a group. */
export default function DirectPage() {
  const expenses = useStore((s) => s.expenses);
  const openAdd = useUI((s) => s.openAdd);
  const myId = useMyId() ?? "";

  const directExpenses = useMemo(
    () => expenses.filter((e) => (e.groupId ?? null) === null).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
    [expenses],
  );
  const net = useMemo(() => myScopeNet(directExpenses, myId, null), [directExpenses, myId]);
  const add = () => openAdd(null);

  return (
    <div className="flex flex-col gap-[18px] md:mx-auto md:w-full md:max-w-[720px]">
      <LedgerBand fill="var(--brand)">
        <h1 className="mt-2 text-[1.875rem] leading-[1.1] font-semibold tracking-[-0.035em]">
          <AccentName name="Direct splits" />
        </h1>
        {/* pr keeps the text off the band's decorative circle, where it would drop below 4.5:1. */}
        <p className="mt-1 pr-28 text-sm font-medium">One-off expenses with friends, outside any group</p>
      </LedgerBand>

      <LedgerBalanceCard label="Your direct balance" net={net}>
        <LedgerAddButton onClick={add} />
      </LedgerBalanceCard>

      <LedgerTabs
        label="Direct splits view"
        count={directExpenses.length}
        expenses={
          <LedgerExpenses
            expenses={directExpenses}
            onAdd={add}
            emptyDescription="Add a one-off expense with a friend that isn't part of a group."
          />
        }
        balances={<DirectBalances expenses={directExpenses} myId={myId} />}
      />
    </div>
  );
}
