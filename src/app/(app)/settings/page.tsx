import { Suspense } from "react";
import type { Metadata } from "next";
import { getViewer } from "@/lib/dal";
import { signOut } from "@/app/actions";
import { NotMember, PageHeader, SkeletonBlock } from "@/components/ui";
import { NicknamesEditor, ThemePicker } from "./settings-forms";

export const metadata: Metadata = { title: "Settings · Churris" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Your account and how the app looks." />
      <div className="flex flex-col gap-4">
        <Suspense fallback={<SkeletonBlock className="h-40" />}>
          <AccountSection />
        </Suspense>

        <section aria-labelledby="appearance" className="card flex flex-col gap-3 p-4">
          <h2 id="appearance" className="eyebrow">
            Appearance
          </h2>
          <ThemePicker />
          <p className="text-[13px] text-muted">Saved on this device.</p>
        </section>

        <form action={signOut}>
          <button type="submit" className="btn-secondary w-full text-danger">
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}

async function AccountSection() {
  const viewer = await getViewer();
  if (!viewer.isMember) return <NotMember />;
  const partner = viewer.members.find((m) => m.email !== viewer.email) ?? null;

  const { data } = await viewer.supabase
    .from("nicknames")
    .select("id, nickname, for_member, created_by")
    .order("created_at", { ascending: true });
  const rows = (data ?? []) as { id: string; nickname: string; for_member: string; created_by: string }[];
  const mine = rows.filter((r) => r.created_by === viewer.email).map(({ id, nickname }) => ({ id, nickname }));
  const forMe = rows.filter((r) => r.for_member === viewer.email).map((r) => r.nickname);

  return (
    <>
      {partner && (
        <section aria-labelledby="nicknames" className="card flex flex-col gap-3 p-4">
          <h2 id="nicknames" className="eyebrow">
            Nicknames for {partner.name}
          </h2>
          <p className="text-[13px] text-muted">
            Every time {partner.name} opens the app, Home greets them with one of these at random.
          </p>
          <NicknamesEditor nicknames={mine} />
        </section>
      )}

      <section aria-labelledby="account" className="card flex flex-col gap-3 p-4">
        <h2 id="account" className="eyebrow">
          Account
        </h2>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-bold">{partner ? `What ${partner.name} calls you` : "Your nicknames"}</span>
          {forMe.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {forMe.map((n, i) => (
                <li key={`${n}-${i}`} className="rounded-full bg-tile px-3 py-1 text-sm font-semibold">
                  {n}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              No nicknames yet, so Home says “{viewer.name}”.
            </p>
          )}
        </div>
        <p className="text-[13px] text-muted">
          Signed in as <span className="font-semibold text-ink-soft">{viewer.email}</span>
        </p>
      </section>
    </>
  );
}
