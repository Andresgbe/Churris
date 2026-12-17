"use server";

import { refresh } from "next/cache";
import { requireMember } from "@/lib/dal";
import {
  clearVaultUnlockedCookie,
  hashPasscode,
  isVaultUnlocked,
  setVaultUnlockedCookie,
  verifyPasscode,
} from "@/lib/private-vault";

export type ActionResult = { error?: string };

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function requireUnlockedMember() {
  const viewer = await requireMember();
  const unlocked = await isVaultUnlocked(viewer.email);
  if (!unlocked) throw new Error("Vault is locked");
  return viewer;
}

export async function setupPasscode(passcode: string, confirm: string): Promise<ActionResult> {
  const { supabase, email } = await requireMember();
  const code = clean(passcode, 64);
  const repeat = clean(confirm, 64);
  if (code.length < 4) return { error: "Passcode must be at least 4 characters." };
  if (code !== repeat) return { error: "Passcodes do not match." };

  const { data: existing } = await supabase
    .from("private_vault")
    .select("owner")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (existing) return { error: "A passcode is already set." };

  const { error } = await supabase.from("private_vault").insert({
    owner: email,
    passcode_hash: hashPasscode(code),
  });
  if (error) return { error: "Couldn't save passcode. Try again." };

  await setVaultUnlockedCookie(email);
  refresh();
  return {};
}

export async function unlockVault(passcode: string): Promise<ActionResult> {
  const { supabase, email } = await requireMember();
  const code = clean(passcode, 64);
  if (!code) return { error: "Enter your passcode." };

  const { data, error } = await supabase
    .from("private_vault")
    .select("passcode_hash")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error || !data) return { error: "No passcode set yet." };

  if (!verifyPasscode(code, data.passcode_hash as string)) {
    return { error: "Wrong passcode." };
  }

  await setVaultUnlockedCookie(email);
  refresh();
  return {};
}

export async function lockVault(): Promise<void> {
  await requireMember();
  await clearVaultUnlockedCookie();
  refresh();
}

export async function changePasscode(currentCode: string, nextCode: string, confirm: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const current = clean(currentCode, 64);
  const next = clean(nextCode, 64);
  const repeat = clean(confirm, 64);

  if (next.length < 4) return { error: "New passcode must be at least 4 characters." };
  if (next !== repeat) return { error: "New passcodes do not match." };

  const { data } = await supabase
    .from("private_vault")
    .select("owner, passcode_hash")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!data || !verifyPasscode(current, data.passcode_hash as string)) {
    return { error: "Current passcode is incorrect." };
  }

  const { error } = await supabase
    .from("private_vault")
    .update({ passcode_hash: hashPasscode(next), updated_at: new Date().toISOString() })
    .eq("owner", data.owner as string);
  if (error) return { error: "Couldn't update passcode. Try again." };

  refresh();
  return {};
}

export async function createCategory(name: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleaned = clean(name, 80);
  if (!cleaned) return { error: "Give the category a name." };

  const { error } = await supabase.from("private_categories").insert({ name: cleaned });
  if (error) return { error: "Couldn't create category. Try again." };

  refresh();
  return {};
}

export async function renameCategory(id: string, name: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleaned = clean(name, 80);
  if (!cleaned) return { error: "Give the category a name." };

  const { error } = await supabase.from("private_categories").update({ name: cleaned }).eq("id", id);
  if (error) return { error: "Couldn't rename category. Try again." };

  refresh();
  return {};
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_categories").delete().eq("id", id);
  if (error) return { error: "Couldn't delete category. Try again." };

  refresh();
  return {};
}

export async function toggleCategoryWheel(id: string, inWheel: boolean): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_categories").update({ in_wheel: Boolean(inWheel) }).eq("id", id);
  if (error) return { error: "Couldn't update wheel option. Try again." };

  refresh();
  return {};
}

export async function createEntry(categoryId: string | null, title: string, notes = ""): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleanedTitle = clean(title, 160);
  if (!cleanedTitle) return { error: "Give the entry a title." };
  const cleanedNotes = clean(notes, 1000) || null;
  const resolvedCategoryId = categoryId && categoryId.trim() ? categoryId.trim() : null;

  const { error } = await supabase.from("private_entries").insert({
    category_id: resolvedCategoryId,
    title: cleanedTitle,
    notes: cleanedNotes,
  });
  if (error) return { error: "Couldn't add entry. Try again." };

  refresh();
  return {};
}

export async function deleteEntry(id: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_entries").delete().eq("id", id);
  if (error) return { error: "Couldn't delete entry. Try again." };

  refresh();
  return {};
}

export async function toggleEntryWheel(id: string, inWheel: boolean): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_entries").update({ in_wheel: Boolean(inWheel) }).eq("id", id);
  if (error) return { error: "Couldn't update wheel option. Try again." };

  refresh();
  return {};
}

export async function createDareCategory(name: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleaned = clean(name, 80);
  if (!cleaned) return { error: "Write a category name." };

  const { error } = await supabase.from("private_dare_categories").insert({ name: cleaned });
  if (error) return { error: "Couldn't create category. Try again." };

  refresh();
  return {};
}

export async function renameDareCategory(id: string, name: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleaned = clean(name, 80);
  if (!cleaned) return { error: "Write a category name." };

  const { error } = await supabase.from("private_dare_categories").update({ name: cleaned }).eq("id", id);
  if (error) return { error: "Couldn't rename category. Try again." };

  refresh();
  return {};
}

export async function deleteDareCategory(id: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dare_categories").delete().eq("id", id);
  if (error) return { error: "Couldn't delete category. Try again." };

  refresh();
  return {};
}

export async function toggleDareCategoryWheel(id: string, inWheel: boolean): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dare_categories").update({ in_wheel: Boolean(inWheel) }).eq("id", id);
  if (error) return { error: "Couldn't update category. Try again." };

  refresh();
  return {};
}

function parseMinutes(value: unknown): number | null | false {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 240) return false;
  return n;
}

export async function createDare(
  title: string,
  forWho: "A" | "T" | "both" = "both",
  categoryId: string | null = null,
  minMinutes: number | null = null,
  maxMinutes: number | null = null
): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleaned = clean(title, 200);
  if (!cleaned) return { error: "Write a dare first." };
  const validTarget = forWho === "A" || forWho === "T" ? forWho : "both";
  const resolvedCat = categoryId && categoryId.trim() ? categoryId.trim() : null;

  const parsedMin = parseMinutes(minMinutes);
  const parsedMax = parseMinutes(maxMinutes);
  if (parsedMin === false || parsedMax === false) {
    return { error: "Time must be between 1 and 240 minutes." };
  }

  let finalMin = parsedMin;
  let finalMax = parsedMax;
  if (finalMin !== null && finalMax === null) finalMax = finalMin;
  if (finalMax !== null && finalMin === null) finalMin = finalMax;
  if (finalMin !== null && finalMax !== null && finalMin > finalMax) {
    return { error: "Min minutes cannot be greater than max minutes." };
  }

  const { error } = await supabase.from("private_dares").insert({
    title: cleaned,
    for_who: validTarget,
    category_id: resolvedCat,
    min_minutes: finalMin,
    max_minutes: finalMax,
  });
  if (error) return { error: "Couldn't add dare. Try again." };

  refresh();
  return {};
}

export async function updateDareTarget(id: string, forWho: "A" | "T" | "both"): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const validTarget = forWho === "A" || forWho === "T" ? forWho : "both";
  const { error } = await supabase.from("private_dares").update({ for_who: validTarget }).eq("id", id);
  if (error) return { error: "Couldn't update dare. Try again." };

  refresh();
  return {};
}

export async function deleteDare(id: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dares").delete().eq("id", id);
  if (error) return { error: "Couldn't delete dare. Try again." };

  refresh();
  return {};
}

export async function toggleDareWheel(id: string, inWheel: boolean): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dares").update({ in_wheel: Boolean(inWheel) }).eq("id", id);
  if (error) return { error: "Couldn't update dare. Try again." };

  refresh();
  return {};
}

export async function createDareSubentry(dareId: string, title: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleaned = clean(title, 160);
  if (!cleaned) return { error: "Write a sub-entry first." };

  const { error } = await supabase.from("private_dare_subentries").insert({
    dare_id: dareId,
    title: cleaned,
  });
  if (error) return { error: "Couldn't add sub-entry. Try again." };

  refresh();
  return {};
}

export async function deleteDareSubentry(id: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dare_subentries").delete().eq("id", id);
  if (error) return { error: "Couldn't delete sub-entry. Try again." };

  refresh();
  return {};
}

export async function toggleDareSubentryWheel(id: string, inWheel: boolean): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dare_subentries").update({ in_wheel: Boolean(inWheel) }).eq("id", id);
  if (error) return { error: "Couldn't update sub-entry. Try again." };

  refresh();
  return {};
}

export async function createDareRule(title: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const cleaned = clean(title, 200);
  if (!cleaned) return { error: "Write a condition first." };

  const { error } = await supabase.from("private_dare_rules").insert({ title: cleaned });
  if (error) return { error: "Couldn't add condition. Try again." };

  refresh();
  return {};
}

export async function toggleDareRule(id: string, active: boolean): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dare_rules").update({ active: Boolean(active) }).eq("id", id);
  if (error) return { error: "Couldn't update condition. Try again." };

  refresh();
  return {};
}

export async function deleteDareRule(id: string): Promise<ActionResult> {
  const { supabase } = await requireUnlockedMember();
  const { error } = await supabase.from("private_dare_rules").delete().eq("id", id);
  if (error) return { error: "Couldn't delete condition. Try again." };

  refresh();
  return {};
}
