"use client";

import { useState, useSyncExternalStore } from "react";
import { CloseIcon, PlusIcon } from "@/components/icons";

const DEFAULTS = ["Pizza", "Sushi", "Burgers", "Tacos", "Pasta"];
const MAX_OPTIONS = 12;
const STORAGE_KEY = "churris:wheel-options";
const CHANGE_EVENT = "churris:wheel-options";

// Las opciones se guardan en este teléfono (localStorage).
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
function parseOptions(raw: string | null): string[] {
  if (!raw) return DEFAULTS;
  try {
    const value: unknown = JSON.parse(raw);
    if (Array.isArray(value) && value.every((v) => typeof v === "string")) return value.slice(0, MAX_OPTIONS);
  } catch {}
  return DEFAULTS;
}
function storeOptions(options: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const PALETTE = [
  { fill: "var(--accent)", ink: "#ffffff" },
  { fill: "var(--sky)", ink: "var(--ink)" },
  { fill: "var(--peach)", ink: "var(--ink)" },
  { fill: "var(--sky-strong)", ink: "var(--ink)" },
];
const RADIUS = 146;

function point(deg: number) {
  const a = (deg * Math.PI) / 180;
  return `${(150 + RADIUS * Math.sin(a)).toFixed(2)} ${(150 - RADIUS * Math.cos(a)).toFixed(2)}`;
}

/** Número aleatorio de verdad en [0, 1). */
function random() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 4294967296;
}

export function Wheel() {
  const stored = useSyncExternalStore(subscribe, readStored, () => null);
  const options = parseOptions(stored);
  const [draft, setDraft] = useState("");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const n = options.length;
  const step = n > 0 ? 360 / n : 360;
  const segments = options.map((label, i) => {
    let color = PALETTE[i % PALETTE.length];
    if (n > 1 && i === n - 1 && i % PALETTE.length === 0) color = { fill: "var(--lilac)", ink: "var(--ink)" };
    const a0 = i * step;
    const a1 = (i + 1) * step;
    const d =
      n === 1
        ? "M 150 4 A 146 146 0 1 1 149.99 4 Z"
        : `M 150 150 L ${point(a0)} A ${RADIUS} ${RADIUS} 0 ${step > 180 ? 1 : 0} 1 ${point(a1)} Z`;
    return {
      key: `${label}-${i}`,
      d,
      ...color,
      textRotation: (a0 + step / 2 - 90).toFixed(2),
      label: label.length > 11 ? `${label.slice(0, 10)}…` : label,
    };
  });

  function setOptions(next: string[]) {
    storeOptions(next);
    setResult(null);
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const value = draft.trim().slice(0, 24);
    if (!value || spinning || n >= MAX_OPTIONS) return;
    if (!options.some((o) => o.toLowerCase() === value.toLowerCase())) setOptions([...options, value]);
    setDraft("");
  }

  function spin() {
    if (n < 2 || spinning) return;
    const index = Math.floor(random() * n);
    const jitter = (random() - 0.5) * step * 0.7;
    const target = index * step + step / 2 + jitter;
    // Girar para que el centro del segmento elegido quede bajo la flecha de arriba.
    const current = ((rotation % 360) + 360) % 360;
    const goal = (((360 - target) % 360) + 360) % 360;
    let delta = goal - current;
    if (delta < 0) delta += 360;
    setPending(options[index]);
    setResult(null);
    setSpinning(true);
    setRotation(rotation + 360 * 6 + delta);
  }

  const canSpin = n >= 2 && !spinning;
  const hint = spinning ? "Spinning…" : n < 2 ? "Add at least 2 options." : "Ready to spin.";

  return (
    <div className="flex flex-col gap-4">
      <div className="relative mx-auto flex w-[290px] flex-col items-center">
        <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true" className="relative z-10 -mb-2.5">
          <path d="M3 2h20L13 22z" style={{ fill: "var(--ink)", stroke: "var(--background)" }} strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <div
          className="size-[290px] rounded-full shadow-[0_10px_28px_rgba(47,111,196,0.16)]"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: "transform 4.2s cubic-bezier(0.15, 0.7, 0.1, 1)",
          }}
          onTransitionEnd={() => {
            setSpinning(false);
            setResult(pending);
          }}
        >
          <svg width="290" height="290" viewBox="0 0 300 300" role="img" aria-label={`Wheel with ${n} options`}>
            <circle cx="150" cy="150" r="150" style={{ fill: "var(--surface)" }} />
            {segments.map((s) => (
              <g key={s.key}>
                <path d={s.d} style={{ fill: s.fill, stroke: "var(--surface)" }} strokeWidth="2.5" />
                <text
                  x="230"
                  y="150"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${s.textRotation} 150 150)`}
                  style={{ fill: s.ink }}
                  fontWeight="700"
                  fontSize={n > 8 ? 12 : 14}
                  className="font-sans"
                >
                  {s.label}
                </text>
              </g>
            ))}
            <circle cx="150" cy="150" r="22" style={{ fill: "var(--surface)", stroke: "var(--line)" }} strokeWidth="2" />
            <circle cx="150" cy="150" r="6" style={{ fill: "var(--ink)" }} />
          </svg>
        </div>
      </div>

      <div aria-live="polite" className="flex min-h-15 items-center justify-center text-center">
        {result && !spinning ? (
          <div className="animate-rise flex flex-col items-center">
            <span className="eyebrow">It&apos;s</span>
            <span className="text-[30px] leading-tight font-extrabold tracking-tight">{result}</span>
          </div>
        ) : (
          <span className="text-[15px] font-medium text-muted">{hint}</span>
        )}
      </div>

      <button type="button" onClick={spin} disabled={!canSpin} className="btn-primary">
        {spinning ? "Spinning…" : result ? "Spin again" : "Spin"}
      </button>

      <section aria-labelledby="options" className="card flex flex-col gap-3 p-4">
        <h2 id="options" className="eyebrow">
          Options
        </h2>
        <form onSubmit={add} className="flex gap-2">
          <label className="sr-only" htmlFor="new-option">
            New option
          </label>
          <input
            id="new-option"
            className="input min-w-0 flex-1"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={24}
            placeholder={n >= MAX_OPTIONS ? "That's the max (12)" : "Add an option"}
            disabled={n >= MAX_OPTIONS}
          />
          <button
            type="submit"
            aria-label="Add option"
            disabled={n >= MAX_OPTIONS}
            className="icon-btn size-12 shrink-0 border border-line-strong bg-tile disabled:opacity-50"
          >
            <PlusIcon size={20} />
          </button>
        </form>
        <ul className="flex flex-wrap gap-2">
          {segments.map((s, i) => (
            <li key={s.key} className="flex items-center gap-2 rounded-[10px] border border-line pl-2.5 text-sm font-semibold">
              <span aria-hidden="true" className="size-2.5 rounded-[3px] ring-1 ring-ink/10" style={{ background: s.fill }} />
              {options[i]}
              <button
                type="button"
                aria-label={`Remove ${options[i]}`}
                disabled={spinning}
                onClick={() => setOptions(options.filter((_, j) => j !== i))}
                className="icon-btn size-9 text-muted"
              >
                <CloseIcon size={14} />
              </button>
            </li>
          ))}
        </ul>
        {stored !== null && (
          <button
            type="button"
            onClick={() => setOptions(DEFAULTS)}
            disabled={spinning}
            className="self-start text-[13px] font-semibold text-muted underline underline-offset-2"
          >
            Reset to the default options
          </button>
        )}
      </section>
    </div>
  );
}
