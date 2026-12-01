"use client";

import { useState, useEffect } from "react";
import {
  Layers,
  Upload,
  Check,
  X,
  Loader2,
  FileText,
  Download,
} from "lucide-react";
import { SubPage } from "../SubPage";
import { CbiButton, CbiRow, CbiSectionTitle, HexagonIcon } from "../cbi";
import { useMbanking } from "@/lib/mbanking/store";
import { toast } from "@/lib/mbanking/toast";
import { cn } from "@/lib/utils";

interface BatchRun {
  id: string;
  reference: string;
  occurred_at: string;
  payment_count: number;
  total_amount: number;
  currency: string;
  status: string;
  file_name: string | null;
}

export function BatchPaymentsPage() {
  const accounts = useMbanking((s) => s.accounts);
  const hydrate = useMbanking((s) => s.hydrate);
  const complianceCase = useMbanking((s) => s.complianceCase);
  const [batches, setBatches] = useState<BatchRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Create form state
  const [fileName, setFileName] = useState("");
  const [paymentCount, setPaymentCount] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [note, setNote] = useState("");

  const usdAccount = accounts.find((a) => a.currency === "USD");
  useEffect(() => {
    if (!accountId && usdAccount) setAccountId(usdAccount.id);
  }, [usdAccount, accountId]);

  const fetchBatches = async () => {
    try {
      const res = await fetch("/api/batch-payments");
      const data = await res.json();
      if (res.ok) setBatches(data.batches ?? []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    // Auto-fill payment count and amount based on file name pattern
    // (in production this would parse the CSV/Excel)
    const inferred = file.name.match(/(\d+)\s*payments/i);
    if (inferred) setPaymentCount(inferred[1]);
    toast(`File selected: ${file.name}`, "info");
  };

  const submit = async () => {
    if (complianceCase) {
      toast("Outgoing transfers suspended due to compliance review.", "error");
      return;
    }
    const count = parseInt(paymentCount) || 0;
    const amount = parseFloat(totalAmount.replace(/,/g, "")) || 0;
    if (!fileName || count <= 0 || amount <= 0 || !accountId) {
      toast("Please upload a file and verify the details.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/batch-payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file_name: fileName,
          payment_count: count,
          total_amount: amount,
          currency: usdAccount?.currency || "USD",
          account_id: accountId,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Failed to create batch.", "error");
      } else {
        toast("Batch payment submitted for checker approval.", "success");
        setCreateOpen(false);
        setFileName("");
        setPaymentCount("");
        setTotalAmount("");
        setNote("");
        fetchBatches();
        hydrate();
      }
    } catch {
      toast("Network error.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SubPage title="Batch Payments" stepIndicator="Bulk Disbursements">
      <div className="flex flex-col gap-3 px-3 py-3">
        {/* Info card */}
        <div className="cbi-card px-3 py-3">
          <div className="flex items-center gap-3">
            <HexagonIcon width={56}>
              <Layers className="h-6 w-6" strokeWidth={1.6} />
            </HexagonIcon>
            <div>
              <p className="text-[14px] font-bold text-[#222222]">Bulk Payment Processing</p>
              <p className="mt-0.5 text-[11px] text-[#7F7F7F]">
                Upload CSV/Excel — multi-beneficiary SWIFT or SEPA disbursement
              </p>
            </div>
          </div>
        </div>

        {complianceCase && (
          <div className="border border-[#82134C]/40 bg-[#82134C]/[0.05] px-3 py-2.5">
            <p className="text-[12px] font-bold text-[#82134C]">
              Batch payments suspended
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
            New Batch Upload
          </span>
        </CbiButton>

        {/* Create form */}
        {createOpen && (
          <div className="cbi-card overflow-hidden">
            <div className="h-[18px] w-full bg-[#82134C]" />
            <div className="px-3 pb-3 pt-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-bold text-[#595959]">Upload Batch File</p>
                <button onClick={() => setCreateOpen(false)} aria-label="Close">
                  <X className="h-5 w-5 text-[#7F7F7F]" />
                </button>
              </div>
              <div className="mt-3 flex flex-col gap-4">
                {/* File upload */}
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Payment File (CSV / Excel)</label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 border-2 border-dashed border-[#D9D9D9] bg-[#FAFAFA] px-3 py-5 text-center active:opacity-70">
                    {fileName ? (
                      <span className="flex items-center gap-2 text-[12px] font-bold text-[#217A3B]">
                        <Check className="h-4 w-4" strokeWidth={2} />
                        {fileName}
                      </span>
                    ) : (
                      <span className="flex flex-col items-center gap-1 text-[12px] text-[#7F7F7F]">
                        <Upload className="h-6 w-6 text-[#7A1F3D]" strokeWidth={1.6} />
                        Tap to select .csv or .xlsx file
                      </span>
                    )}
                    <input
                      type="file"
                      className="hidden"
                      accept=".csv,.xlsx,.xls"
                      onChange={handleFile}
                    />
                  </label>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Payment Count</label>
                  <input
                    type="number"
                    value={paymentCount}
                    onChange={(e) => setPaymentCount(e.target.value)}
                    placeholder="e.g. 124"
                    className="w-full border-b border-[#E8306E] bg-white pb-2 pt-1 text-right font-mono text-[14px] font-bold text-[#222222] outline-none placeholder:font-normal placeholder:text-[#BFBFBF] focus:border-[#82134C]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#7F7F7F]">Total Amount</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value.replace(/[^0-9.,]/g, ""))}
                    placeholder="e.g. 1,240,500"
                    className="w-full border-b border-[#E8306E] bg-white pb-2 pt-1 text-right font-mono text-[14px] font-bold text-[#222222] outline-none placeholder:font-normal placeholder:text-[#BFBFBF] focus:border-[#82134C]"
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
                    placeholder="e.g. Supplier payments December"
                    className="w-full border-b border-[#D9D9D9] bg-white pb-2 pt-1 text-[13px] text-[#222222] outline-none placeholder:text-[#BFBFBF]"
                  />
                </div>
                <div className="border-t border-[#E5E5E5] pt-3">
                  <CbiRow label="File" value={fileName || "—"} />
                  <CbiRow label="Payments" value={paymentCount || "—"} />
                  <CbiRow
                    label="Total"
                    value={`${totalAmount || "—"} ${usdAccount?.currency || "USD"}`}
                    bold
                  />
                  <CbiRow label="Approval" value="Dual authorization required" />
                </div>
                <CbiButton onClick={submit} disabled={busy}>
                  {busy ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                      Submitting…
                    </span>
                  ) : (
                    "Submit Batch for Approval"
                  )}
                </CbiButton>
              </div>
            </div>
          </div>
        )}

        {/* History */}
        <CbiSectionTitle>Batch History</CbiSectionTitle>
        <div className="cbi-card">
          {loading ? (
            <p className="px-3 py-6 text-center text-[12px] text-[#9E9E9E]">Loading…</p>
          ) : batches.length === 0 ? (
            <p className="px-3 py-6 text-center text-[12px] text-[#9E9E9E]">
              No batch payments yet
            </p>
          ) : (
            batches.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-3 border-b border-[#E5E5E5] px-3 py-3 last:border-b-0"
              >
                <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center border border-[#D9D9D9] bg-white">
                  <Layers className="h-4 w-4 text-[#7A1F3D]" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-[#333333]">
                    {b.reference}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#7F7F7F]">
                    {b.file_name || "Batch file"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7F7F7F]">
                    {b.payment_count} payments ·{" "}
                    {b.total_amount.toLocaleString("en-AE", { maximumFractionDigits: 0 })} {b.currency}
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase text-[#9E9E9E]">
                    {new Date(b.occurred_at).toLocaleDateString("en-GB", {
                      day: "numeric", month: "short", year: "numeric",
                    })}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-[10px] font-bold uppercase",
                    b.status === "Completed" ? "text-[#217A3B]" : "text-[#82134C]"
                  )}
                >
                  {b.status}
                </span>
              </div>
            ))
          )}
        </div>

        <p className="px-1 text-[10.5px] leading-relaxed text-[#8C8C8C]">
          Batch payments support SWIFT MT103, SEPA XML (pain.001), and UAEFTS
          formats. All batches require dual-authorization (maker-checker) before
          disbursement. Maximum 5,000 payments per file.
        </p>
      </div>
    </SubPage>
  );
}
