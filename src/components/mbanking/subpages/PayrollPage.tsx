"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Calendar,
  Upload,
  Check,
  X,
  Loader2,
  FileText,
  ChevronRight,
} from "lucide-react";
import { SubPage } from "../SubPage";
import { CbiButton, CbiRow, CbiSectionTitle, HexagonIcon } from "../cbi";
import { useMbanking } from "@/lib/mbanking/store";
import { toast } from "@/lib/mbanking/toast";
import { cn } from "@/lib/utils";

interface PayrollRun {
  id: string;
  reference: string;
  month: string;
  employee_count: number;
  total_gross: number;
  currency: string;
  status: string;
  occurred_at: string;
}

const MONTHS = [
  "2026-12", "2026-11", "2026-10", "2026-09", "2026-08", "2026-07",
];

export function PayrollPage() {
  const accounts = useMbanking((s) => s.accounts);
  const hydrate = useMbanking((s) => s.hydrate);
  const complianceCase = useMbanking((s) => s.complianceCase);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Create form state
  const [month, setMonth] = useState(MONTHS[0]);
  const [employeeCount, setEmployeeCount] = useState("47");
  const [totalGross, setTotalGross] = useState("285,400");
  const [accountId, setAccountId] = useState("");
  const [note, setNote] = useState("");

  const aedAccount = accounts.find((a) => a.currency === "AED");
  useEffect(() => {
    if (!accountId && aedAccount) setAccountId(aedAccount.id);
  }, [aedAccount, accountId]);

  const fetchRuns = async () => {
    try {
      const res = await fetch("/api/payroll");
      const data = await res.json();
      if (res.ok) setRuns(data.runs ?? []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRuns();
  }, []);

  const submit = async () => {
    if (complianceCase) {
      toast("Outgoing transfers suspended due to compliance review.", "error");
      return;
    }
    const count = parseInt(employeeCount) || 0;
    const gross = parseFloat(totalGross.replace(/,/g, "")) || 0;
    if (count <= 0 || gross <= 0 || !accountId) {
      toast("Please fill in all fields correctly.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          employee_count: count,
          total_gross: gross,
          currency: "AED",
          account_id: accountId,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Failed to create payroll run.", "error");
      } else {
        toast(
          data.requires_approval
            ? "Payroll run submitted for checker approval."
            : "Payroll run processed successfully.",
          "success"
        );
        setCreateOpen(false);
        setNote("");
        fetchRuns();
        hydrate();
      }
    } catch {
      toast("Network error.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SubPage title="Payroll (WPS)" stepIndicator="Wage Protection System">
      <div className="flex flex-col gap-3 px-3 py-3">
        {/* Info card */}
        <div className="cbi-card px-3 py-3">
          <div className="flex items-center gap-3">
            <HexagonIcon width={56}>
              <Users className="h-6 w-6" strokeWidth={1.6} />
            </HexagonIcon>
            <div>
              <p className="text-[14px] font-bold text-[#222222]">WPS Salary Processing</p>
              <p className="mt-0.5 text-[11px] text-[#7F7F7F]">
                UAE Wage Protection System — SIF file generation & disbursement
              </p>
            </div>
          </div>
        </div>

        {complianceCase && (
          <div className="border border-[#82134C]/40 bg-[#82134C]/[0.05] px-3 py-2.5">
            <p className="text-[12px] font-bold text-[#82134C]">
              Payroll runs suspended
            </p>
            <p className="mt-0.5 text-[11px] text-[#7F7F7F]">
              Outgoing transfers are suspended due to an active compliance review.
            </p>
          </div>
        )}

        {/* Create button */}
        <CbiButton onClick={() => setCreateOpen(true)} disabled={!!complianceCase}>
          <span className="flex items-center justify-center gap-1.5">
            <Upload className="h-4 w-4" strokeWidth={2} />
            New Payroll Run
          </span>
        </CbiButton>

        {/* Create form */}
        {createOpen && (
          <div className="cbi-card overflow-hidden">
            <div className="h-[18px] w-full bg-[#82134C]" />
            <div className="px-3 pb-3 pt-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-bold text-[#595959]">New WPS Run</p>
                <button onClick={() => setCreateOpen(false)} aria-label="Close">
                  <X className="h-5 w-5 text-[#7F7F7F]" />
                </button>
              </div>
              <div className="mt-3 flex flex-col gap-4">
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Salary Month</label>
                  <div className="relative">
                    <select
                      value={month}
                      onChange={(e) => setMonth(e.target.value)}
                      className="w-full appearance-none border border-[#D9D9D9] bg-white px-2.5 py-2.5 text-[13px] text-[#222222] outline-none"
                    >
                      {MONTHS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <Calendar className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F7F7F]" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Employee Count</label>
                  <input
                    type="number"
                    value={employeeCount}
                    onChange={(e) => setEmployeeCount(e.target.value)}
                    className="w-full border-b border-[#E8306E] bg-white pb-2 pt-1 text-right font-mono text-[14px] font-bold text-[#222222] outline-none focus:border-[#82134C]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Total Gross (AED)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={totalGross}
                    onChange={(e) => setTotalGross(e.target.value.replace(/[^0-9.,]/g, ""))}
                    className="w-full border-b border-[#E8306E] bg-white pb-2 pt-1 text-right font-mono text-[14px] font-bold text-[#222222] outline-none focus:border-[#82134C]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Debit Account</label>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full appearance-none border border-[#D9D9D9] bg-white px-2.5 py-2.5 text-[13px] text-[#222222] outline-none"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} — {a.currency}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Note (optional)</label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. December salaries"
                    className="w-full border-b border-[#D9D9D9] bg-white pb-2 pt-1 text-[13px] text-[#222222] outline-none placeholder:text-[#BFBFBF]"
                  />
                </div>
                <div className="border-t border-[#E5E5E5] pt-3">
                  <CbiRow label="Month" value={month} />
                  <CbiRow label="Employees" value={employeeCount} />
                  <CbiRow label="Total Gross" value={`AED ${totalGross}`} bold />
                  <CbiRow
                    label="Threshold"
                    value="AED 250,000+ requires checker approval"
                  />
                </div>
                <CbiButton onClick={submit} disabled={busy}>
                  {busy ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                      Submitting…
                    </span>
                  ) : (
                    "Submit Payroll Run"
                  )}
                </CbiButton>
              </div>
            </div>
          </div>
        )}

        {/* History */}
        <CbiSectionTitle>Payroll History</CbiSectionTitle>
        <div className="cbi-card">
          {loading ? (
            <p className="px-3 py-6 text-center text-[12px] text-[#9E9E9E]">Loading…</p>
          ) : runs.length === 0 ? (
            <p className="px-3 py-6 text-center text-[12px] text-[#9E9E9E]">
              No payroll runs yet
            </p>
          ) : (
            runs.map((r) => (
              <div
                key={r.id}
                className="flex items-center gap-3 border-b border-[#E5E5E5] px-3 py-3 last:border-b-0"
              >
                <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center border border-[#D9D9D9] bg-white">
                  <FileText className="h-4 w-4 text-[#7A1F3D]" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-[#333333]">
                    {r.reference}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7F7F7F]">
                    {r.employee_count} employees ·{" "}
                    {r.total_gross.toLocaleString("en-AE", { maximumFractionDigits: 0 })} {r.currency}
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase text-[#9E9E9E]">
                    {new Date(r.occurred_at).toLocaleDateString("en-GB", {
                      day: "numeric", month: "short", year: "numeric",
                    })}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-[10px] font-bold uppercase",
                    r.status === "Completed" ? "text-[#217A3B]" : "text-[#82134C]"
                  )}
                >
                  {r.status}
                </span>
              </div>
            ))
          )}
        </div>

        <p className="px-1 text-[10.5px] leading-relaxed text-[#8C8C8C]">
          WPS (Wage Protection System) is mandatory under UAE Ministry of Human
          Resources. Salaries are disbursed via SIF file to employees&apos; bank
          accounts through the CBUAE central switch.
        </p>
      </div>
    </SubPage>
  );
}
