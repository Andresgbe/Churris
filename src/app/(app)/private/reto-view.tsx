"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDownIcon, ChevronRightIcon, PlusIcon, TrashIcon } from "@/components/icons";
import type { PrivateDare } from "@/lib/types";
import { createDare, deleteDare, toggleDareWheel } from "./actions";

function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

export function RetoView({ dares }: { dares: PrivateDare[] }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [winner, setWinner] = useState<PrivateDare | null>(null);
  const [pending, startTransition] = useTransition();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const active = dares.filter((d) => d.in_wheel);
  const inactive = dares.filter((d) => !d.in_wheel);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function startScan() {
    if (active.length < 2 || spinning) return;
    setWinner(null);
    setSpinning(true);

    const winnerIdx = randomInt(active.length);
    const totalSteps = 22 + randomInt(8);
    // Terminar exactamente en winnerIdx al dar el último paso.
    const startIdx = ((winnerIdx - (totalSteps % active.length)) + active.length) % active.length;
    let step = 0;

    function tick() {
      const idx = (startIdx + step) % active.length;
      setHighlightedId(active[idx].id);

      if (step >= totalSteps) {
        setSpinning(false);
        setWinner(active[winnerIdx]);
        return;
      }

      step += 1;
      const progress = step / totalSteps;
      const delay = Math.round(55 + Math.pow(progress, 2.4) * 320);
      timerRef.current = setTimeout(tick, delay);
    }

    tick();
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setError(null);
    startTransition(async () => {
      const res = await createDare(title);
      if (res.error) setError(res.error);
      else setDraft("");
    });
  }

  const currentHighlighted = active.find((d) => d.id === highlightedId) ?? null;

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-rose-500/35 bg-gradient-to-b from-[#2b0912] via-[#1c070d] to-[#120408] p-4 text-rose-50 shadow-[0_14px_40px_rgba(225,29,72,0.22)]">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-[11px] font-extrabold tracking-[0.2em] text-rose-400 uppercase">Reto o Reto</p>
        <h2 className="text-xl font-extrabold tracking-tight text-white">A ver qué tan atrevidos son…</h2>
      </div>

      {/* Escenario tipo ruleta-escáner */}
      <div className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-black/45 p-4 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(244,63,94,0.22),transparent_65%)]"
        />
        <div className="relative flex min-h-24 flex-col items-center justify-center gap-1.5">
          {winner ? (
            <>
              <span className="rounded-full bg-rose-600/30 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-rose-200 uppercase">
                Reto elegido
              </span>
              <p className="text-lg leading-snug font-extrabold text-white break-words">{winner.title}</p>
            </>
          ) : spinning && currentHighlighted ? (
            <>
              <span className="text-[11px] font-bold tracking-wider text-rose-300/80 uppercase">Eligiendo…</span>
              <p className="text-lg leading-snug font-extrabold text-rose-100 break-words">{currentHighlighted.title}</p>
            </>
          ) : (
            <p className="text-sm text-rose-200/75">
              {active.length < 2
                ? "Agrega al menos 2 retos activos para girar."
                : `${active.length} retos listos. Toca el botón y atrévanse.`}
            </p>
          )}
        </div>

        {active.length > 0 && (
          <div className="relative mt-3 flex flex-wrap justify-center gap-1.5">
            {active.map((dare) => {
              const isLit = dare.id === highlightedId;
              return (
                <span
                  key={dare.id}
                  className={`max-w-full truncate rounded-full border px-2.5 py-1 text-xs font-semibold transition-all duration-75 ${
                    isLit
                      ? "scale-105 border-rose-300 bg-rose-600 text-white shadow-[0_0_16px_rgba(244,63,94,0.75)]"
                      : "border-rose-500/20 bg-rose-950/50 text-rose-200/65"
                  }`}
                >
                  {dare.title}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={startScan}
          disabled={active.length < 2 || spinning}
          className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-rose-600 px-4 text-sm font-extrabold text-white shadow-[0_8px_24px_rgba(225,29,72,0.4)] transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {spinning ? "Recorriendo retos…" : "Girar Reto o Reto"}
        </button>

        {winner && !spinning && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await toggleDareWheel(winner.id, false);
                setWinner(null);
                setHighlightedId(null);
              })
            }
            className="mx-auto min-h-9 rounded-full border border-rose-400/35 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-950/60"
          >
            Quitar este reto de la ruleta
          </button>
        )}
      </div>

      {/* Agregar nuevo reto */}
      <form onSubmit={handleAdd} className="flex gap-2 border-t border-rose-500/20 pt-3">
        <label htmlFor="new-dare" className="sr-only">
          Nuevo reto
        </label>
        <input
          id="new-dare"
          type="text"
          maxLength={200}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-rose-500/30 bg-black/40 px-3 text-sm text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Escribe un reto nuevo…"
        />
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-rose-600/85 px-3.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-45"
        >
          <PlusIcon size={14} />
          <span>Add</span>
        </button>
      </form>

      {error && (
        <p role="alert" className="text-xs font-bold text-rose-300">
          {error}
        </p>
      )}

      {/* Banco colapsable de retos */}
      <div className="rounded-2xl border border-rose-500/20 bg-black/30 p-3">
        <button
          type="button"
          aria-expanded={bankOpen}
          onClick={() => setBankOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <span className="text-xs font-bold text-rose-200">
            Banco de retos ({active.length} activos{inactive.length > 0 ? `, ${inactive.length} off` : ""})
          </span>
          <span className="flex size-6 items-center justify-center rounded-md bg-rose-950/80 text-rose-300">
            {bankOpen ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
          </span>
        </button>

        {bankOpen && (
          <div className="mt-2.5 flex flex-col divide-y divide-rose-500/15 border-t border-rose-500/15 pt-1">
            {dares.length === 0 ? (
              <p className="py-2 text-xs text-rose-200/60">Todavía no hay retos en el banco.</p>
            ) : (
              dares.map((dare) => (
                <div key={dare.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0 flex-1 text-xs font-medium text-rose-50 break-words">{dare.title}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={spinning || pending}
                      onClick={() =>
                        startTransition(async () => {
                          await toggleDareWheel(dare.id, !dare.in_wheel);
                        })
                      }
                      className={`min-h-8 rounded-full border px-2.5 text-[11px] font-bold ${
                        dare.in_wheel
                          ? "border-rose-400/60 bg-rose-600/40 text-white"
                          : "border-rose-500/20 text-rose-300/60"
                      }`}
                    >
                      {dare.in_wheel ? "In" : "Off"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${dare.title}`}
                      disabled={spinning || pending}
                      onClick={() =>
                        startTransition(async () => {
                          await deleteDare(dare.id);
                        })
                      }
                      className="flex size-8 items-center justify-center rounded-lg text-rose-300/70 hover:bg-rose-950 hover:text-rose-200"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
