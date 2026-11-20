"use server";

import { refresh } from "next/cache";
import { requireMember } from "@/lib/dal";

export type PlanInput = {
  title: string;
  /** YYYY-MM-DD o null para una idea sin fecha. */
  date: string | null;
  place: string;
  notes: string;
  suggestedBy: string | null;
};

export type ActionResult = { error?: string };

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validDate(value: string | null): string | null | false {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? false : value;
}

export async function savePlan(id: string | null, input: PlanInput): Promise<ActionResult> {
  const { supabase, members } = await requireMember();

  const title = clean(input.title, 120);
  if (!title) return { error: "Give the plan a name." };

  const date = validDate(input.date);
  if (date === false) return { error: "Check the date." };

  const row = {
    title,
    plan_date: date,
    place: clean(input.place, 120) || null,
    notes: clean(input.notes, 2000) || null,
    suggested_by: members.some((m) => m.email === input.suggestedBy) ? input.suggestedBy : null,
  };

  const { error } = id
    ? await supabase.from("plans").update(row).eq("id", id)
    : await supabase.from("plans").insert(row);
  if (error) return { error: "Couldn't save the plan. Try again." };

  refresh();
  return {};
}

export async function setPlanDone(id: string, done: boolean): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { error } = await supabase.from("plans").update({ done: Boolean(done) }).eq("id", id);
  if (error) return { error: "Couldn't update the plan. Try again." };
  refresh();
  return {};
}

export async function deletePlan(id: string): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { error } = await supabase.from("plans").delete().eq("id", id);
  if (error) return { error: "Couldn't delete the plan. Try again." };
  refresh();
  return {};
}
