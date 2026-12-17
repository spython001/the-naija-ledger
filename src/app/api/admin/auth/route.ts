import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminAuthenticated,
  isAdminConfigured,
  sessionCookieOptions,
  verifyPasscode,
} from "@/lib/adminAuth";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json(
    { authenticated, configured: isAdminConfigured() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Admin authentication is not configured on the server." },
      { status: 503 },
    );
  }

  try {
    const { passcode } = (await req.json()) as { passcode?: string };
    if (typeof passcode !== "string" || !verifyPasscode(passcode)) {
      return NextResponse.json({ ok: false, error: "Incorrect passcode." }, { status: 401 });
    }

    const token = createSessionToken();
    if (!token) {
      return NextResponse.json({ ok: false, error: "Admin authentication is not configured." }, { status: 503 });
    }

    const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    res.cookies.set(ADMIN_COOKIE_NAME, token, sessionCookieOptions());
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(ADMIN_COOKIE_NAME, "", { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}
