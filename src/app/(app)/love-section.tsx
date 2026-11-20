"use client";

import { useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { HeartIcon } from "@/components/icons";
import { postNote, setLoveLevel } from "./love-actions";

export type Note = { message: string; created_at: string };
export type MeterRow = { member: string; day: string; level: number };

const LABELS = ["", "A little", "Okay", "Loved", "Very loved", "Completely loved"];

const noop = () => () => {};
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function noteDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/**
 * La fecha de hoy y las horas dependen de la zona del teléfono, así que solo se calculan en el
 * navegador; en el servidor estos valores son null (evita errores de hidratación).
 */
function useClientValue<T>(get: () => T): T | null {
  return useSyncExternalStore(noop, get, () => null);
}

export function LoveSection({
  me,
  partner,
  partnerNote,
  myNote,
  meter,
}: {
  me: { email: string; name: string };
  partner: { email: string; name: string } | null;
  partnerNote: Note | null;
  myNote: Note | null;
  meter: MeterRow[];
}) {
  const today = useClientValue(todayISO);
  const myLevel = meter.find((r) => r.member === me.email && r.day === today)?.level ?? 0;
  const partnerLevel = partner ? (meter.find((r) => r.member === partner.email && r.day === today)?.level ?? 0) : 0;

  return (
    <div className="flex flex-col gap-3">
      <NoteCard partner={partner} partnerNote={partnerNote} myNote={myNote} />
      <MeterCard
        today={today}
        level={myLevel}
        partnerName={partner?.name ?? null}
        partnerLevel={partnerLevel}
        ready={today !== null}
      />
    </div>
  );
}

function NoteCard({
  partner,
  partnerNote,
  myNote,
}: {
  partner: { name: string } | null;
  partnerNote: Note | null;
  myNote: Note | null;
}) {
  const isClient = useClientValue(() => true);
  const partnerName = partner?.name ?? "your churri";

  return (
    <section aria-labelledby="note-title" className="card flex flex-col gap-3 p-4">
      <h2 id="note-title" className="eyebrow">
        A note for you
      </h2>
      {partnerNote ? (
        <figure className="flex flex-col gap-2">
          <blockquote className="text-[17px] leading-relaxed font-semibold whitespace-pre-wrap">
            “{partnerNote.message}”
          </blockquote>
          <figcaption className="text-[13px] text-muted">
            {partnerName}
            {isClient && <> · {noteDate(partnerNote.created_at)}</>}
          </figcaption>
        </figure>
      ) : (
        <p className="text-[15px] text-muted">{partnerName} hasn&apos;t left you a note yet.</p>
      )}

      {myNote && (
        <p className="rounded-xl bg-background px-3 py-2 text-[13px] text-muted">
          <span className="font-semibold text-ink-soft">Your last note:</span> {myNote.message}
          {isClient && <> · {noteDate(myNote.created_at)}</>}
        </p>
      )}

      <NoteForm partnerName={partnerName} />
    </section>
  );
}

/** Escribir directo en la tarjeta: el botón de enviar aparece cuando hay texto. */
function NoteForm({ partnerName }: { partnerName: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const hasText = message.trim().length > 0;

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!hasText) return;
        startTransition(async () => {
          const res = await postNote(message);
          if (res.error) setError(res.error);
          else setMessage("");
        });
      }}
    >
      <label htmlFor="note-message" className="sr-only">
        Write a note for {partnerName}
      </label>
      <textarea
        id="note-message"
        className="input resize-none leading-snug"
        rows={hasText ? 3 : 1}
        value={message}
        onChange={(e) => {
          setMessage(e.target.value);
          setError(null);
        }}
        maxLength={280}
        placeholder={`Write a note for ${partnerName}…`}
      />
      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}
      {hasText && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted">{message.length}/280</span>
          <button type="submit" disabled={pending} className="btn-primary min-h-11 text-sm">
            {pending ? "Sending…" : "Send"}
          </button>
        </div>
      )}
    </form>
  );
}

function MeterCard({
  today,
  level,
  partnerName,
  partnerLevel,
  ready,
}: {
  today: string | null;
  level: number;
  partnerName: string | null;
  partnerLevel: number;
  ready: boolean;
}) {
  const [optimistic, setOptimistic] = useOptimistic(level);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function pick(value: number) {
    if (!today) return;
    setError(null);
    startTransition(async () => {
      setOptimistic(value);
      const res = await setLoveLevel(today, value);
      if (res.error) setError(res.error);
    });
  }

  return (
    <section aria-labelledby="meter-title" className="card flex flex-col gap-3 p-4">
      <h2 id="meter-title" className="text-[15px] leading-snug font-bold">
        How loved do you feel today by your churri?
      </h2>
      <div role="radiogroup" aria-labelledby="meter-title" className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={optimistic === v}
            aria-label={`${v} of 5: ${LABELS[v]}`}
            disabled={!ready}
            onClick={() => pick(v)}
            className="icon-btn size-12 text-heart"
          >
            <HeartIcon size={30} strokeWidth={1.8} filled={v <= optimistic} />
          </button>
        ))}
      </div>
      <p className="text-sm font-semibold text-ink-soft" aria-live="polite">
        {optimistic ? LABELS[optimistic] : "Tap a heart"}
      </p>
      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}
      {partnerName && ready && (
        <p className="flex items-center gap-2 border-t border-divider pt-3 text-[13px] text-muted">
          <span>{partnerName} today:</span>
          {partnerLevel ? (
            <>
              <span className="flex text-heart" aria-label={`${partnerLevel} of 5`}>
                {[1, 2, 3, 4, 5].map((v) => (
                  <HeartIcon key={v} size={16} filled={v <= partnerLevel} />
                ))}
              </span>
              <span>{LABELS[partnerLevel]}</span>
            </>
          ) : (
            <span>hasn&apos;t answered yet</span>
          )}
        </p>
      )}
    </section>
  );
}
