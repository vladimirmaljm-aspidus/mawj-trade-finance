"use client";

import { SubPage } from "../SubPage";
import { useMbanking } from "@/lib/mbanking/store";
import { formatEUR } from "@/lib/mbanking/format";

function aedEquivalent(amount: number, currency: string, rates: { base: string; quote: string; rate: number }[]): number {
  if (currency === "AED") return amount;
  const r = rates.find((x) => x.base === currency && x.quote === "AED")?.rate;
  if (r) return amount * r;
  if (currency === "EUR") return amount * 3.9545;
  if (currency === "USD") return amount * 3.6725;
  return amount;
}

function fmtAed(amount: number): string {
  return new Intl.NumberFormat("en-AE", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function AnalyticsPage() {
  const transactions = useMbanking((s) => s.transactions);
  const fxRates = useMbanking((s) => s.fxRates);

  // Convert every tx to AED-equivalent before aggregating so multi-currency
  // data is comparable on a single axis.
  const incomeAed = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + aedEquivalent(t.amount, t.currency, fxRates), 0);
  const expensesAed = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + aedEquivalent(t.amount, t.currency, fxRates), 0);
  const net = incomeAed - expensesAed;
  const incomePct = incomeAed > 0 ? Math.round((incomeAed / (incomeAed + expensesAed)) * 100) : 0;

  // Category breakdown for expenses (AED-equivalent).
  const byCategory = transactions
    .filter((t) => t.type === "expense")
    .reduce<Record<string, number>>((acc, t) => {
      const aed = aedEquivalent(t.amount, t.currency, fxRates);
      acc[t.category] = (acc[t.category] ?? 0) + aed;
      return acc;
    }, {});
  const categories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const maxCat = categories[0]?.[1] ?? 1;

  // Per-currency breakdown.
  const byCurrency = transactions.reduce<Record<string, { in: number; out: number }>>((acc, t) => {
    if (!acc[t.currency]) acc[t.currency] = { in: 0, out: 0 };
    if (t.type === "income") acc[t.currency].in += t.amount;
    else acc[t.currency].out += t.amount;
    return acc;
  }, {});

  return (
    <SubPage title="Data Insights">
      <div className="px-3 py-3">
        {/* Cashflow — AED equivalent */}
        <div className="cbi-card px-3 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-bold text-[#595959]">Cashflow (Period)</p>
            <span className="rounded bg-[#F7F7F7] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#7F7F7F]">
              AED Eq.
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-[#E5E5E5] pt-2">
            <span className="flex items-center gap-2 text-[12.5px] text-[#7F7F7F]">
              <span className="h-[8px] w-[8px] bg-[#000F32]" /> Money In
            </span>
            <span className="text-[16px] font-bold text-[#217A3B]">+{fmtAed(incomeAed)}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="flex items-center gap-2 text-[12.5px] text-[#7F7F7F]">
              <span className="h-[8px] w-[8px] bg-[#82134C]" /> Money Out
            </span>
            <span className="text-[16px] font-bold text-[#222222]">−{fmtAed(expensesAed)}</span>
          </div>
          {/* Flat proportional bar */}
          <div className="mt-3 h-[6px] w-full bg-[#E5E5E5]">
            <div className="h-full bg-[#000F32]" style={{ width: `${incomePct}%` }} />
          </div>
          <div className="mt-3 flex items-center justify-between bg-[#F7F7F7] px-2.5 py-2">
            <span className="text-[11px] uppercase text-[#7F7F7F]">Net Flow</span>
            <span
              className={
                net >= 0
                  ? "text-[13px] font-bold text-[#217A3B]"
                  : "text-[13px] font-bold text-[#82134C]"
              }
            >
              {net >= 0 ? "+" : "−"}
              {fmtAed(Math.abs(net))}
            </span>
          </div>
        </div>

        {/* Category breakdown */}
        <div className="mt-3 cbi-card px-3 py-3">
          <p className="text-[15px] font-bold text-[#595959]">Spend by Category</p>
          {categories.length === 0 ? (
            <p className="mt-2 border-t border-[#E5E5E5] pt-2 py-6 text-center text-[12px] text-[#9E9E9E]">
              No expenses recorded
            </p>
          ) : (
            <div className="mt-2 flex flex-col gap-2.5 border-t border-[#E5E5E5] pt-2">
              {categories.map(([cat, amt]) => (
                <div key={cat}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[12px] text-[#595959]">{cat}</span>
                    <span className="text-[12px] font-bold text-[#222222]">
                      AED {fmtAed(amt)}
                    </span>
                  </div>
                  <div className="h-[5px] w-full bg-[#E5E5E5]">
                    <div
                      className="h-full bg-[#7A1F3D]"
                      style={{ width: `${Math.max(4, (amt / maxCat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Per-currency breakdown */}
        <div className="mt-3 cbi-card px-3 py-3">
          <p className="text-[15px] font-bold text-[#595959]">By Currency</p>
          <div className="mt-2 border-t border-[#E5E5E5] pt-2">
            {Object.entries(byCurrency).map(([cur, v]) => (
              <div
                key={cur}
                className="flex items-center justify-between border-b border-[#F0F0F0] py-1.5 last:border-b-0"
              >
                <span className="text-[12px] font-bold text-[#333333]">{cur}</span>
                <span className="font-mono text-[11.5px] text-[#7F7F7F]">
                  <span className="text-[#217A3B]">+{v.in.toLocaleString("en-AE", { maximumFractionDigits: 0 })}</span>
                  {" / "}
                  <span className="text-[#82134C]">−{v.out.toLocaleString("en-AE", { maximumFractionDigits: 0 })}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SubPage>
  );
}
