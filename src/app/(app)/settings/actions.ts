"use server";

import { refresh } from "next/cache";
import { requireMember } from "@/lib/dal";

/** Agrega un sobrenombre para el otro miembro (nunca para uno mismo). */
export async function addNickname(nickname: string): Promise<{ error?: string }> {
  const { supabase, email, members } = await requireMember();
  const partner = members.find((m) => m.email !== email);
  if (!partner) return { error: "There's no one to nickname yet." };

  const clean = typeof nickname === "string" ? nickname.trim().replace(/\s+/g, " ").slice(0, 40) : "";
  if (!clean) return { error: "Write a nickname first." };

  const { data: existing } = await supabase
    .from("nicknames")
    .select("nickname")
    .eq("created_by", email)
    .eq("for_member", partner.email);
  if ((existing ?? []).length >= 30) return { error: "That's a lot of nicknames already (max 30)." };
  if ((existing ?? []).some((r) => String(r.nickname).toLowerCase() === clean.toLowerCase())) {
    return { error: "That one is already on the list." };
  }

  const { error } = await supabase.from("nicknames").insert({ nickname: clean, for_member: partner.email });
  if (error) return { error: "Couldn't save it. Try again." };

  refresh();
  return {};
}

export async function deleteNickname(id: string): Promise<{ error?: string }> {
  const { supabase } = await requireMember();
  // RLS: solo se pueden borrar los que uno puso.
  const { error } = await supabase.from("nicknames").delete().eq("id", id);
  if (error) return { error: "Couldn't delete it. Try again." };
  refresh();
  return {};
}
