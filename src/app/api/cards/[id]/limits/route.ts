import { NextRequest, NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/mawj/session";
import { getSupabase, PROFILE_ID } from "@/lib/mawj/supabase-server";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/cards/[id]/limits
 * Updates the daily and monthly spending limits for a corporate card.
 * Body: { daily_limit: number, monthly_limit: number }
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const { daily_limit, monthly_limit } = (body ?? {}) as {
    daily_limit?: number;
    monthly_limit?: number;
  };

  if (typeof daily_limit !== "number" || typeof monthly_limit !== "number") {
    return NextResponse.json(
      { error: "daily_limit and monthly_limit are required numbers." },
      { status: 422 }
    );
  }

  if (daily_limit < 100 || monthly_limit < 500) {
    return NextResponse.json(
      { error: "Daily limit minimum 100, monthly minimum 500." },
      { status: 422 }
    );
  }

  if (monthly_limit < daily_limit) {
    return NextResponse.json(
      { error: "Monthly limit cannot be lower than daily limit." },
      { status: 422 }
    );
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("cards")
    .update({
      daily_limit,
      monthly_limit,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("profile_id", PROFILE_ID)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    card: {
      ...data,
      daily_limit: Number(data.daily_limit),
      monthly_limit: Number(data.monthly_limit),
    },
  });
}
