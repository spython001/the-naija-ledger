import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "naija_admin_session";
const SESSION_PAYLOAD = "naija-ledger-admin-v1";

function getConfiguredPasscode(): string | null {
  const val = process.env.ADMIN_PASSCODE?.trim();
  return val && val.length > 0 ? val : null;
}

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

function signToken(secret: string): string {
  return crypto.createHmac("sha256", secret).update(SESSION_PAYLOAD).digest("hex");
}

export function isAdminConfigured(): boolean {
  return getConfiguredPasscode() !== null;
}

/** Constant-time server-only comparison against process.env.ADMIN_PASSCODE. */
export function verifyPasscode(candidate: string): boolean {
  const secret = getConfiguredPasscode();
  if (!secret || !candidate) return false;
  return crypto.timingSafeEqual(sha256(candidate), sha256(secret));
}

export function createSessionToken(): string | null {
  const secret = getConfiguredPasscode();
  if (!secret) return null;
  return signToken(secret);
}

/** Verifies the HttpOnly signed session cookie strictly on the server. */
export async function isAdminAuthenticated(): Promise<boolean> {
  const secret = getConfiguredPasscode();
  if (!secret) return false;

  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;

  const expected = signToken(secret);
  return crypto.timingSafeEqual(sha256(token), sha256(expected));
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12, // 12 hours
  };
}
