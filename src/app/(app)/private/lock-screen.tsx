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
              : "Set a passcode to protect your private categories and wheel."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="field">
          <span>Passcode</span>
          <input
            type="password"
            inputMode="text"
            autoComplete={hasPasscode ? "current-password" : "new-password"}
            className="input"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder={hasPasscode ? "Enter passcode…" : "At least 4 characters"}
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
    </section>
  );
}
