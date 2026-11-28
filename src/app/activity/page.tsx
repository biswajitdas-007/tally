"use client";

import { useMemo, useState } from "react";
import { Clock, Receipt } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchField } from "@/components/ui/search-field";
import { Segmented } from "@/components/ui/segmented";
import { ExpenseRow } from "@/components/features/expense-row";
import { useStore, useMyId } from "@/store/useStore";
import { activityText, filterActivity, groupByMonth, type ActivityFilter } from "@/lib/activity";
import type { Expense } from "@/lib/types";

const FILTERS: { value: ActivityFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "expenses", label: "Expenses" },
  { value: "settlements", label: "Settlements" },
];

const entries = (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`;

/** First names as the rows show them ("You" for you), for searching. */
function useActivityText(): (e: Expense) => string {
  const people = useStore((s) => s.people);
  const groups = useStore((s) => s.groups);
  const myId = useMyId();
  return useMemo(() => {
    const names = new Map(people.map((p) => [p.id, p.name.split(" ")[0]]));
    const groupNames = new Map(groups.map((g) => [g.id, g.name]));
    const nameOf = (id: string) => (id === myId ? "You" : (names.get(id) ?? "Someone"));
    return (e: Expense) => activityText(e, nameOf, myId, e.groupId ? groupNames.get(e.groupId) : undefined);
  }, [people, groups, myId]);
}

function NothingYet({ searching }: Readonly<{ searching: boolean }>) {
  return (
    <Card>
      <EmptyState
        icon={Receipt}
        title={searching ? "No matches" : "Nothing here yet"}
        description={searching ? "Try a different search or filter." : "Your expenses and settlements will appear here."}
      />
    </Card>
  );
}

export default function ActivityPage() {
  const expenses = useStore((s) => s.expenses);
  const textOf = useActivityText();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ActivityFilter>("all");
  // Once you've searched or filtered, every change of count is announced, including back to everything.
  const [touched, setTouched] = useState(false);
  const search = (q: string) => {
    setQuery(q);
    setTouched(true);
  };
  const pick = (f: ActivityFilter) => {
    setFilter(f);
    setTouched(true);
  };

  const shown = useMemo(() => filterActivity(expenses, filter, query, textOf), [expenses, filter, query, textOf]);
  const months = useMemo(() => groupByMonth(shown), [shown]);
  const searching = query.trim().length > 0 || filter !== "all";

  return (
    <div className="flex flex-col gap-4 md:mx-auto md:w-full md:max-w-[720px]">
      <PageHeader title="Activity" subtitle={entries(shown.length)} className="mb-0" />
      <SearchField value={query} onChange={search} label="Search activity" />
      <Segmented aria-label="Filter activity" value={filter} onChange={pick} options={FILTERS} pill className="w-full" />

      {/* The count above changes as you search; say it for screen readers too. */}
      <p role="status" className="sr-only">
        {touched ? entries(shown.length) : ""}
      </p>

      {months.length === 0 ? (
        <NothingYet searching={searching} />
      ) : (
        <div className="flex flex-col gap-2">
          {months.map((m) => (
            <section key={m.key} aria-labelledby={`month-${m.key}`}>
              <h2
                id={`month-${m.key}`}
                className="flex items-center gap-2 pt-2 pb-1.5 text-xs font-bold tracking-[0.06em] text-text-2 uppercase"
              >
                <Clock className="size-3.5" strokeWidth={2} aria-hidden /> {m.label}
              </h2>
              <div className="-mx-4 flex flex-col md:-mx-2">
                {m.items.map((e) => (
                  <ExpenseRow key={e.id} expense={e} detail="group" className="rounded-[16px] py-2 md:px-2" />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
