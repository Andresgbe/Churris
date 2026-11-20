"use client";

import { useId, useState, useTransition } from "react";
import type { Debt, Expense, Member } from "@/lib/types";
import { DebtsSection } from "./debts";
import { computeBalance, owedShare } from "@/lib/finance";
import { formatMoney, parseAmount } from "@/lib/format";
import { Fab } from "@/components/app-shell";
import { Sheet } from "@/components/sheet";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { addExpense, deleteExpense, settleUp } from "./actions";

export function FinanceView({
  expenses,
  debts,
  members,
  viewerEmail,
}: {
  expenses: Expense[];
  debts: Debt[];
  members: Member[];
  viewerEmail: string;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const balance = computeBalance(expenses, members);
  const nameOf = (email: string) => members.find((m) => m.email === email)?.name ?? "Someone";
  const otherOf = (email: string) => members.find((m) => m.email !== email)?.name ?? "the other";
  const paidTotal = (email: string) =>
    expenses.filter((e) => e.kind === "expense" && e.paid_by === email).reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Balance" className="flex flex-col gap-3.5 rounded-[22px] bg-sky p-5">
        <span className="eyebrow text-ink-soft">Balance</span>
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-ink-soft">
            {balance.even ? "You two are" : `${balance.debtor.name} owes ${balance.creditor.name}`}
          </span>
          <span className="text-[44px] leading-none font-extrabold tracking-[-0.03em]">
            {balance.even ? "All square" : formatMoney(balance.amount)}
          </span>
        </div>
        {error && (
          <p role="alert" className="text-[13px] font-bold text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={balance.even || pending}
          onClick={() => {
            if (balance.even) return;
            const ok = confirm(
              `Record that ${balance.debtor.name} paid ${balance.creditor.name} ${formatMoney(balance.amount)}?`,
            );
            if (!ok) return;
            startTransition(async () => {
              const res = await settleUp();
              setError(res.error ?? null);
            });
          }}
          className="btn-primary min-h-11 self-start px-4.5 text-sm"
        >
          {balance.even ? "Nothing to settle" : pending ? "Settling…" : "Settle up"}
        </button>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        {members.map((m) => (
          <div key={m.email} className="card flex flex-col gap-1 p-3.5">
            <span className="text-[13px] text-muted">{m.name} paid</span>
            <span className="text-[21px] font-extrabold tracking-tight">{formatMoney(paidTotal(m.email))}</span>
          </div>
        ))}
      </div>

      <DebtsSection debts={debts} members={members} viewerEmail={viewerEmail} />

      <section aria-labelledby="history" className="flex flex-col gap-2.5">
        <h2 id="history" className="eyebrow">
          History
        </h2>
        {expenses.length === 0 ? (
          <p className="card px-4 py-8 text-center text-[15px] text-muted">
            No expenses yet. Add the first one with the button below.
          </p>
        ) : (
          <ul className="card overflow-hidden">
            {expenses.map((e, i) => (
              <ExpenseRow
                key={e.id}
                expense={e}
                first={i === 0}
                payer={nameOf(e.paid_by)}
                other={otherOf(e.paid_by)}
              />
            ))}
          </ul>
        )}
      </section>

      <Fab onClick={() => setFormOpen(true)}>
        <PlusIcon size={20} />
        Add expense
      </Fab>

      <Sheet open={formOpen} onClose={() => setFormOpen(false)} title="New expense">
        {formOpen && <ExpenseForm members={members} viewerEmail={viewerEmail} onDone={() => setFormOpen(false)} />}
      </Sheet>
    </div>
  );
}

function ExpenseRow({
  expense: e,
  first,
  payer,
  other,
}: {
  expense: Expense;
  first: boolean;
  payer: string;
  other: string;
}) {
  const [pending, startTransition] = useTransition();
  const settle = e.kind === "settle";
  const date = new Date(e.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <li className={`flex items-center gap-3 py-3.5 pr-2 pl-4 ${first ? "" : "border-t border-divider"} ${pending ? "opacity-50" : ""}`}>
      <span
        aria-hidden="true"
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-[15px] font-extrabold ${
          settle ? "bg-mint" : "bg-tile"
        }`}
      >
        {settle ? "✓" : payer.charAt(0)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] font-bold">{e.description}</span>
        <span className="text-[13px] text-muted">
          {settle
            ? `${payer} paid ${other} back`
            : `${payer} paid ${formatMoney(e.amount)} · ${e.split === "half" ? "split 50/50" : "owed in full"}`}
          {" · "}
          <span suppressHydrationWarning>{date}</span>
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="text-[15px] font-extrabold">{formatMoney(owedShare(e))}</span>
        <span className="text-xs text-muted">{settle ? "Settled" : `${other} owes`}</span>
      </div>
      <button
        type="button"
        disabled={pending}
        aria-label={`Delete ${e.description}`}
        onClick={() => {
          if (!confirm(`Delete "${e.description}"?`)) return;
          startTransition(async () => {
            const res = await deleteExpense(e.id);
            if (res.error) alert(res.error);
          });
        }}
        className="icon-btn shrink-0 text-muted"
      >
        <TrashIcon size={17} />
      </button>
    </li>
  );
}

function ExpenseForm({
  members,
  viewerEmail,
  onDone,
}: {
  members: Member[];
  viewerEmail: string;
  onDone: () => void;
}) {
  const ids = useId();
  const [description, setDescription] = useState("");
  const [amountRaw, setAmountRaw] = useState("");
  const [paidBy, setPaidBy] = useState(members.find((m) => m.email === viewerEmail)?.email ?? members[0].email);
  const [split, setSplit] = useState<"half" | "full">("half");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const amount = amountRaw.trim() ? parseAmount(amountRaw) : null;
  const payer = members.find((m) => m.email === paidBy)?.name ?? "";
  const other = members.find((m) => m.email !== paidBy)?.name ?? "";
  const preview =
    amount && amount > 0
      ? `${other} will owe ${payer} ${formatMoney(split === "half" ? amount / 2 : amount)}.`
      : "Enter an amount to see who owes what.";

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!description.trim()) return setError("Add what it was for.");
    if (!amount || amount <= 0) return setError("Check the amount.");
    setError(null);
    startTransition(async () => {
      const res = await addExpense({ description, amount, paidBy, split });
      if (res.error) setError(res.error);
      else onDone();
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
      <label className="field">
        What was it for?
        <input
          className="input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={120}
          placeholder="E.g. Dinner, groceries, tickets"
          required
        />
      </label>

      <label className="field">
        Amount
        <input
          className="input min-h-13 text-[22px] font-extrabold"
          value={amountRaw}
          onChange={(e) => setAmountRaw(e.target.value)}
          inputMode="decimal"
          placeholder="0"
          required
        />
      </label>

      <div role="group" aria-labelledby={`${ids}-paid`} className="flex flex-col gap-1.5">
        <span id={`${ids}-paid`} className="text-[13px] font-bold">
          Who paid?
        </span>
        <div className="grid grid-cols-2 gap-2">
          {members.map((m) => (
            <button
              key={m.email}
              type="button"
              aria-pressed={paidBy === m.email}
              onClick={() => setPaidBy(m.email)}
              className="toggle"
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-labelledby={`${ids}-split`} className="flex flex-col gap-1.5">
        <span id={`${ids}-split`} className="text-[13px] font-bold">
          How do we split it?
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={split === "half"} onClick={() => setSplit("half")} className="toggle">
            Split 50/50
          </button>
          <button type="button" aria-pressed={split === "full"} onClick={() => setSplit("full")} className="toggle">
            Owed in full
          </button>
        </div>
      </div>

      <p className="rounded-xl bg-background px-3.5 py-3 text-sm text-ink-soft">{preview}</p>

      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
