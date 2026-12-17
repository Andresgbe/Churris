import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  aside,
}: {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-3 pt-2 pb-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[32px] leading-tight font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-[15px] text-muted">{subtitle}</p>}
      </div>
      {aside}
    </header>
  );
}

export function NotMember() {
  return (
    <div className="card p-5 text-[15px] leading-relaxed">
      Your account isn&apos;t on the members list yet. Ask to have your email added to the{" "}
      <code className="rounded bg-tile px-1">members</code> table in Supabase.
    </div>
  );
}

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-2xl bg-tile ${className}`} />;
}

export function LoadingList({ rows = 3, className = "h-20" }: { rows?: number; className?: string }) {
  return (
    <div className="flex flex-col gap-2.5" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonBlock key={i} className={className} />
      ))}
    </div>
  );
}
