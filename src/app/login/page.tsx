"use client";

import { useActionState } from "react";
import Image from "next/image";
import { login, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <main className="pt-safe pb-safe flex flex-1 items-center justify-center px-5 py-10">
      <form action={action} className="card flex w-full max-w-sm flex-col gap-4 p-6">
        <div className="flex flex-col items-center gap-1 pb-1 text-center">
          <Image src="/logo.png" alt="" width={96} height={96} priority className="rounded-2xl" />
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">Churris</h1>
          <p className="text-sm text-muted">Our little corner</p>
        </div>

        <label className="field">
          Email
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        <label className="field">
          Password
          <input name="password" type="password" required autoComplete="current-password" className="input" />
        </label>

        {state.error && (
          <p role="alert" className="text-[13px] font-bold text-danger">
            {state.error}
          </p>
        )}

        <button disabled={pending} className="btn-primary w-full">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
