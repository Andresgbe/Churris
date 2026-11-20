"use client";

import { useId, useState, useTransition } from "react";
import type { Member, Plan } from "@/lib/types";
import { savePlan } from "./actions";

export function PlanForm({
  plan,
  members,
  viewerEmail,
  onDone,
}: {
  plan: Plan | null;
  members: Member[];
  viewerEmail: string;
  /** Recibe la pestaña donde quedó el plan, para mostrarla. */
  onDone: (tab: "idea" | "scheduled" | "done" | null) => void;
}) {
  const ids = useId();
  const [title, setTitle] = useState(plan?.title ?? "");
  const [date, setDate] = useState(plan?.plan_date ?? "");
  const [place, setPlace] = useState(plan?.place ?? "");
  const [notes, setNotes] = useState(plan?.notes ?? "");
  const [suggestedBy, setSuggestedBy] = useState<string | null>(
    plan ? plan.suggested_by : (members.find((m) => m.email === viewerEmail)?.email ?? null),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return setError("Give the plan a name.");
    setError(null);
    startTransition(async () => {
      const res = await savePlan(plan?.id ?? null, {
        title,
        date: date || null,
        place,
        notes,
        suggestedBy,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      onDone(plan?.done ? "done" : date ? "scheduled" : "idea");
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
      <label className="field">
        What do you want to do?
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="E.g. Picnic in the park"
          required
        />
      </label>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="field">
          When (optional)
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          Where
          <input
            className="input"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            maxLength={120}
            placeholder="Place"
          />
        </label>
      </div>
      {date && (
        <button type="button" onClick={() => setDate("")} className="-mt-1.5 self-start text-[13px] font-semibold text-muted underline underline-offset-2">
          Remove the date
        </button>
      )}

      <label className="field">
        Notes
        <textarea
          className="input resize-none leading-snug"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={2000}
          placeholder="What to bring, budget, ideas…"
        />
      </label>

      <div role="group" aria-labelledby={`${ids}-who`} className="flex flex-col gap-1.5">
        <span id={`${ids}-who`} className="text-[13px] font-bold">
          Suggested by
        </span>
        <div className="grid grid-cols-2 gap-2">
          {members.map((m) => (
            <button
              key={m.email}
              type="button"
              aria-pressed={suggestedBy === m.email}
              onClick={() => setSuggestedBy(m.email)}
              className="toggle"
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      <p className="text-[13px] text-muted">No date means it stays in Ideas until you pick one.</p>

      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save plan"}
      </button>
    </form>
  );
}
