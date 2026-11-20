import { Suspense } from "react";
import type { Metadata } from "next";
import { getViewer } from "@/lib/dal";
import type { Plan } from "@/lib/types";
import { LoadingList, NotMember, PageHeader } from "@/components/ui";
import { PlansView } from "./plans-view";

export const metadata: Metadata = { title: "Plans · Churris" };

export default function PlansPage() {
  return (
    <>
      <PageHeader title="Plans" subtitle="Things to do together." />
      <Suspense fallback={<LoadingList rows={4} className="h-22" />}>
        <PlansData />
      </Suspense>
    </>
  );
}

async function PlansData() {
  const viewer = await getViewer();
  if (!viewer.isMember) return <NotMember />;

  const { data } = await viewer.supabase
    .from("plans")
    .select("id, title, place, notes, plan_date, suggested_by, done, created_at")
    .order("created_at", { ascending: false });

  return <PlansView plans={(data ?? []) as Plan[]} members={viewer.members} viewerEmail={viewer.email} />;
}
