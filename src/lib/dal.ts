import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Member } from "@/lib/types";

/**
 * Usuario actual + miembros, una sola vez por request.
 * Lee cookies: llámalo solo dentro de un <Suspense> o en una server action.
 */
export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const email = String(claims.email ?? "").toLowerCase();
  // RLS: solo un miembro puede leer esta tabla, así que un no-miembro recibe [].
  const { data: rows } = await supabase.from("members").select("email, name").order("name");
  const members = (rows ?? []) as Member[];
  const me = members.find((m) => m.email.toLowerCase() === email);

  return {
    supabase,
    userId: claims.sub,
    email,
    name: me?.name ?? email.split("@")[0],
    isMember: Boolean(me),
    members,
  };
});

export type Viewer = Awaited<ReturnType<typeof getViewer>>;

/** Para server actions: verifica la sesión y que sea miembro. */
export async function requireMember(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer.isMember) throw new Error("Not a member");
  return viewer;
}
