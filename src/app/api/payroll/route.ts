import { NextRequest, NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/mawj/session";
import { getSupabase, PROFILE_ID } from "@/lib/mawj/supabase-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/payroll
 * Returns payroll runs (WPS salary files) for the corporate profile.
 */
export async function GET() {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = getSupabase();

  // Fetch payroll work items from transactions table (category = 'Payroll WPS')
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("profile_id", PROFILE_ID)
    .eq("category", "Payroll WPS")
    .order("occurred_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const runs = (data ?? []).map((r) => ({
    id: r.id,
    reference: r.reference,
    month: r.occurred_at,
    employee_count: Number(r.memo ? JSON.parse(r.memo).employee_count ?? 0 : 0),
    total_gross: Number(r.amount),
    currency: r.currency,
    status: r.status,
    method: r.method,
    counterparty: r.counterparty,
    occurred_at: r.occurred_at,
  }));

  return NextResponse.json({ runs });
}

/**
 * POST /api/payroll
 * Creates a new WPS payroll run. Goes through the maker-checker approval queue
 * (same as other corporate work items) if the total exceeds the dual-auth threshold.
 *
 * Body: { month: string, employee_count: number, total_gross: number,
 *         currency: string, account_id: string, note?: string }
 */
export async function POST(req: NextRequest) {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const { month, employee_count, total_gross, currency, account_id, note } =
    (body ?? {}) as {
      month?: string;
      employee_count?: number;
      total_gross?: number;
      currency?: string;
      account_id?: string;
      note?: string;
    };

  if (!month || !employee_count || !total_gross || !currency || !account_id) {
    return NextResponse.json(
      { error: "month, employee_count, total_gross, currency and account_id are required." },
      { status: 422 }
    );
  }

  const supabase = getSupabase();
  const now = new Date().toISOString();
  const ref = `WPS-${month.replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 8999)}`;

  // Dual-authorization: AED 250,000+ requires checker approval
  const DUAL_AUTH_THRESHOLD = 250000;
  const needsApproval = total_gross >= DUAL_AUTH_THRESHOLD;

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      profile_id: PROFILE_ID,
      account_id,
      type: "expense",
      counterparty: `WPS Payroll — ${month}`,
      category: "Payroll WPS",
      amount: total_gross,
      currency,
      occurred_at: now,
      method: "LOCAL",
      reference: ref,
      status: needsApproval ? "Pending Approval" : "Completed",
      logo: "WPS",
      color_tone: "slate",
      memo: JSON.stringify({
        kind: "payroll",
        maker: "E. Petrova",
        submitted: now,
        month,
        employee_count,
        total_gross,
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
    run: { ...data, amount: Number(data.amount) },
    requires_approval: needsApproval,
  });
}
