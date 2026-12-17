import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingList, NotMember, PageHeader } from "@/components/ui";
import { getViewer } from "@/lib/dal";
import { isVaultUnlocked } from "@/lib/private-vault";
import type { PrivateCategory, PrivateDare, PrivateDareCategory, PrivateEntry } from "@/lib/types";
import { LockScreen } from "./lock-screen";
import { PrivateView } from "./private-view";

export const metadata: Metadata = { title: "Private · Churris" };

export default function PrivatePage() {
  return (
    <>
      <PageHeader title="Rincon del sexo" />
      <Suspense fallback={<LoadingList rows={3} />}>
        <PrivateData />
      </Suspense>
    </>
  );
}

async function PrivateData() {
  const viewer = await getViewer();
  if (!viewer.isMember) return <NotMember />;

  const { data: vault } = await viewer.supabase
    .from("private_vault")
    .select("owner")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const hasPasscode = Boolean(vault);
  const unlocked = hasPasscode && (await isVaultUnlocked(viewer.email));

  if (!unlocked) {
    return <LockScreen hasPasscode={hasPasscode} />;
  }

  const [catsRes, entriesRes, dareCatsRes, daresRes] = await Promise.all([
    viewer.supabase
      .from("private_categories")
      .select("id, name, in_wheel, created_at")
      .order("created_at", { ascending: true }),
    viewer.supabase
      .from("private_entries")
      .select("id, category_id, title, notes, in_wheel, created_at")
      .order("created_at", { ascending: true }),
    viewer.supabase
      .from("private_dare_categories")
      .select("id, name, in_wheel, created_at")
      .order("created_at", { ascending: true }),
    viewer.supabase
      .from("private_dares")
      .select("id, category_id, for_who, title, in_wheel, created_at")
      .order("created_at", { ascending: true }),
  ]);

  const entries = (entriesRes.data ?? []) as PrivateEntry[];
  const uncategorizedEntries: PrivateEntry[] = [];
  const byCategory = new Map<string, PrivateEntry[]>();
  for (const entry of entries) {
    if (!entry.category_id) {
      uncategorizedEntries.push(entry);
      continue;
    }
    const list = byCategory.get(entry.category_id) ?? [];
    list.push(entry);
    byCategory.set(entry.category_id, list);
  }

  const categories: PrivateCategory[] = ((catsRes.data ?? []) as Omit<PrivateCategory, "entries">[]).map((cat) => ({
    ...cat,
    entries: byCategory.get(cat.id) ?? [],
  }));

  const dareCategories = (dareCatsRes.data ?? []) as PrivateDareCategory[];
  const dares = (daresRes.data ?? []) as PrivateDare[];

  return (
    <PrivateView
      categories={categories}
      uncategorizedEntries={uncategorizedEntries}
      dareCategories={dareCategories}
      dares={dares}
    />
  );
}
