"use server";

import { refresh } from "next/cache";
import { requireMember } from "@/lib/dal";
import { computeBalance } from "@/lib/finance";
import type { Expense } from "@/lib/types";

export type ExpenseInput = {
  description: string;
  amount: number;
  paidBy: string;
  split: "half" | "full";
};

export type ActionResult = { error?: string };

export async function addExpense(input: ExpenseInput): Promise<ActionResult> {
  const { supabase, members } = await requireMember();

  const description = typeof input.description === "string" ? input.description.trim().slice(0, 120) : "";
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!description) return { error: "Add what it was for." };
  if (!Number.isFinite(amount) || amount <= 0 || amount >= 1e10) return { error: "Check the amount." };
  if (!members.some((m) => m.email === input.paidBy)) return { error: "Pick who paid." };
  const split = input.split === "full" ? "full" : "half";

  const { error } = await supabase
    .from("expenses")
    .insert({ kind: "expense", description, amount, paid_by: input.paidBy, split });
  if (error) return { error: "Couldn't save it. Try again." };

  refresh();
  return {};
}

/** Registra el pago que deja el saldo en cero. El monto se calcula aquí, no en el cliente. */
export async function settleUp(): Promise<ActionResult> {
  const { supabase, members } = await requireMember();

  const { data, error: readError } = await supabase
    .from("expenses")
    .select("id, kind, description, amount, paid_by, split, created_at");
  if (readError) return { error: "Couldn't settle up. Try again." };

  const balance = computeBalance((data ?? []) as Expense[], members);
  if (balance.even) return {};

  const { error } = await supabase.from("expenses").insert({
    kind: "settle",
    description: "Settled up",
    amount: balance.amount,
    paid_by: balance.debtor.email,
    split: "full",
  });
  if (error) return { error: "Couldn't settle up. Try again." };

  refresh();
  return {};
}

// ---- Deudas que se pagan por partes ----

export type DebtInput = {
  description: string;
  total: number;
  debtor: string;
  notes: string;
};

export async function addDebt(input: DebtInput): Promise<ActionResult> {
  const { supabase, members } = await requireMember();

  const description = typeof input.description === "string" ? input.description.trim().slice(0, 120) : "";
  const total = Math.round(Number(input.total) * 100) / 100;
  const notes = typeof input.notes === "string" ? input.notes.trim().slice(0, 1000) : "";
  if (!description) return { error: "Add what the debt is for." };
  if (!Number.isFinite(total) || total <= 0 || total >= 1e10) return { error: "Check the total." };
  if (!members.some((m) => m.email === input.debtor)) return { error: "Pick who owes it." };

  const { error } = await supabase
    .from("debts")
    .insert({ description, total, debtor: input.debtor, notes: notes || null });
  if (error) return { error: "Couldn't save the debt. Try again." };

  refresh();
  return {};
}

export async function addDebtPayment(
  debtId: string,
  input: { amount: number; paidOn: string; note: string },
): Promise<ActionResult> {
  const { supabase } = await requireMember();

  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Check the amount." };
  const paidOn = /^\d{4}-\d{2}-\d{2}$/.test(input.paidOn) ? input.paidOn : null;
  if (!paidOn) return { error: "Check the date." };
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 200) : "";

  // No dejar pagar más de lo que falta.
  const { data: debt } = await supabase
    .from("debts")
    .select("total, debt_payments(amount)")
    .eq("id", debtId)
    .maybeSingle();
  if (!debt) return { error: "This debt doesn't exist anymore." };
  const paid = (debt.debt_payments ?? []).reduce((sum: number, p: { amount: number }) => sum + Number(p.amount), 0);
  const remaining = Math.round((Number(debt.total) - paid) * 100) / 100;
  if (remaining <= 0) return { error: "This debt is already paid off." };
  if (amount > remaining) return { error: `Only ${remaining.toLocaleString("en-US")} is left to pay.` };

  const { error } = await supabase
    .from("debt_payments")
    .insert({ debt_id: debtId, amount, paid_on: paidOn, note: note || null });
  if (error) return { error: "Couldn't save the payment. Try again." };

  refresh();
  return {};
}

export async function deleteDebtPayment(id: string): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { error } = await supabase.from("debt_payments").delete().eq("id", id);
  if (error) return { error: "Couldn't delete the payment. Try again." };
  refresh();
  return {};
}

export async function deleteDebt(id: string): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { error } = await supabase.from("debts").delete().eq("id", id);
  if (error) return { error: "Couldn't delete the debt. Try again." };
  refresh();
  return {};
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { error: "Couldn't delete it. Try again." };
  refresh();
  return {};
}
