import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "churris_private_unlock";
const SESSION_TTL_MS = 1000 * 60 * 60 * 2; // 2 horas

function getSigningSecret(): string {
  const base =
    process.env.PRIVATE_VAULT_SECRET ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    "churris-private-vault-fallback";
  return createHmac("sha256", "churris-vault-key").update(base).digest("hex");
}

export function hashPasscode(passcode: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = scryptSync(passcode, salt, 64);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function signToken(email: string, exp: number): string {
  const payload = `${email}|${exp}`;
  const sig = createHmac("sha256", getSigningSecret()).update(payload).digest("hex");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}

export async function isVaultUnlocked(email: string): Promise<boolean> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return false;
  const [encoded, sig] = raw.split(".");
  if (!encoded || !sig) return false;

  let payload: string;
  try {
    payload = Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return false;
  }

  const expectedSig = createHmac("sha256", getSigningSecret()).update(payload).digest("hex");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return false;

  const [tokenEmail, expStr] = payload.split("|");
  const exp = Number(expStr);
  if (!tokenEmail || tokenEmail !== email.toLowerCase() || !Number.isFinite(exp)) return false;
  return Date.now() < exp;
}

export async function setVaultUnlockedCookie(email: string): Promise<void> {
  const store = await cookies();
  const token = signToken(email.toLowerCase(), Date.now() + SESSION_TTL_MS);
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/private",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearVaultUnlockedCookie(): Promise<void> {
  const store = await cookies();
  store.delete({ name: COOKIE_NAME, path: "/private" });
}
