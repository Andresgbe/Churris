"use client";

import { useEffect, useRef, useState } from "react";

type Part =
  | "head"
  | "neck"
  | "chest"
  | "belly"
  | "armL"
  | "armR"
  | "handL"
  | "handR"
  | "legL"
  | "legR"
  | "feet";

const NAMES: Record<Part, string> = {
  head: "Head",
  neck: "Neck",
  chest: "Chest",
  belly: "Belly",
  armL: "Arm",
  armR: "Arm",
  handL: "Hand",
  handR: "Hand",
  legL: "Leg",
  legR: "Leg",
  feet: "Foot",
};

const DECOYS: Part[] = ["head", "neck", "chest", "belly", "armL", "armR", "handL", "handR", "legL", "legR"];
const STEPS = 26;

export function BodyWheel() {
  const [active, setActive] = useState<Part | null>(null);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function spin() {
    if (running) return;
    // Parece aleatorio, pero siempre termina en el pie. Es la broma, no un bug.
    const sequence: Part[] = [];
    for (let i = 0; i < STEPS - 1; i++) {
      let part: Part;
      do part = DECOYS[Math.floor(Math.random() * DECOYS.length)];
      while (part === sequence[sequence.length - 1]);
      sequence.push(part);
    }
    sequence.push("feet");

    setRunning(true);
    setDone(false);
    let i = 0;
    const tick = () => {
      setActive(sequence[i]);
      if (i === sequence.length - 1) {
        timer.current = setTimeout(() => {
          setRunning(false);
          setDone(true);
        }, 450);
        return;
      }
      const t = i / (sequence.length - 1);
      i += 1;
      // Empieza rápido y frena al final, como una ruleta.
      timer.current = setTimeout(tick, 55 + 430 * Math.pow(t, 2.6));
    };
    tick();
  }

  const on = (part: Part) => active === part || (done && part === "feet");
  const fill = (part: Part) => (on(part) ? "var(--accent)" : "var(--skin)");
  const stroke = (part: Part) => (on(part) ? "var(--accent-ink)" : "var(--skin-line)");
  const shape = (part: Part) => ({ fill: fill(part), stroke: stroke(part), strokeWidth: 1.6, strokeLinejoin: "round" as const });

  return (
    <div className="flex flex-col gap-3.5">
      <button
        type="button"
        onClick={spin}
        disabled={running}
        aria-label="Spin the body wheel"
        className="flex h-[372px] w-full items-center justify-center rounded-[22px] border border-line bg-gradient-to-b from-surface to-tile"
      >
        <svg width="164" height="352" viewBox="0 0 200 430" aria-hidden="true">
          {done && <ellipse cx="100" cy="414" rx="70" ry="16" style={{ fill: "var(--accent)" }} className="animate-glow" />}
          <ellipse cx="100" cy="422" rx="56" ry="5" style={{ fill: "var(--ink)" }} opacity="0.06" />
          <path d="M78 398 L90 398 Q92 410 89 417 Q80 423 64 421 Q57 419 61 413 Q70 409 78 398 Z" style={shape("feet")} />
          <path d="M122 398 L110 398 Q108 410 111 417 Q120 423 136 421 Q143 419 139 413 Q130 409 122 398 Z" style={shape("feet")} />
          <path d="M67 210 L99 210 Q100 250 97 290 Q94 330 90 400 L78 400 Q74 352 71 322 Q64 292 65 252 Z" style={shape("legL")} />
          <path d="M133 210 L101 210 Q100 250 103 290 Q106 330 110 400 L122 400 Q126 352 129 322 Q136 292 135 252 Z" style={shape("legR")} />
          <path d="M33 224 Q29 238 32 251 Q36 260 42 257 Q47 249 46 238 L45 226 Z" style={shape("handL")} />
          <path d="M167 224 Q171 238 168 251 Q164 260 158 257 Q153 249 154 238 L155 226 Z" style={shape("handR")} />
          <path d="M61 90 Q46 93 44 110 L38 160 Q35 192 33 226 L45 228 Q48 194 51 168 L58 130 Z" style={shape("armL")} />
          <path d="M139 90 Q154 93 156 110 L162 160 Q165 192 167 226 L155 228 Q152 194 149 168 L142 130 Z" style={shape("armR")} />
          <path d="M68 158 L132 158 Q130 176 133 192 Q136 203 134 212 L66 212 Q64 203 67 192 Q70 176 68 158 Z" style={shape("belly")} />
          <path
            d="M88 78 Q100 82 112 78 L134 85 Q145 89 145 102 L140 140 Q138 151 132 158 L68 158 Q62 151 60 140 L55 102 Q55 89 66 85 Z"
            style={shape("chest")}
          />
          <path d="M90 58 Q100 62 110 58 L112 79 Q100 83 88 79 Z" style={shape("neck")} />
          <ellipse cx="100" cy="36" rx="21" ry="26" style={shape("head")} />
          <path
            d="M100 96 L100 150 M86 186 Q100 190 114 186"
            style={{ stroke: "var(--ink)" }}
            strokeOpacity="0.1"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {done ? (
        <section role="status" className="animate-rise flex flex-col gap-2 rounded-[20px] bg-accent px-5 pt-5 pb-4 text-white">
          <span className="text-xs font-bold tracking-[0.1em] text-[#dceafb] uppercase">Today&apos;s result</span>
          <p className="text-[28px] leading-tight font-extrabold tracking-tight">TODAY: MANDA FOTO PIE</p>
          <div className="mt-0.5 flex items-center justify-between gap-3">
            <span className="text-sm text-[#e7f0fc]">No appeals.</span>
            <button type="button" onClick={spin} className="btn-secondary bg-surface">
              Spin again
            </button>
          </div>
        </section>
      ) : (
        <>
          <div aria-live="polite" className="flex min-h-12 items-center justify-center text-center">
            {running && active ? (
              <span className="text-[28px] font-extrabold tracking-tight">{NAMES[active]}</span>
            ) : (
              <span className="text-[15px] font-medium text-muted">Any part could come up.</span>
            )}
          </div>
          <button type="button" onClick={spin} disabled={running} className="btn-primary">
            {running ? "Spinning…" : "Spin"}
          </button>
        </>
      )}
    </div>
  );
}
