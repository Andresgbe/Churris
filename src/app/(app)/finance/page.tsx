import { Suspense } from "react";
import type { Metadata } from "next";
import { getViewer } from "@/lib/dal";
import type { Debt, DebtPayment, Expense } from "@/lib/types";
import { LoadingList, NotMember, PageHeader, SkeletonBlock } from "@/components/ui";
import { FinanceView } from "./finance-view";

export const metadata: Metadata = { title: "Finance · Churris" };

export default function FinancePage() {
  return (
    <>
      <PageHeader title="Finance" subtitle="Who owes who, and how much." />
      <Suspense
        fallback={
          <div className="flex flex-col gap-4">
            <SkeletonBlock className="h-44" />
            <LoadingList rows={3} className="h-16" />
          </div>
        }
      >
        <FinanceData />
      </Suspense>
    </>
  );
}

async function FinanceData() {
  const viewer = await getViewer();
  if (!viewer.isMember) return <NotMember />;

  if (viewer.members.length !== 2) {
    return (
      <div className="card p-5 text-[15px]">
        Finance works between exactly two members. Right now there are {viewer.members.length}.
      </div>
    );
  }

  const [{ data }, { data: debtRows }] = await Promise.all([
    viewer.supabase
      .from("expenses")
      .select("id, kind, description, amount, paid_by, split, created_at")
      .order("created_at", { ascending: false }),
    viewer.supabase
      .from("debts")
      .select("id, description, total, debtor, notes, created_at, debt_payments(id, amount, paid_on, note, created_at)")
      .order("created_at", { ascending: false }),
  ]);

  const expenses = ((data ?? []) as Expense[]).map((e) => ({ ...e, amount: Number(e.amount) }));

  type DebtRow = Omit<Debt, "payments"> & { debt_payments: DebtPayment[] | null };
  const debts: Debt[] = ((debtRows ?? []) as DebtRow[]).map(({ debt_payments, ...d }) => ({
    ...d,
    total: Number(d.total),
    payments: (debt_payments ?? [])
      .map((p) => ({ ...p, amount: Number(p.amount) }))
      .sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.created_at.localeCompare(a.created_at)),
  }));

  return <FinanceView expenses={expenses} debts={debts} members={viewer.members} viewerEmail={viewer.email} />;
}
