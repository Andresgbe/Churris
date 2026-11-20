"use server";

import { refresh } from "next/cache";
import { requireMember } from "@/lib/dal";

export async function postNote(message: string): Promise<{ error?: string }> {
  const { supabase } = await requireMember();
  const clean = typeof message === "string" ? message.trim().slice(0, 280) : "";
  if (!clean) return { error: "Write something first." };

  const { error } = await supabase.from("love_notes").insert({ message: clean });
  if (error) return { error: "Couldn't send it. Try again." };

  refresh();
  return {};
}

/** day = fecha local del teléfono (YYYY-MM-DD); se acepta solo si está a ±1 día de la del servidor. */
export async function setLoveLevel(day: string, level: number): Promise<{ error?: string }> {
  const { supabase, email } = await requireMember();

  const lvl = Math.round(Number(level));
  if (!(lvl >= 1 && lvl <= 5)) return { error: "Pick from 1 to 5." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: "Invalid day." };
  const diff = Math.abs(Date.parse(`${day}T12:00:00Z`) - Date.now());
  if (!Number.isFinite(diff) || diff > 36 * 3600 * 1000) return { error: "Invalid day." };

  const { error } = await supabase
    .from("love_meter")
    .upsert({ member: email, day, level: lvl, updated_at: new Date().toISOString() }, { onConflict: "member,day" });
  if (error) return { error: "Couldn't save it. Try again." };

  refresh();
  return {};
}
