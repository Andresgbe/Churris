import type { Expense, Member } from "@/lib/types";

export type Balance =
  | { even: true }
  | { even: false; debtor: Member; creditor: Member; amount: number };

/** Parte que el otro debe por un gasto. */
export function owedShare(e: Pick<Expense, "kind" | "amount" | "split">): number {
  if (e.kind === "settle") return Number(e.amount);
  return e.split === "half" ? Number(e.amount) / 2 : Number(e.amount);
}

/**
 * Saldo neto entre los dos miembros.
 * expense: el que no pagó le debe su parte al que pagó.
 * settle: el que paga reduce su deuda con el otro.
 */
export function computeBalance(expenses: Expense[], members: Member[]): Balance {
  if (members.length !== 2) return { even: true };
  const [a, b] = members;
  // Positivo: b le debe a a. Negativo: a le debe a b.
  let net = 0;
  for (const e of expenses) {
    const value = owedShare(e);
    if (e.paid_by === a.email) net += value;
    else if (e.paid_by === b.email) net -= value;
  }
  net = Math.round(net * 100) / 100;
  if (Math.abs(net) < 0.005) return { even: true };
  return net > 0
    ? { even: false, debtor: b, creditor: a, amount: net }
    : { even: false, debtor: a, creditor: b, amount: -net };
}
