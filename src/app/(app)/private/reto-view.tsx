"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDownIcon, ChevronRightIcon, CloseIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import type {
  DareTarget,
  PrivateDare,
  PrivateDareCategory,
  PrivateDareRule,
  PrivateDareSubentry,
} from "@/lib/types";
import {
  createDare,
  createDareCategory,
  createDareRule,
  createDareSubentry,
  deleteDare,
  deleteDareCategory,
  deleteDareRule,
  deleteDareSubentry,
  renameDareCategory,
  toggleDareCategoryWheel,
  toggleDareRule,
  toggleDareSubentryWheel,
  toggleDareWheel,
  updateDareTarget,
} from "./actions";

function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

type RetoSubView = "play" | "bank";
type GameMode = "all" | "categories";
type PlayerFilter = "all" | "A" | "T";

const TARGET_LABEL: Record<DareTarget, string> = {
  both: "Ambos",
  A: "Solo A",
  T: "Solo T",
};

const NEXT_TARGET: Record<DareTarget, DareTarget> = {
  both: "A",
  A: "T",
  T: "both",
};

export function RetoView({
  dareCategories,
  dares,
  dareRules,
}: {
  dareCategories: PrivateDareCategory[];
  dares: PrivateDare[];
  dareRules: PrivateDareRule[];
}) {
  const [subView, setSubView] = useState<RetoSubView>("play");
  const [mode, setMode] = useState<GameMode>("all");
  const [playerFilter, setPlayerFilter] = useState<PlayerFilter>("all");
  const [draft, setDraft] = useState("");
  const [draftTarget, setDraftTarget] = useState<DareTarget>("both");
  const [draftCategory, setDraftCategory] = useState<string>("");
  const [draftMinMinutes, setDraftMinMinutes] = useState<string>("");
  const [draftMaxMinutes, setDraftMaxMinutes] = useState<string>("");
  const [newCatName, setNewCatName] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [newRuleName, setNewRuleName] = useState("");
  const [catsOpen, setCatsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dado aleatorio (A vs T)
  const [diceRolling, setDiceRolling] = useState(false);
  const [starter, setStarter] = useState<"A" | "T" | null>(null);
  const [diceFace, setDiceFace] = useState<"A" | "T">("A");

  // Ruleta tipo escáner
  const [spinning, setSpinning] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [winner, setWinner] = useState<PrivateDare | null>(null);
  const [winnerMinutes, setWinnerMinutes] = useState<number | null>(null);

  // Segunda ruleta para sub-entradas del reto ganador (ej. "Beso" -> "En el cuello")
  const [subSpinning, setSubSpinning] = useState(false);
  const [subHighlightedId, setSubHighlightedId] = useState<string | null>(null);
  const [subWinner, setSubWinner] = useState<PrivateDareSubentry | null>(null);

  // Sub-entradas abiertas en el banco
  const [openSubsDareId, setOpenSubsDareId] = useState<string | null>(null);
  const [subDraft, setSubDraft] = useState("");

  const [pending, startTransition] = useTransition();
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const subScanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const diceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
      if (subScanTimerRef.current) clearTimeout(subScanTimerRef.current);
      if (diceTimerRef.current) clearTimeout(diceTimerRef.current);
    };
  }, []);

  const enabledCategoryIds = new Set(dareCategories.filter((c) => c.in_wheel).map((c) => c.id));
  const categoryNameById = new Map(dareCategories.map((c) => [c.id, c.name]));

  // Retos elegibles según modalidad (todas vs por categorías) y jugador (A, T o ambos)
  const pool = dares.filter((d) => {
    if (!d.in_wheel) return false;
    if (mode === "categories") {
      if (!d.category_id || !enabledCategoryIds.has(d.category_id)) return false;
    }
    if (playerFilter === "A") return d.for_who === "A" || d.for_who === "both";
    if (playerFilter === "T") return d.for_who === "T" || d.for_who === "both";
    return true;
  });

  const inactiveCount = dares.filter((d) => !d.in_wheel).length;

  function rollDice() {
    if (diceRolling) return;
    setDiceRolling(true);
    setStarter(null);
    const result: "A" | "T" = randomInt(2) === 0 ? "A" : "T";
    const totalFlips = 9;
    let step = 0;

    function flip() {
      setDiceFace(step % 2 === 0 ? "A" : "T");
      if (step >= totalFlips) {
        setDiceFace(result);
        setStarter(result);
        setDiceRolling(false);
        return;
      }
      step += 1;
      diceTimerRef.current = setTimeout(flip, 65 + step * 18);
    }

    flip();
  }

  function startScan() {
    if (pool.length < 2 || spinning || subSpinning) return;
    setWinner(null);
    setWinnerMinutes(null);
    setSubWinner(null);
    setSubHighlightedId(null);
    setSpinning(true);

    const winnerIdx = randomInt(pool.length);
    const totalSteps = 22 + randomInt(8);
    const startIdx = ((winnerIdx - (totalSteps % pool.length)) + pool.length) % pool.length;
    let step = 0;

    function tick() {
      const idx = (startIdx + step) % pool.length;
      setHighlightedId(pool[idx].id);

      if (step >= totalSteps) {
        const chosen = pool[winnerIdx];
        let pickedMinutes: number | null = null;
        if (chosen.min_minutes !== null) {
          const min = chosen.min_minutes;
          const max = chosen.max_minutes ?? min;
          pickedMinutes = min === max ? min : min + randomInt(max - min + 1);
        }
        setSpinning(false);
        setWinner(chosen);
        setWinnerMinutes(pickedMinutes);
        return;
      }

      step += 1;
      const progress = step / totalSteps;
      const delay = Math.round(55 + Math.pow(progress, 2.4) * 320);
      scanTimerRef.current = setTimeout(tick, delay);
    }

    tick();
  }

  function startSubScan(subs: PrivateDareSubentry[]) {
    if (subs.length === 0 || subSpinning || spinning) return;
    if (subs.length === 1) {
      setSubHighlightedId(subs[0].id);
      setSubWinner(subs[0]);
      return;
    }

    setSubWinner(null);
    setSubSpinning(true);

    const winnerIdx = randomInt(subs.length);
    const totalSteps = 16 + randomInt(6);
    const startIdx = ((winnerIdx - (totalSteps % subs.length)) + subs.length) % subs.length;
    let step = 0;

    function tick() {
      const idx = (startIdx + step) % subs.length;
      setSubHighlightedId(subs[idx].id);

      if (step >= totalSteps) {
        setSubSpinning(false);
        setSubWinner(subs[winnerIdx]);
        return;
      }

      step += 1;
      const progress = step / totalSteps;
      const delay = Math.round(50 + Math.pow(progress, 2.2) * 260);
      subScanTimerRef.current = setTimeout(tick, delay);
    }

    tick();
  }

  function handleAddDare(e: React.FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setError(null);
    const minVal = draftMinMinutes.trim() ? Number(draftMinMinutes) : null;
    const maxVal = draftMaxMinutes.trim() ? Number(draftMaxMinutes) : null;
    startTransition(async () => {
      const res = await createDare(title, draftTarget, draftCategory || null, minVal, maxVal);
      if (res.error) setError(res.error);
      else {
        setDraft("");
        setDraftMinMinutes("");
        setDraftMaxMinutes("");
      }
    });
  }

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const name = newCatName.trim();
    if (!name) return;
    setError(null);
    startTransition(async () => {
      const res = await createDareCategory(name);
      if (res.error) setError(res.error);
      else setNewCatName("");
    });
  }

  const currentHighlighted = pool.find((d) => d.id === highlightedId) ?? null;
  const activeWinnerSubs = winner ? winner.subentries.filter((s) => s.in_wheel) : [];
  const currentSubHighlighted = activeWinnerSubs.find((s) => s.id === subHighlightedId) ?? null;
  const activeRules = dareRules.filter((r) => r.active);

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-rose-500/35 bg-gradient-to-b from-[#2b0912] via-[#1c070d] to-[#120408] p-4 text-rose-50 shadow-[0_14px_40px_rgba(225,29,72,0.22)]">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-[11px] font-extrabold tracking-[0.2em] text-rose-400 uppercase">Reto o Reto</p>
        <h2 className="text-xl font-extrabold tracking-tight text-white">A ver qué tan atrevidos son…</h2>
      </div>

      {/* Selector de vista: Jugar vs Banco (crear categorías y entries) */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-rose-500/20 bg-black/30 p-1">
        <button
          type="button"
          disabled={spinning}
          onClick={() => setSubView("play")}
          className={`min-h-9 rounded-xl text-xs font-bold transition ${
            subView === "play" ? "bg-rose-600 text-white shadow-sm" : "text-rose-200/70 hover:text-white"
          }`}
        >
          Jugar
        </button>
        <button
          type="button"
          disabled={spinning}
          onClick={() => setSubView("bank")}
          className={`min-h-9 rounded-xl text-xs font-bold transition ${
            subView === "bank" ? "bg-rose-600 text-white shadow-sm" : "text-rose-200/70 hover:text-white"
          }`}
        >
          Crear y banco ({dares.length})
        </button>
      </div>

      {subView === "play" ? (
        <>
          {/* Condiciones activas durante el juego */}
          {dareRules.length > 0 && (
            <div className="flex flex-col gap-2 rounded-2xl border border-rose-500/25 bg-black/35 px-3.5 py-2.5">
              <button
                type="button"
                aria-expanded={rulesOpen}
                onClick={() => setRulesOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <span className="text-xs font-bold text-rose-100">
                  Condiciones ({activeRules.length} activa{activeRules.length === 1 ? "" : "s"})
                </span>
                <span className="flex size-6 items-center justify-center rounded-md bg-rose-950/80 text-rose-300">
                  {rulesOpen ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
                </span>
              </button>

              {!rulesOpen && activeRules.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeRules.map((rule) => (
                    <span
                      key={rule.id}
                      className="rounded-full border border-rose-400/50 bg-rose-600/35 px-2.5 py-0.5 text-[11px] font-bold text-white"
                    >
                      {rule.title}
                    </span>
                  ))}
                </div>
              )}

              {rulesOpen && (
                <div className="flex flex-wrap gap-1.5 border-t border-rose-500/15 pt-2">
                  {dareRules.map((rule) => (
                    <button
                      key={rule.id}
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          await toggleDareRule(rule.id, !rule.active);
                        })
                      }
                      className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition ${
                        rule.active
                          ? "border-rose-300 bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.45)]"
                          : "border-rose-500/20 bg-black/30 text-rose-200/60"
                      }`}
                    >
                      {rule.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Dado aleatorio: quién empieza */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/25 bg-black/35 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <span
                className={`flex size-9 items-center justify-center rounded-xl border text-sm font-extrabold transition-transform ${
                  diceRolling
                    ? "scale-110 border-rose-300 bg-rose-600 text-white"
                    : starter
                      ? "border-rose-400/60 bg-rose-600/35 text-white"
                      : "border-rose-500/30 bg-rose-950/60 text-rose-200"
                }`}
              >
                {diceRolling || starter ? diceFace : "?"}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-rose-100">
                  {diceRolling ? "Tirando dado…" : starter ? `Empieza ${starter}` : "¿Quién empieza?"}
                </span>
                <span className="text-[11px] text-rose-200/60">Dado aleatorio A o T</span>
              </div>
            </div>
            <button
              type="button"
              onClick={rollDice}
              disabled={diceRolling}
              className="min-h-9 rounded-xl border border-rose-400/40 bg-rose-600/30 px-3 text-xs font-bold text-rose-100 hover:bg-rose-600/50 disabled:opacity-50"
            >
              {diceRolling ? "…" : starter ? "Tirar otra vez" : "Tirar dado"}
            </button>
          </div>

          {/* Modalidad + Turno (A / T / Todos) */}
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={spinning}
                onClick={() => {
                  setMode("all");
                  setWinner(null);
                }}
                className={`min-h-10 rounded-xl border px-2 text-xs font-bold transition ${
                  mode === "all"
                    ? "border-rose-400 bg-rose-600 text-white"
                    : "border-rose-500/25 bg-black/30 text-rose-200/75"
                }`}
              >
                Todas las entries
              </button>
              <button
                type="button"
                disabled={spinning}
                onClick={() => {
                  setMode("categories");
                  setWinner(null);
                }}
                className={`min-h-10 rounded-xl border px-2 text-xs font-bold transition ${
                  mode === "categories"
                    ? "border-rose-400 bg-rose-600 text-white"
                    : "border-rose-500/25 bg-black/30 text-rose-200/75"
                }`}
              >
                Por categorías
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "A", label: "Para A" },
                  { id: "T", label: "Para T" },
                  { id: "all", label: "Todos" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => {
                    setPlayerFilter(item.id);
                    setWinner(null);
                  }}
                  className={`min-h-9 rounded-xl border px-2 text-xs font-bold transition ${
                    playerFilter === item.id
                      ? "border-rose-300/70 bg-rose-500/35 text-white"
                      : "border-rose-500/20 bg-black/25 text-rose-200/70"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {mode === "categories" && (
              <div className="flex flex-wrap gap-1.5 rounded-2xl border border-rose-500/20 bg-black/25 p-2.5">
                {dareCategories.length === 0 ? (
                  <p className="text-xs text-rose-200/65">
                    No hay categorías todavía. Créalas en la pestaña Crear y banco.
                  </p>
                ) : (
                  dareCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={spinning || pending}
                      onClick={() =>
                        startTransition(async () => {
                          setWinner(null);
                          await toggleDareCategoryWheel(cat.id, !cat.in_wheel);
                        })
                      }
                      className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition ${
                        cat.in_wheel
                          ? "border-rose-400 bg-rose-600/45 text-white"
                          : "border-rose-500/20 bg-black/30 text-rose-200/50"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))
                )}
              </div>
            )}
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
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="rounded-full bg-rose-600/35 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-rose-200 uppercase">
                      Reto elegido
                    </span>
                    <span className="rounded-full border border-rose-400/35 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                      {TARGET_LABEL[winner.for_who]}
                    </span>
                    {winnerMinutes !== null && (
                      <span className="rounded-full border border-rose-300/50 bg-rose-500/30 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                        {winnerMinutes} {winnerMinutes === 1 ? "minuto" : "minutos"}
                      </span>
                    )}
                  </div>
                  <p className="text-lg leading-snug font-extrabold text-white break-words">{winner.title}</p>
                </>
              ) : spinning && currentHighlighted ? (
                <>
                  <span className="text-[11px] font-bold tracking-wider text-rose-300/80 uppercase">Eligiendo…</span>
                  <p className="text-lg leading-snug font-extrabold text-rose-100 break-words">
                    {currentHighlighted.title}
                  </p>
                </>
              ) : (
                <p className="text-sm text-rose-200/75">
                  {pool.length < 2
                    ? "Se necesitan al menos 2 retos elegibles para girar."
                    : `${pool.length} retos listos. Toca el botón y atrévanse.`}
                </p>
              )}
            </div>

            {pool.length > 0 && (
              <div className="relative mt-3 flex flex-wrap justify-center gap-1.5">
                {pool.map((dare) => {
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
              disabled={pool.length < 2 || spinning || subSpinning}
              className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-rose-600 px-4 text-sm font-extrabold text-white shadow-[0_8px_24px_rgba(225,29,72,0.4)] transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {spinning ? "Recorriendo retos…" : "Girar Reto o Reto"}
            </button>

            {winner && !spinning && activeWinnerSubs.length > 0 && (
              <div className="flex flex-col gap-2.5 rounded-2xl border border-rose-400/35 bg-black/45 p-3.5 text-center">
                <p className="text-[11px] font-extrabold tracking-wider text-rose-300 uppercase">
                  ¿Dónde / cómo? ({activeWinnerSubs.length})
                </p>

                {subWinner ? (
                  <p className="text-base font-extrabold text-white break-words">{subWinner.title}</p>
                ) : subSpinning && currentSubHighlighted ? (
                  <p className="text-base font-extrabold text-rose-200 break-words">{currentSubHighlighted.title}</p>
                ) : (
                  <p className="text-xs text-rose-200/75">Gira para elegir el detalle de &ldquo;{winner.title}&rdquo;</p>
                )}

                <div className="flex flex-wrap justify-center gap-1.5">
                  {activeWinnerSubs.map((sub) => {
                    const isLit = sub.id === subHighlightedId;
                    return (
                      <span
                        key={sub.id}
                        className={`max-w-full truncate rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-all duration-75 ${
                          isLit
                            ? "scale-105 border-rose-300 bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.75)]"
                            : "border-rose-500/20 bg-rose-950/50 text-rose-200/70"
                        }`}
                      >
                        {sub.title}
                      </span>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={subSpinning}
                  onClick={() => startSubScan(activeWinnerSubs)}
                  className="min-h-10 w-full rounded-xl border border-rose-400/45 bg-rose-600/45 px-3 text-xs font-extrabold text-white hover:bg-rose-600/70 disabled:opacity-50"
                >
                  {subSpinning ? "Eligiendo…" : subWinner ? "Girar otra vez" : "Girar sub-ruleta"}
                </button>
              </div>
            )}

            {winner && !spinning && (
              <button
                type="button"
                disabled={pending || subSpinning}
                onClick={() =>
                  startTransition(async () => {
                    await toggleDareWheel(winner.id, false);
                    setWinner(null);
                    setSubWinner(null);
                    setHighlightedId(null);
                    setSubHighlightedId(null);
                  })
                }
                className="mx-auto min-h-9 rounded-full border border-rose-400/35 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-950/60"
              >
                Quitar este reto de la ruleta
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Categorías de reto (colapsable) */}
          <div className="flex flex-col rounded-2xl border border-rose-500/20 bg-black/30 p-3">
            <button
              type="button"
              aria-expanded={catsOpen}
              onClick={() => setCatsOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <span className="text-xs font-bold tracking-wider text-rose-300 uppercase">
                Categorías ({dareCategories.length})
              </span>
              <span className="flex size-7 items-center justify-center rounded-lg bg-rose-950/80 text-rose-200">
                {catsOpen ? <ChevronDownIcon size={14} /> : <PlusIcon size={14} />}
              </span>
            </button>

            {catsOpen && (
              <div className="mt-2.5 flex flex-col gap-2.5 border-t border-rose-500/15 pt-2.5">
                <form onSubmit={handleAddCategory} className="flex gap-2">
                  <label htmlFor="new-dare-cat" className="sr-only">
                    Nueva categoría de reto
                  </label>
                  <input
                    id="new-dare-cat"
                    type="text"
                    maxLength={80}
                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-rose-500/25 bg-black/40 px-3 text-xs text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Nueva categoría de reto…"
                  />
                  <button
                    type="submit"
                    disabled={pending || !newCatName.trim()}
                    className="min-h-10 shrink-0 rounded-xl border border-rose-400/35 bg-rose-600/45 px-3.5 text-xs font-bold text-white disabled:opacity-45"
                  >
                    Crear
                  </button>
                </form>

                {dareCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {dareCategories.map((cat) =>
                      editingCatId === cat.id ? (
                        <form
                          key={cat.id}
                          onSubmit={(e) => {
                            e.preventDefault();
                            const next = editingCatName.trim();
                            if (!next) return;
                            startTransition(async () => {
                              const res = await renameDareCategory(cat.id, next);
                              if (res.error) setError(res.error);
                              else setEditingCatId(null);
                            });
                          }}
                          className="flex w-full items-center gap-1.5"
                        >
                          <input
                            type="text"
                            maxLength={80}
                            className="min-h-8 min-w-0 flex-1 rounded-xl border border-rose-400/50 bg-black/50 px-2.5 text-xs text-white focus:outline-none"
                            value={editingCatName}
                            onChange={(e) => setEditingCatName(e.target.value)}
                            autoFocus
                          />
                          <button
                            type="submit"
                            disabled={pending}
                            className="min-h-8 rounded-xl bg-rose-600 px-2.5 text-xs font-bold text-white"
                          >
                            OK
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="min-h-8 rounded-xl border border-rose-500/30 px-2.5 text-xs font-semibold text-rose-200"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <span
                          key={cat.id}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-950/50 py-0.5 pr-1 pl-2.5 text-xs font-semibold text-rose-100"
                        >
                          <span>{cat.name}</span>
                          <button
                            type="button"
                            aria-label={`Rename category ${cat.name}`}
                            disabled={pending}
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditingCatName(cat.name);
                            }}
                            className="flex size-5 items-center justify-center rounded-full text-rose-300/75 hover:bg-rose-900"
                          >
                            <PencilIcon size={11} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete category ${cat.name}`}
                            disabled={pending}
                            onClick={() =>
                              startTransition(async () => {
                                await deleteDareCategory(cat.id);
                              })
                            }
                            className="flex size-5 items-center justify-center rounded-full text-rose-300/75 hover:bg-rose-900"
                          >
                            <CloseIcon size={11} />
                          </button>
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Agregar reto */}
          <form onSubmit={handleAddDare} className="flex flex-col gap-2.5 rounded-2xl border border-rose-500/20 bg-black/30 p-3">
            <p className="text-xs font-bold tracking-wider text-rose-300 uppercase">Nuevo reto</p>
            <div className="flex gap-2">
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
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Quién puede hacer este reto"
                value={draftTarget}
                onChange={(e) => setDraftTarget(e.target.value as DareTarget)}
                className="h-13 rounded-xl border border-rose-500/25 bg-black/40 px-3 text-sm font-semibold text-rose-100 focus:border-rose-400 focus:outline-none"
              >
                <option value="both">Ambos (A y T)</option>
                <option value="A">Solo A</option>
                <option value="T">Solo T</option>
              </select>

              {dareCategories.length > 0 && (
                <select
                  aria-label="Categoría del reto"
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                  className="h-13 min-w-0 flex-1 rounded-xl border border-rose-500/25 bg-black/40 px-3 text-sm font-semibold text-rose-100 focus:border-rose-400 focus:outline-none"
                >
                  <option value="">Sin categoría</option>
                  {dareCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-rose-200/75">Tiempo (min, opcional):</span>
              <input
                type="number"
                min={1}
                max={240}
                inputMode="numeric"
                aria-label="Minutos mínimos"
                value={draftMinMinutes}
                onChange={(e) => setDraftMinMinutes(e.target.value)}
                placeholder="Min"
                className="min-h-10 w-20 rounded-xl border border-rose-500/25 bg-black/40 px-2.5 text-center text-xs font-semibold text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
              />
              <span className="text-xs text-rose-200/50">a</span>
              <input
                type="number"
                min={1}
                max={240}
                inputMode="numeric"
                aria-label="Minutos máximos"
                value={draftMaxMinutes}
                onChange={(e) => setDraftMaxMinutes(e.target.value)}
                placeholder="Max"
                className="min-h-10 w-20 rounded-xl border border-rose-500/25 bg-black/40 px-2.5 text-center text-xs font-semibold text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
              />
            </div>
          </form>

          {error && (
            <p role="alert" className="text-xs font-bold text-rose-300">
              {error}
            </p>
          )}

          {/* Condiciones durante el juego */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-rose-500/20 bg-black/30 p-3">
            <p className="text-xs font-bold tracking-wider text-rose-300 uppercase">Condiciones de juego</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const title = newRuleName.trim();
                if (!title) return;
                setError(null);
                startTransition(async () => {
                  const res = await createDareRule(title);
                  if (res.error) setError(res.error);
                  else setNewRuleName("");
                });
              }}
              className="flex gap-2"
            >
              <label htmlFor="new-dare-rule" className="sr-only">
                Nueva condición
              </label>
              <input
                id="new-dare-rule"
                type="text"
                maxLength={200}
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-rose-500/25 bg-black/40 px-3 text-xs text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
                value={newRuleName}
                onChange={(e) => setNewRuleName(e.target.value)}
                placeholder="Ej. Jugar sin hablar por 2 turnos…"
              />
              <button
                type="submit"
                disabled={pending || !newRuleName.trim()}
                className="min-h-10 shrink-0 rounded-xl border border-rose-400/35 bg-rose-600/45 px-3.5 text-xs font-bold text-white disabled:opacity-45"
              >
                Agregar
              </button>
            </form>

            {dareRules.length > 0 && (
              <div className="flex flex-col divide-y divide-rose-500/15">
                {dareRules.map((rule) => (
                  <div key={rule.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 flex-1 text-xs font-medium text-rose-50 break-words">{rule.title}</span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await toggleDareRule(rule.id, !rule.active);
                          })
                        }
                        className={`min-h-8 rounded-full border px-2.5 text-[10px] font-bold ${
                          rule.active
                            ? "border-rose-300 bg-rose-600 text-white"
                            : "border-rose-500/20 text-rose-300/60"
                        }`}
                      >
                        {rule.active ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete condition ${rule.title}`}
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await deleteDareRule(rule.id);
                          })
                        }
                        className="flex size-8 items-center justify-center rounded-lg text-rose-300/70 hover:bg-rose-950 hover:text-rose-200"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Lista de retos */}
          <div className="flex flex-col rounded-2xl border border-rose-500/20 bg-black/30 p-3">
            <p className="mb-2 text-xs font-bold tracking-wider text-rose-300 uppercase">
              Retos guardados ({dares.length}{inactiveCount > 0 ? ` · ${inactiveCount} off` : ""})
            </p>

            <div className="flex flex-col divide-y divide-rose-500/15">
              {dares.length === 0 ? (
                <p className="py-2 text-xs text-rose-200/60">Todavía no hay retos en el banco.</p>
              ) : (
                dares.map((dare) => {
                  const subsOpen = openSubsDareId === dare.id;
                  return (
                    <div key={dare.id} className="flex flex-col gap-2 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-rose-50 break-words">{dare.title}</p>
                          <p className="text-[10px] text-rose-300/65">
                            {dare.category_id && categoryNameById.get(dare.category_id)
                              ? `${categoryNameById.get(dare.category_id)} · `
                              : ""}
                            {dare.min_minutes !== null
                              ? dare.max_minutes && dare.max_minutes !== dare.min_minutes
                                ? `${dare.min_minutes}–${dare.max_minutes} min · `
                                : `${dare.min_minutes} min · `
                              : ""}
                            {dare.subentries.length > 0
                              ? `${dare.subentries.length} sub-entrada${dare.subentries.length === 1 ? "" : "s"}`
                              : "Sin sub-entradas"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenSubsDareId(subsOpen ? null : dare.id);
                              setSubDraft("");
                            }}
                            className={`min-h-8 rounded-full border px-2 text-[10px] font-bold ${
                              subsOpen
                                ? "border-rose-300 bg-rose-600/50 text-white"
                                : "border-rose-500/25 bg-black/30 text-rose-200"
                            }`}
                          >
                            Sub ({dare.subentries.length})
                          </button>
                          <button
                            type="button"
                            disabled={pending}
                            title="Cambiar A / T / Ambos"
                            onClick={() =>
                              startTransition(async () => {
                                await updateDareTarget(dare.id, NEXT_TARGET[dare.for_who]);
                              })
                            }
                            className="min-h-8 rounded-full border border-rose-400/35 bg-rose-950/70 px-2 text-[10px] font-bold text-rose-100"
                          >
                            {TARGET_LABEL[dare.for_who]}
                          </button>
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() =>
                              startTransition(async () => {
                                await toggleDareWheel(dare.id, !dare.in_wheel);
                              })
                            }
                            className={`min-h-8 rounded-full border px-2 text-[10px] font-bold ${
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
                            disabled={pending}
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

                      {subsOpen && (
                        <div className="flex flex-col gap-2 rounded-xl border border-rose-500/20 bg-black/35 p-2.5">
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const title = subDraft.trim();
                              if (!title) return;
                              startTransition(async () => {
                                const res = await createDareSubentry(dare.id, title);
                                if (res.error) setError(res.error);
                                else setSubDraft("");
                              });
                            }}
                            className="flex gap-1.5"
                          >
                            <input
                              type="text"
                              maxLength={160}
                              value={subDraft}
                              onChange={(e) => setSubDraft(e.target.value)}
                              placeholder="Sub-entrada (ej. En el cuello)…"
                              className="min-h-9 min-w-0 flex-1 rounded-lg border border-rose-500/25 bg-black/45 px-2.5 text-xs text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={pending || !subDraft.trim()}
                              className="min-h-9 shrink-0 rounded-lg bg-rose-600/80 px-2.5 text-xs font-bold text-white disabled:opacity-45"
                            >
                              +
                            </button>
                          </form>

                          {dare.subentries.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {dare.subentries.map((sub) => (
                                <span
                                  key={sub.id}
                                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-950/60 py-0.5 pr-1 pl-2.5 text-[11px] font-semibold text-rose-100"
                                >
                                  <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() =>
                                      startTransition(async () => {
                                        await toggleDareSubentryWheel(sub.id, !sub.in_wheel);
                                      })
                                    }
                                    className={sub.in_wheel ? "text-white" : "text-rose-300/45 line-through"}
                                  >
                                    {sub.title}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete sub-entry ${sub.title}`}
                                    disabled={pending}
                                    onClick={() =>
                                      startTransition(async () => {
                                        await deleteDareSubentry(sub.id);
                                      })
                                    }
                                    className="flex size-4 items-center justify-center rounded-full text-rose-300/75 hover:bg-rose-900"
                                  >
                                    <CloseIcon size={10} />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
