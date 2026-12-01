import { NextRequest, NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/mawj/session";
import { getSupabase, PROFILE_ID } from "@/lib/mawj/supabase-server";
import { generateReference } from "@/lib/mawj/format";

export const dynamic = "force-dynamic";

/**
 * POST /api/fx/convert — execute a foreign-exchange conversion between two
 * accounts held in different currencies. Debits the sell-currency account,
 * credits the buy-currency account, and records two ledger entries (one
 * expense, one income) linked by a shared FX reference.
 *
 * Body: { sell_currency, buy_currency, amount, rate }
 */
export async function POST(req: NextRequest) {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "bad_body" }, { status: 400 });

  const { sell_currency, buy_currency, amount, rate } = body as {
    sell_currency?: string;
    buy_currency?: string;
    amount?: number;
    rate?: number;
  };

  if (!sell_currency || !buy_currency)
    return NextResponse.json({ error: "Currency selection required." }, { status: 422 });
  if (sell_currency === buy_currency)
    return NextResponse.json({ error: "Cannot convert to the same currency." }, { status: 422 });
  if (!amount || amount <= 0)
    return NextResponse.json({ error: "Enter a valid amount." }, { status: 422 });
  if (!rate || rate <= 0)
    return NextResponse.json({ error: "Invalid exchange rate." }, { status: 422 });

  const supabase = getSupabase();

  // Compliance gate — FX conversions are outgoing in nature.
  const { data: activeCase } = await supabase
    .from("compliance_cases")
    .select("case_reference")
    .eq("profile_id", PROFILE_ID)
    .eq("status", "Awaiting Documents")
    .limit(1)
    .maybeSingle();
  if (activeCase) {
    return NextResponse.json(
      { error: `Conversions suspended — compliance case ${activeCase.case_reference} active.` },
      { status: 403 }
    );
  }

  // Load the sell-currency account.
  const { data: sellAccs } = await supabase
    .from("accounts")
    .select("id, balance, currency, label, is_primary")
    .eq("profile_id", PROFILE_ID)
    .eq("currency", sell_currency)
    .order("is_primary", { ascending: false })
    .limit(1);
  const sellAcc = sellAccs?.[0];
  if (!sellAcc)
    return NextResponse.json({ error: `No ${sell_currency} account found.` }, { status: 422 });

  const sellBalance = Number(sellAcc.balance);
  if (amount > sellBalance) {
    return NextResponse.json(
      { error: `Insufficient ${sell_currency} balance.` },
      { status: 422 }
    );
  }

  // Load (or create) the buy-currency account.
  let { data: buyAccs } = await supabase
    .from("accounts")
    .select("id, balance, currency, label, is_primary")
    .eq("profile_id", PROFILE_ID)
    .eq("currency", buy_currency)
    .order("is_primary", { ascending: false })
    .limit(1);
  let buyAcc = buyAccs?.[0];

  // Compute converted amount.
  const converted = Number((amount * rate).toFixed(2));
  const occurredAt = new Date().toISOString();
  const fxRef = `FX-${generateReference().slice(-8)}`;

  // 1. Debit sell account.
  const newSellBalance = Number((sellBalance - amount).toFixed(2));
  await supabase.from("accounts").update({ balance: newSellBalance }).eq("id", sellAcc.id);

  // 2. Credit buy account (create if missing).
  if (buyAcc) {
    const newBuyBalance = Number((Number(buyAcc.balance) + converted).toFixed(2));
    await supabase.from("accounts").update({ balance: newBuyBalance }).eq("id", buyAcc.id);
  } else {
    // Auto-open a new multi-currency wallet.
    const { data: newAcc, error: accErr } = await supabase
      .from("accounts")
      .insert({
        profile_id: PROFILE_ID,
        label: `${buy_currency} Current Account`,
        iban: `AE00 0220 0000 ${(Math.floor(Math.random() * 1e16) % 1e16).toString().padStart(16, "0").slice(0, 12)} ${buy_currency}`,
        bic: "CLBIAEADXXX",
        currency: buy_currency,
        balance: converted,
        is_primary: false,
        opened_at: occurredAt,
      })
      .select("id, balance, currency, label, is_primary")
      .single();
    if (accErr) return NextResponse.json({ error: accErr.message }, { status: 500 });
    buyAcc = newAcc;
  }

  // 3. Record two ledger entries linked by the FX reference.
  await supabase.from("transactions").insert([
    {
      profile_id: PROFILE_ID,
      account_id: sellAcc.id,
      type: "expense",
      counterparty: `FX → ${buy_currency}`,
      category: "FX Conversion",
      amount,
      currency: sell_currency,
      occurred_at: occurredAt,
      method: "FX",
      reference: fxRef,
      status: "Settled",
      logo: "FX",
      color_tone: "slate",
      memo: `Sold ${amount} ${sell_currency} @ ${rate.toFixed(4)} → ${converted} ${buy_currency}`,
    },
    {
      profile_id: PROFILE_ID,
      account_id: buyAcc!.id,
      type: "income",
      counterparty: `FX ← ${sell_currency}`,
      category: "FX Conversion",
      amount: converted,
      currency: buy_currency,
      occurred_at: occurredAt,
      method: "FX",
      reference: fxRef,
      status: "Settled",
      logo: "FX",
      color_tone: "emerald",
      memo: `Bought ${converted} ${buy_currency} @ ${rate.toFixed(4)} from ${amount} ${sell_currency}`,
    },
  ]);

  return NextResponse.json({
    ok: true,
    reference: fxRef,
    sold: { currency: sell_currency, amount },
    converted: { currency: buy_currency, amount: converted },
    rate,
    sellBalance: newSellBalance,
    buyBalance: Number(buyAcc!.balance),
  });
}
