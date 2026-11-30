"use client";

import { useSyncExternalStore } from "react";
import { HeartIcon } from "@/components/icons";

const START_UTC = Date.UTC(2026, 0, 17);
const MS_PER_DAY = 86_400_000;
const noop = () => () => {};

function getDaysTogether(): number {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.floor((todayUtc - START_UTC) / MS_PER_DAY));
}

export function DaysTogether() {
  const days = useSyncExternalStore(noop, getDaysTogether, () => null);

  return (
    <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-surface/75 px-3 py-1 text-[13px] font-semibold text-ink-soft">
      <HeartIcon size={14} filled className="text-heart" />
      <span>{days === null ? "…" : `${days} ${days === 1 ? "day" : "days"} together`}</span>
      <span className="text-muted">· Since Jan 17, 2026</span>
    </p>
  );
}
