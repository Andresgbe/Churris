"use server";

import { refresh } from "next/cache";
import { requireMember } from "@/lib/dal";
import { hostOf, isSafeUrl } from "@/lib/format";

export type WishInput = {
  name: string;
  price: number | null;
  description: string;
  whereToBuy: string;
  links: string[];
  /** Email del miembro; null = los dos. */
  wantedBy: string | null;
  imagePath: string | null;
};

export type ActionResult = { error?: string };

// <uid>/<uuid>.<ext>, igual que lo arma el formulario al subir la foto.
const IMAGE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|heic|heif)$/i;

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function saveWish(id: string | null, input: WishInput): Promise<ActionResult> {
  const { supabase, userId, members } = await requireMember();

  const name = clean(input.name, 120);
  if (!name) return { error: "Give it a name." };

  const price = input.price === null ? null : Number(input.price);
  if (price !== null && (!Number.isFinite(price) || price < 0 || price >= 1e10)) {
    return { error: "Check the price." };
  }

  const links = (Array.isArray(input.links) ? input.links : [])
    .map((u) => clean(u, 500))
    .filter(isSafeUrl)
    .slice(0, 10)
    .map((url) => ({ label: hostOf(url), url }));

  const wantedBy = members.some((m) => m.email === input.wantedBy) ? input.wantedBy : null;

  let previousImage: string | null = null;
  if (id) {
    const { data } = await supabase.from("wishlist_items").select("image_path").eq("id", id).maybeSingle();
    if (!data) return { error: "This item doesn't exist anymore." };
    previousImage = data.image_path;
  }

  const imagePath = input.imagePath || null;
  if (imagePath && imagePath !== previousImage) {
    if (!imagePath.startsWith(`${userId}/`) || !IMAGE_PATH.test(imagePath)) {
      return { error: "That photo couldn't be used." };
    }
  }

  const row = {
    name,
    price,
    description: clean(input.description, 2000) || null,
    where_to_buy: clean(input.whereToBuy, 200) || null,
    links,
    wanted_by: wantedBy,
    image_path: imagePath,
  };

  const { error } = id
    ? await supabase.from("wishlist_items").update(row).eq("id", id)
    : await supabase.from("wishlist_items").insert(row);
  if (error) return { error: "Couldn't save it. Try again." };

  // La foto vieja ya no se usa. Si la subió el otro, el storage no deja borrarla y queda ahí.
  if (previousImage && previousImage !== imagePath) {
    await supabase.storage.from("fotos").remove([previousImage]);
  }

  refresh();
  return {};
}

export async function setBought(id: string, bought: boolean): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { error } = await supabase.from("wishlist_items").update({ bought: Boolean(bought) }).eq("id", id);
  if (error) return { error: "Couldn't update it. Try again." };
  refresh();
  return {};
}

export async function deleteWish(id: string): Promise<ActionResult> {
  const { supabase } = await requireMember();
  const { data } = await supabase.from("wishlist_items").select("image_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("wishlist_items").delete().eq("id", id);
  if (error) return { error: "Couldn't delete it. Try again." };
  if (data?.image_path) await supabase.storage.from("fotos").remove([data.image_path]);
  refresh();
  return {};
}
