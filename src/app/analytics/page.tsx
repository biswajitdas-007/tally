"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { PageGrid, PageCol } from "@/components/app/page-grid";
import { MonthNav } from "@/components/app/month-nav";
import { CategoryCard } from "@/components/features/insights/category-card";
import { SpendHero } from "@/components/features/insights/spend-hero";
import { GroupSpendCard } from "@/components/features/group-spend-card";
import { useStore, useMyId } from "@/store/useStore";
import { categoryBreakdown, monthlySpend } from "@/lib/balances";
import { foldCategories, spendByGroup, spendTrend } from "@/lib/insights";
import { monthFromParam, monthKeyOf, monthLabel, shortMonthLabel } from "@/lib/months";

export default function AnalyticsPage() {
  // useSearchParams needs a boundary so the rest of the page can prerender.
  return (
    <Suspense>
      <Analytics />
    </Suspense>
  );
}

function Analytics() {
  const expenses = useStore((s) => s.expenses);
  const groups = useStore((s) => s.groups);
  const myId = useMyId() ?? "";

  const requested = useSearchParams().get("m");
  const [month, setMonth] = useState(() => monthFromParam(requested));
  const thisKey = monthKeyOf(month);
  const prevKey = monthKeyOf(new Date(month.getFullYear(), month.getMonth() - 1, 1));
  const isCurrent = thisKey === monthKeyOf(new Date());
  const monthName = monthLabel(thisKey);

  // Your share of split expenses — what the bills actually cost you.
  const months = useMemo(() => spendTrend(expenses, myId, month), [expenses, myId, month]);
  const thisSpend = months.at(-1)?.value ?? 0;
  const lastSpend = useMemo(() => monthlySpend(expenses, myId, prevKey), [expenses, myId, prevKey]);
  const slices = useMemo(() => foldCategories(categoryBreakdown(expenses, myId, thisKey)), [expenses, myId, thisKey]);
  const byGroup = useMemo(() => spendByGroup(expenses, groups, myId), [expenses, groups, myId]);

  return (
    <div className="flex flex-col gap-[18px]">
      <PageHeader title="Insights" subtitle="What your splits cost you" className="mb-0" />
      <MonthNav value={month} onChange={setMonth} className="xl:max-w-sm" />

      <PageGrid>
        <PageCol>
          <SpendHero
            thisKey={thisKey}
            prevKey={prevKey}
            isCurrent={isCurrent}
            spend={thisSpend}
            lastSpend={lastSpend}
            months={months}
          />
        </PageCol>
        <PageCol>
          <CategoryCard
            slices={slices}
            total={thisSpend}
            centreLabel={isCurrent ? "This month" : shortMonthLabel(thisKey)}
            emptyTitle={isCurrent ? "No spending yet" : `Nothing in ${monthName}`}
            emptyDescription={
              isCurrent ? "Add a split to see your category breakdown." : "Pick another month to see where the money went."
            }
          />
          {byGroup.length > 0 && <GroupSpendCard rows={byGroup} />}
        </PageCol>
      </PageGrid>
    </div>
  );
}
