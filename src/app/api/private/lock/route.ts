import { NextResponse } from "next/server";
import { clearVaultUnlockedCookie } from "@/lib/private-vault";

export async function POST() {
  await clearVaultUnlockedCookie();
  return NextResponse.json({ locked: true });
}
