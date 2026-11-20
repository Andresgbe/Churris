"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { readThemePref, setThemePref, subscribeTheme, type ThemePref } from "@/lib/theme";
import { CloseIcon } from "@/components/icons";
import { addNickname, deleteNickname } from "./actions";

export function NicknamesEditor({ nicknames }: { nicknames: { id: string; nickname: string }[] }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2.5">
      {nicknames.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {nicknames.map((n) => (
            <li key={n.id} className="flex items-center gap-0.5 rounded-full bg-sky py-0.5 pr-0.5 pl-3 text-sm font-semibold">
              {n.nickname}
              <button
                type="button"
                disabled={pending}
                aria-label={`Remove ${n.nickname}`}
                onClick={() =>
                  startTransition(async () => {
                    const res = await deleteNickname(n.id);
                    setError(res.error ?? null);
                  })
                }
                className="icon-btn size-8 rounded-full text-ink-soft"
              >
                <CloseIcon size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          startTransition(async () => {
            const res = await addNickname(draft);
            if (res.error) setError(res.error);
            else {
              setDraft("");
              setError(null);
            }
          });
        }}
      >
        <label htmlFor="new-nickname" className="sr-only">
          New nickname
        </label>
        <input
          id="new-nickname"
          className="input min-w-0 flex-1"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          maxLength={40}
          placeholder="Add a nickname"
        />
        <button type="submit" disabled={pending || !draft.trim()} className="btn-secondary min-h-12 shrink-0 border border-line-strong">
          Add
        </button>
      </form>
      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const OPTIONS: { value: ThemePref; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function ThemePicker() {
  // En el servidor no hay localStorage: se muestra "system" hasta hidratar.
  const pref = useSyncExternalStore(subscribeTheme, readThemePref, () => "system" as ThemePref);
  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-3 gap-2">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={pref === o.value}
          onClick={() => setThemePref(o.value)}
          className="toggle"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
