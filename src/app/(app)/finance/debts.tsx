"use client";

import { useId, useState, useTransition } from "react";
import type { Debt, Member } from "@/lib/types";
import { dateFromISO, formatMoney, parseAmount } from "@/lib/format";
import { Sheet } from "@/components/sheet";
import { CheckIcon, ChevronRightIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { addDebt, addDebtPayment, deleteDebt, deleteDebtPayment } from "./actions";

function paidOf(debt: Debt) {
  return Math.round(debt.payments.reduce((sum, p) => sum + p.amount, 0) * 100) / 100;
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function shortDate(iso: string) {
  return dateFromISO(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function DebtsSection({
  debts,
  members,
  viewerEmail,
}: {
  debts: Debt[];
  members: Member[];
  viewerEmail: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const nameOf = (email: string) => members.find((m) => m.email === email)?.name ?? "Someone";
  const otherOf = (email: string) => members.find((m) => m.email !== email)?.name ?? "the other";

  // Las que faltan por pagar primero.
  const sorted = [...debts].sort((a, b) => {
    const aDone = paidOf(a) >= a.total;
    const bDone = paidOf(b) >= b.total;
    return Number(aDone) - Number(bDone) || b.created_at.localeCompare(a.created_at);
  });
  const open = debts.find((d) => d.id === openId) ?? null;

  return (
    <section aria-labelledby="debts" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 id="debts" className="eyebrow">
          Debts
        </h2>
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="flex min-h-11 items-center gap-1.5 px-1 text-sm font-bold text-accent-fg"
        >
          <PlusIcon size={16} />
          New debt
        </button>
      </div>

      {sorted.length === 0 ? (
        <p className="card px-4 py-6 text-center text-sm text-muted">
          For things paid in parts, like a laptop one of you sold to the other.
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {sorted.map((debt) => {
            const paid = paidOf(debt);
            const remaining = Math.max(0, debt.total - paid);
            const done = remaining <= 0;
            const pct = Math.min(100, Math.round((paid / debt.total) * 100));
            return (
              <li key={debt.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(debt.id)}
                  className={`card flex w-full flex-col gap-3 p-4 text-left ${done ? "opacity-70" : ""}`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-bold">{debt.description}</span>
                      <span className="text-[13px] text-muted">
                        {nameOf(debt.debtor)} owes {otherOf(debt.debtor)}
                      </span>
                    </span>
                    {done ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-bold">
                        <CheckIcon size={12} />
                        Paid off
                      </span>
                    ) : (
                      <span className="flex shrink-0 flex-col items-end">
                        <span className="font-extrabold">{formatMoney(remaining)}</span>
                        <span className="text-xs text-muted">left</span>
                      </span>
                    )}
                  </span>
                  <span
                    className="h-2 overflow-hidden rounded-full bg-tile"
                    role="progressbar"
                    aria-label={`${debt.description}: ${pct}% paid`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span className={`block h-full rounded-full ${done ? "bg-success" : "bg-accent"}`} style={{ width: `${pct}%` }} />
                  </span>
                  <span className="flex items-center justify-between text-[13px] text-muted">
                    <span>
                      {formatMoney(paid)} of {formatMoney(debt.total)} paid · {debt.payments.length}{" "}
                      {debt.payments.length === 1 ? "payment" : "payments"}
                    </span>
                    <ChevronRightIcon size={16} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={open !== null} onClose={() => setOpenId(null)} title={open?.description ?? "Debt"}>
        {open && (
          <DebtDetail
            key={open.id}
            debt={open}
            debtorName={nameOf(open.debtor)}
            creditorName={otherOf(open.debtor)}
            onDeleted={() => setOpenId(null)}
          />
        )}
      </Sheet>

      <Sheet open={newOpen} onClose={() => setNewOpen(false)} title="New debt">
        {newOpen && <DebtForm members={members} viewerEmail={viewerEmail} onDone={() => setNewOpen(false)} />}
      </Sheet>
    </section>
  );
}

function DebtDetail({
  debt,
  debtorName,
  creditorName,
  onDeleted,
}: {
  debt: Debt;
  debtorName: string;
  creditorName: string;
  onDeleted: () => void;
}) {
  const ids = useId();
  const paid = paidOf(debt);
  const remaining = Math.max(0, Math.round((debt.total - paid) * 100) / 100);
  const done = remaining <= 0;

  const [amountRaw, setAmountRaw] = useState("");
  const [paidOn, setPaidOn] = useState(todayISO);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const amount = amountRaw.trim() ? parseAmount(amountRaw) : null;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!amount || amount <= 0) return setError("Check the amount.");
    if (amount > remaining) return setError(`Only ${formatMoney(remaining)} is left to pay.`);
    setError(null);
    startTransition(async () => {
      const res = await addDebtPayment(debt.id, { amount, paidOn, note });
      if (res.error) setError(res.error);
      else {
        setAmountRaw("");
        setNote("");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl bg-sky p-4">
        <span className="text-sm font-semibold text-ink-soft">
          {debtorName} owes {creditorName}
        </span>
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-ink-soft uppercase">{done ? "Paid off" : "Left to pay"}</span>
            <span className="text-[34px] leading-none font-extrabold tracking-tight">
              {formatMoney(remaining)}
            </span>
          </div>
          <span className="text-right text-[13px] text-ink-soft">
            {formatMoney(paid)} paid
            <br />
            of {formatMoney(debt.total)}
          </span>
        </div>
        <span className="h-2 overflow-hidden rounded-full bg-surface/70" aria-hidden="true">
          <span
            className={`block h-full rounded-full ${done ? "bg-success" : "bg-accent"}`}
            style={{ width: `${Math.min(100, (paid / debt.total) * 100)}%` }}
          />
        </span>
      </div>

      {debt.notes && <p className="text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">{debt.notes}</p>}

      {!done && (
        <form onSubmit={onSubmit} className="flex flex-col gap-2.5 rounded-2xl border border-line p-3.5" noValidate>
          <span className="text-[13px] font-bold">Add a payment</span>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="field">
              Amount
              <input
                className="input font-extrabold"
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
                inputMode="decimal"
                placeholder="0"
              />
            </label>
            <label className="field">
              Date
              <input className="input" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            </label>
          </div>
          <button
            type="button"
            onClick={() => setAmountRaw(String(remaining))}
            className="self-start text-[13px] font-semibold text-accent-fg underline underline-offset-2"
          >
            Pay the rest ({formatMoney(remaining)})
          </button>
          <label className="sr-only" htmlFor={`${ids}-note`}>
            Note (optional)
          </label>
          <input
            id={`${ids}-note`}
            className="input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="Note (optional)"
          />
          {error && (
            <p role="alert" className="text-[13px] font-bold text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? "Saving…" : "Save payment"}
          </button>
        </form>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="eyebrow">Payments</h3>
        {debt.payments.length === 0 ? (
          <p className="text-sm text-muted">No payments yet.</p>
        ) : (
          <ul className="card overflow-hidden">
            {debt.payments.map((p, i) => (
              <PaymentRow key={p.id} payment={p} first={i === 0} />
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Delete "${debt.description}" and all its payments?`)) return;
          startTransition(async () => {
            const res = await deleteDebt(debt.id);
            if (res.error) setError(res.error);
            else onDeleted();
          });
        }}
        className="btn-secondary text-danger"
      >
        <TrashIcon size={18} />
        Delete debt
      </button>
    </div>
  );
}

function PaymentRow({ payment: p, first }: { payment: Debt["payments"][number]; first: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <li className={`flex items-center gap-3 py-3 pr-2 pl-4 ${first ? "" : "border-t border-divider"} ${pending ? "opacity-50" : ""}`}>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-bold">{formatMoney(p.amount)}</span>
        <span className="truncate text-[13px] text-muted">
          {shortDate(p.paid_on)}
          {p.note ? ` · ${p.note}` : ""}
        </span>
      </div>
      <button
        type="button"
        disabled={pending}
        aria-label={`Delete payment of ${formatMoney(p.amount)}`}
        onClick={() => {
          if (!confirm(`Delete this payment of ${formatMoney(p.amount)}?`)) return;
          startTransition(async () => {
            const res = await deleteDebtPayment(p.id);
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

function DebtForm({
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
  const [totalRaw, setTotalRaw] = useState("");
  // Por defecto: le debe el otro a quien la registra.
  const [debtor, setDebtor] = useState(members.find((m) => m.email !== viewerEmail)?.email ?? members[0].email);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const total = totalRaw.trim() ? parseAmount(totalRaw) : null;
  const creditor = members.find((m) => m.email !== debtor)?.name ?? "";

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!description.trim()) return setError("Add what the debt is for.");
    if (!total || total <= 0) return setError("Check the total.");
    setError(null);
    startTransition(async () => {
      const res = await addDebt({ description, total, debtor, notes });
      if (res.error) setError(res.error);
      else onDone();
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
      <label className="field">
        What is it for?
        <input
          className="input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={120}
          placeholder="E.g. Laptop"
        />
      </label>

      <label className="field">
        Total amount
        <input
          className="input min-h-13 text-[22px] font-extrabold"
          value={totalRaw}
          onChange={(e) => setTotalRaw(e.target.value)}
          inputMode="decimal"
          placeholder="0"
        />
      </label>

      <div role="group" aria-labelledby={`${ids}-who`} className="flex flex-col gap-1.5">
        <span id={`${ids}-who`} className="text-[13px] font-bold">
          Who owes it?
        </span>
        <div className="grid grid-cols-2 gap-2">
          {members.map((m) => (
            <button
              key={m.email}
              type="button"
              aria-pressed={debtor === m.email}
              onClick={() => setDebtor(m.email)}
              className="toggle"
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        Notes (optional)
        <textarea
          className="input resize-none leading-snug"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
          placeholder="E.g. Paying it off monthly"
        />
      </label>

      <p className="rounded-xl bg-background px-3.5 py-3 text-sm text-ink-soft">
        {members.find((m) => m.email === debtor)?.name} will owe {creditor}{" "}
        {total && total > 0 ? formatMoney(total) : "the total"}, paid in parts. This is kept apart from the balance.
      </p>

      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save debt"}
      </button>
    </form>
  );
}
