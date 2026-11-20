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

export async function deleteExpense(id: string): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { error: "Couldn't delete it. Try again." };
  refresh();
  return {};
}
