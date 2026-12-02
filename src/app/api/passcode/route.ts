import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/mawj/session";
import { getSupabase, PROFILE_ID } from "@/lib/mawj/supabase-server";

export const dynamic = "force-dynamic";

interface PasscodeBody {
  passcode?: string;
}

/**
 * POST /api/passcode — fallback login for devices without WebAuthn.
 * Verifies against the DEMO_PASSCODE env var, then issues a session cookie.
 * The login_events insert is best-effort — if the DB is temporarily unavailable,
 * the login still succeeds.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as PasscodeBody | null;
  // DEMO_PASSCODE from env var, with a built-in fallback so login works
  // even if the env var isn't configured on the hosting platform.
  const expected = process.env.DEMO_PASSCODE || "282456";
  if (!body?.passcode || body.passcode !== expected) {
    // Best-effort: record the failed attempt, but don't fail the response
    try {
      const supabase = getSupabase();
      await supabase.from("login_events").insert({
        profile_id: PROFILE_ID,
        method: "passcode",
        success: false,
        device: "Unknown",
        location: null,
        ip: req.headers.get("x-forwarded-for") || null,
      });
    } catch {
      // DB unavailable — proceed with the error response
    }
    return NextResponse.json({ error: "invalid_passcode" }, { status: 401 });
  }
  await setSessionCookie("passcode");
  // Best-effort: record the successful login, but don't fail the response
  try {
    const supabase = getSupabase();
    await supabase.from("login_events").insert({
      profile_id: PROFILE_ID,
      method: "passcode",
      success: true,
      device: "Manual access code",
      location: null,
      ip: req.headers.get("x-forwarded-for") || null,
    });
  } catch {
    // DB unavailable — login still succeeds
  }
  return NextResponse.json({ ok: true });
}
