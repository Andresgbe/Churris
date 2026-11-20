import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { getViewer } from "@/lib/dal";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      avatar={
        <Suspense fallback={<span className="size-9 rounded-full bg-sky" aria-hidden="true" />}>
          <Avatar />
        </Suspense>
      }
      account={
        <Suspense fallback={null}>
          <AccountName />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}

async function Avatar() {
  const { name } = await getViewer();
  return (
    <span
      title={name}
      className="flex size-9 items-center justify-center rounded-full bg-sky text-sm font-bold"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

async function AccountName() {
  const { name } = await getViewer();
  return <>Signed in as {name}</>;
}
