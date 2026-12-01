import { NextRequest, NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/mawj/session";
import { getSupabase, PROFILE_ID } from "@/lib/mawj/supabase-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/batch-payments
 * Returns batch payment runs for the corporate profile.
 */
export async function GET() {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("profile_id", PROFILE_ID)
    .eq("category", "Batch Payment")
    .order("occurred_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const batches = (data ?? []).map((r) => {
    const memo = r.memo ? JSON.parse(r.memo) : {};
    return {
      id: r.id,
      reference: r.reference,
      occurred_at: r.occurred_at,
      payment_count: memo.payment_count ?? 0,
      total_amount: Number(r.amount),
      currency: r.currency,
      status: r.status,
      method: r.method,
      counterparty: r.counterparty,
      file_name: memo.file_name ?? null,
    };
  });

  return NextResponse.json({ batches });
}

/**
 * POST /api/batch-payments
 * Creates a new batch payment run from an uploaded file (CSV/Excel).
 * Always goes through maker-checker (batch payments require dual authorization).
 *
 * Body: { file_name: string, payment_count: number, total_amount: number,
 *         currency: string, account_id: string, note?: string }
 */
export async function POST(req: NextRequest) {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const { file_name, payment_count, total_amount, currency, account_id, note } =
    (body ?? {}) as {
      file_name?: string;
      payment_count?: number;
      total_amount?: number;
      currency?: string;
      account_id?: string;
      note?: string;
    };

  if (!file_name || !payment_count || !total_amount || !currency || !account_id) {
    return NextResponse.json(
      { error: "file_name, payment_count, total_amount, currency and account_id are required." },
      { status: 422 }
    );
  }

  const supabase = getSupabase();
  const now = new Date().toISOString();
  const ref = `BAT-${Math.floor(100000 + Math.random() * 899999)}`;

  // Batch payments ALWAYS require dual authorization
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      profile_id: PROFILE_ID,
      account_id,
      type: "expense",
      counterparty: `Batch — ${file_name}`,
      category: "Batch Payment",
      amount: total_amount,
      currency,
      occurred_at: now,
      method: "SWIFT",
      reference: ref,
      status: "Pending Approval",
      logo: "BAT",
      color_tone: "slate",
      memo: JSON.stringify({
        kind: "batch-payment",
        maker: "E. Petrova",
        submitted: now,
        file_name,
        payment_count,
        total_amount,
        account_id,
        note: note?.trim() || null,
      }),
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    batch: { ...data, amount: Number(data.amount) },
    requires_approval: true,
  });
}
