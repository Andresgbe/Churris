"use client";

import { useState, useTransition } from "react";
import { ChevronDownIcon, ChevronRightIcon, CloseIcon, PlusIcon } from "@/components/icons";
import type { PrivateCategory, PrivateEntry } from "@/lib/types";
import { toggleCategoryWheel, toggleEntryWheel } from "./actions";

const PALETTE = [
  { fill: "var(--accent)", ink: "#ffffff" },
  { fill: "var(--sky)", ink: "var(--ink)" },
  { fill: "var(--peach)", ink: "var(--ink)" },
  { fill: "var(--sky-strong)", ink: "var(--ink)" },
];
const RADIUS = 146;
const MAX_SEGMENTS = 16;

function point(deg: number) {
  const a = (deg * Math.PI) / 180;
  return `${(150 + RADIUS * Math.sin(a)).toFixed(2)} ${(150 - RADIUS * Math.cos(a)).toFixed(2)}`;
}

function random() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 4294967296;
}

type WheelMode = "categories" | "entries";
type WheelItem = { id: string; label: string; sublabel?: string; inWheel: boolean };

export function PrivateWheel({
  categories,
  uncategorizedEntries,
}: {
  categories: PrivateCategory[];
  uncategorizedEntries: PrivateEntry[];
}) {
  const [mode, setMode] = useState<WheelMode>("entries");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [manageOpen, setManageOpen] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pendingWinner, setPendingWinner] = useState<WheelItem | null>(null);
  const [winner, setWinner] = useState<WheelItem | null>(null);
  const [isMutating, startTransition] = useTransition();

  const allItems: WheelItem[] =
    mode === "categories"
      ? categories.map((c) => ({
          id: c.id,
          label: c.name,
          sublabel: `${c.entries.length} ${c.entries.length === 1 ? "entry" : "entries"}`,
          inWheel: c.in_wheel,
        }))
      : [
          ...categories
            .filter((c) => categoryFilter === "all" || c.id === categoryFilter)
            .flatMap((c) =>
              c.entries.map((e) => ({
                id: e.id,
                label: e.title,
                sublabel: c.name,
                inWheel: e.in_wheel,
              }))
            ),
          ...(categoryFilter === "all" || categoryFilter === "none"
            ? uncategorizedEntries.map((e) => ({
                id: e.id,
                label: e.title,
                sublabel: "No category",
                inWheel: e.in_wheel,
              }))
            : []),
        ];

  const active = allItems.filter((item) => item.inWheel).slice(0, MAX_SEGMENTS);
  const excluded = allItems.filter((item) => !item.inWheel);

  const n = active.length;
  const step = n > 0 ? 360 / n : 360;
  const maxChars = n > 10 ? 8 : n > 6 ? 10 : 12;
  const segments = active.map((item, i) => {
    let color = PALETTE[i % PALETTE.length];
    if (n > 1 && i === n - 1 && i % PALETTE.length === 0) color = { fill: "var(--lilac)", ink: "var(--ink)" };
    const a0 = i * step;
    const a1 = (i + 1) * step;
    const d =
      n === 1
        ? "M 150 4 A 146 146 0 1 1 149.99 4 Z"
        : `M 150 150 L ${point(a0)} A ${RADIUS} ${RADIUS} 0 ${step > 180 ? 1 : 0} 1 ${point(a1)} Z`;
    const cleanLabel = item.label.trim();
    return {
      key: item.id,
      d,
      ...color,
      textRotation: (a0 + step / 2 - 90).toFixed(2),
      label: cleanLabel.length > maxChars ? `${cleanLabel.slice(0, maxChars - 1)}…` : cleanLabel,
    };
  });

  function spin() {
    if (n < 2 || spinning) return;
    const index = Math.floor(random() * n);
    const jitter = (random() - 0.5) * step * 0.7;
    const target = index * step + step / 2 + jitter;
    const current = ((rotation % 360) + 360) % 360;
    const goal = (((360 - target) % 360) + 360) % 360;
    let delta = goal - current;
    if (delta < 0) delta += 360;
    setPendingWinner(active[index]);
    setWinner(null);
    setSpinning(true);
    setRotation(rotation + 360 * 6 + delta);
  }

  function setIncluded(id: string, next: boolean) {
    if (spinning) return;
    setWinner(null);
    startTransition(async () => {
      if (mode === "categories") await toggleCategoryWheel(id, next);
      else await toggleEntryWheel(id, next);
    });
  }

  const canSpin = n >= 2 && !spinning;
  const hint = spinning ? "Spinning…" : n < 2 ? "Include at least 2 options to spin." : "Ready to spin.";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="toggle justify-center"
            aria-pressed={mode === "entries"}
            onClick={() => {
              if (spinning) return;
              setMode("entries");
              setWinner(null);
            }}
          >
            Entries
          </button>
          <button
            type="button"
            className="toggle justify-center"
            aria-pressed={mode === "categories"}
            onClick={() => {
              if (spinning) return;
              setMode("categories");
              setWinner(null);
            }}
          >
            Categories
          </button>
        </div>

        {mode === "entries" && (categories.length > 0 || uncategorizedEntries.length > 0) && (
          <label className="block">
            <span className="sr-only">Filter by category</span>
            <select
              className="input w-full text-sm font-semibold"
              value={categoryFilter}
              disabled={spinning}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setWinner(null);
              }}
            >
              <option value="all">All categories</option>
              {uncategorizedEntries.length > 0 && <option value="none">No category</option>}
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="relative mx-auto flex w-[290px] flex-col items-center">
        <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true" className="relative z-10 -mb-2.5">
          <path
            d="M3 2h20L13 22z"
            style={{ fill: "var(--ink)", stroke: "var(--background)" }}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
        <div
          className="size-[290px] rounded-full shadow-[0_10px_28px_rgba(47,111,196,0.16)]"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: "transform 4.2s cubic-bezier(0.15, 0.7, 0.1, 1)",
          }}
          onTransitionEnd={() => {
            setSpinning(false);
            setWinner(pendingWinner);
          }}
        >
          <svg width="290" height="290" viewBox="0 0 300 300" role="img" aria-label={`Private wheel with ${n} options`}>
            <circle cx="150" cy="150" r="150" style={{ fill: "var(--surface)" }} />
            {segments.map((s) => (
              <g key={s.key}>
                <path d={s.d} style={{ fill: s.fill, stroke: "var(--surface)" }} strokeWidth="2.5" />
                <text
                  x="228"
                  y="150"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${s.textRotation} 150 150)`}
                  style={{ fill: s.ink }}
                  fontWeight="700"
                  fontSize={n > 10 ? 10 : n > 6 ? 11.5 : 13}
                  className="font-sans"
                >
                  {s.label}
                </text>
              </g>
            ))}
            <circle cx="150" cy="150" r="22" style={{ fill: "var(--surface)", stroke: "var(--line)" }} strokeWidth="2" />
          </svg>
        </div>
      </div>

      <button type="button" onClick={spin} disabled={!canSpin} className="btn-primary w-full">
        {spinning ? "Spinning…" : "Spin"}
      </button>

      {winner ? (
        <div role="status" className="card flex flex-col gap-3 bg-sky px-4 py-3.5 text-center">
          <div>
            <p className="eyebrow text-accent-ink">Result</p>
            <p className="mt-1 text-xl font-extrabold break-words">{winner.label}</p>
            {winner.sublabel && <p className="text-xs font-semibold text-ink-soft">{winner.sublabel}</p>}
          </div>
          <button
            type="button"
            disabled={isMutating}
            onClick={() => setIncluded(winner.id, false)}
            className="btn-secondary mx-auto min-h-10 text-xs"
          >
            Remove winner from wheel
          </button>
        </div>
      ) : (
        <p className="text-center text-sm text-muted">{hint}</p>
      )}

      <section className="card flex flex-col p-3.5">
        <button
          type="button"
          aria-expanded={manageOpen}
          onClick={() => setManageOpen((v) => !v)}
          className="flex items-center justify-between gap-2 text-left"
        >
          <span className="text-sm font-bold">
            Options ({active.length} active{excluded.length > 0 ? `, ${excluded.length} off` : ""})
          </span>
          <span className="flex size-7 items-center justify-center rounded-lg bg-tile text-muted">
            {manageOpen ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
          </span>
        </button>

        {manageOpen && (
          <div className="mt-3 flex flex-col gap-3 border-t border-divider pt-3">
            {active.length === 0 ? (
              <p className="text-sm text-muted">No options on the wheel right now.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {active.map((item) => (
                  <li
                    key={item.id}
                    className="flex max-w-full items-center gap-1.5 rounded-full border border-line bg-background py-1 pr-1.5 pl-3 text-sm font-semibold"
                  >
                    <span className="truncate">{item.label}</span>
                    <button
                      type="button"
                      disabled={spinning || isMutating}
                      onClick={() => setIncluded(item.id, false)}
                      aria-label={`Remove ${item.label} from wheel`}
                      className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-tile"
                    >
                      <CloseIcon size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {excluded.length > 0 && (
              <div className="border-t border-divider pt-3">
                <p className="eyebrow mb-2">Off wheel ({excluded.length})</p>
                <ul className="flex flex-wrap gap-2">
                  {excluded.map((item) => (
                    <li key={item.id} className="max-w-full">
                      <button
                        type="button"
                        disabled={spinning || isMutating}
                        onClick={() => setIncluded(item.id, true)}
                        className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-full border border-dashed border-line-strong px-3 py-1 text-xs font-semibold text-muted hover:bg-tile"
                      >
                        <PlusIcon size={12} className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
