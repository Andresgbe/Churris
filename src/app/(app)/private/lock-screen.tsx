"use client";

import { useState, useTransition } from "react";
import { LockIcon } from "@/components/icons";
import { setupPasscode, unlockVault } from "./actions";

export function LockScreen({ hasPasscode }: { hasPasscode: boolean }) {
  const [passcode, setPasscode] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = hasPasscode ? await unlockVault(passcode) : await setupPasscode(passcode, confirm);
      if (res.error) setError(res.error);
    });
  }

  return (
    <section className="card flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky">
          <LockIcon size={22} />
        </span>
        <div className="flex flex-col">
          <h2 className="text-base font-bold">{hasPasscode ? "Locked" : "Create a passcode"}</h2>
          <p className="text-sm text-muted">
            {hasPasscode
              ? "Enter your passcode to open your private list."
              : "Set a passcode to protect your nigories and wheel."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="field">
          <span>Passcode</span>
          <input
            type="password"
            readOnly={hasPasscode}
            inputMode={hasPasscode ? "none" : "text"}
            tabIndex={hasPasscode ? -1 : undefined}
            autoComplete={hasPasscode ? "off" : "new-password"}
            className={`input ${hasPasscode ? "pointer-events-none select-none tracking-[0.35em]" : ""}`}
            value={passcode}
            onChange={(e) => {
              if (!hasPasscode) setPasscode(e.target.value);
            }}
            placeholder={hasPasscode ? "Use keypad below…" : "At least 4 characters"}
            required
          />
        </label>

        {!hasPasscode && (
          <label className="field">
            <span>Confirm passcode</span>
            <input
              type="password"
              inputMode="text"
              autoComplete="new-password"
              className="input"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat passcode"
              required
            />
          </label>
        )}

        {error && (
          <p role="alert" className="text-[13px] font-bold text-danger">
            {error}
          </p>
        )}

        <button type="submit" disabled={pending} className="btn-primary min-h-11 text-sm">
          {pending ? "Checking…" : hasPasscode ? "Unlock" : "Save & unlock"}
        </button>
      </form>

      {hasPasscode && (
        <div className="grid grid-cols-3 gap-2 pt-1" role="group" aria-label="Passcode keypad">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={pending}
              onClick={() => {
                setError(null);
                setPasscode((prev) => (prev.length < 64 ? prev + digit : prev));
              }}
              className="btn-secondary min-h-13 text-lg font-extrabold"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={pending || passcode.length === 0}
            onClick={() => {
              setError(null);
              setPasscode("");
            }}
            className="btn-secondary min-h-13 text-xs font-bold text-muted"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setError(null);
              setPasscode((prev) => (prev.length < 64 ? `${prev}0` : prev));
            }}
            className="btn-secondary min-h-13 text-lg font-extrabold"
          >
            0
          </button>
          <button
            type="button"
            aria-label="Delete last digit"
            disabled={pending || passcode.length === 0}
            onClick={() => {
              setError(null);
              setPasscode((prev) => prev.slice(0, -1));
            }}
            className="btn-secondary min-h-13 text-base font-bold"
          >
            ⌫
          </button>
        </div>
      )}
    </section>
  );
}
