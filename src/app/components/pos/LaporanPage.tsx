import { useState } from "react";
import { Header } from "./Header";
import { c } from "./colors";
import {
  Receipt, X, Printer,
  Users, Clock, Hash, Eye,
} from "lucide-react";
import { useAppStore } from "../../store/appStore";
import { fmtRp } from "../../lib/taxUtils";
import { getSavedUser, hasPermission } from "../../lib/api";

const PECAHAN = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100];

export function LaporanPage() {
  const user = getSavedUser();
  const { transactions, taxRate, shift } = useAppStore();
  const [showTutupKasir, setShowTutupKasir] = useState(false);
  const [cashCount, setCashCount] = useState<Record<number, number>>(
    Object.fromEntries(PECAHAN.map(p => [p, 0]))
  );
  const [startCash] = useState(shift.startCash);
  const [detailFilter, setDetailFilter] = useState<string>("all");
  const [expandedTxn, setExpandedTxn] = useState<string | null>(null);

  // ─── Computed stats ────────────────────────────────────────────
  const cashTxns = transactions.filter(t => t.payMethod === "cash");
  const qrisTxns = transactions.filter(t => t.payMethod === "qris");
  const transferTxns = transactions.filter(t => t.payMethod === "transfer");

  // Tutup kasir calculations
  const totalPhysical = PECAHAN.reduce((s, p) => s + p * (cashCount[p] || 0), 0);
  const cashRevenue = cashTxns.reduce((s, t) => s + t.total, 0);
  const expectedCash = startCash + cashRevenue;
  const cashDiff = totalPhysical - expectedCash;

  // Transaction filtering
  const filteredTxns = detailFilter === "all" ? transactions : transactions.filter(t => t.payMethod === detailFilter);

  const totalOmset = transactions.reduce((s, t) => s + t.total, 0);
  const totalTax = transactions.reduce((s, t) => s + t.taxAmt, 0);
  const totalNota = transactions.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "auto" }}>
      <Header title="Laporan" subtitle="Riwayat transaksi dan laporan tutup kasir." />

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>

        {/* Action Bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ padding: "8px 16px", borderRadius: "10px", background: c.primarySoft, color: c.primary, fontSize: "13px", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <Receipt size={14} /> Detail Transaksi
            </div>
          </div>
          {hasPermission(user, "laporan", "baru") && (
            <button onClick={() => setShowTutupKasir(true)}
              style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.error}, ${c.errorDark})`, color: "#fff", fontSize: "13px", cursor: "pointer", fontWeight: 700 }}>
              <Printer size={14} /> Tutup Kasir
            </button>
          )}
        </div>

        {/* Summary bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: c.cardBg, borderRadius: "12px", padding: "12px 18px", border: `1px solid ${c.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div>
              <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>Total Nota</p>
              <p style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: c.primary }}>{totalNota}</p>
            </div>
            <div style={{ width: 1, height: 30, background: c.borderLight }} />
            <div>
              <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>Total Pendapatan</p>
              <p style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: c.greenDark }}>{fmtRp(totalOmset)}</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: "4px" }}>
            {[["all", "Semua"], ["cash", "Tunai"], ["qris", "QRIS"], ["transfer", "Transfer"]].map(([val, lbl]) => (
              <button key={val} onClick={() => setDetailFilter(val)}
                style={{ padding: "5px 12px", borderRadius: "20px", border: `1px solid ${detailFilter === val ? c.primary : c.border}`, background: detailFilter === val ? c.primary : "transparent", color: detailFilter === val ? "#fff" : c.textSecondary, fontSize: "11px", cursor: "pointer", fontWeight: detailFilter === val ? 600 : 400 }}>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Transaction list */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {filteredTxns.length === 0 ? (
            <div style={{ textAlign: "center", padding: "50px", background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, color: c.textMuted }}>
              <Receipt size={36} color={c.border} strokeWidth={1.5} style={{ display: "block", margin: "0 auto 12px" }} />
              <p style={{ margin: 0, fontSize: "14px" }}>Belum ada transaksi</p>
              <p style={{ margin: "6px 0 0", fontSize: "12px" }}>Buat pesanan di POS untuk melihat data</p>
            </div>
          ) : filteredTxns.slice(0, 50).map(t => {
            const methodColor = t.payMethod === "cash" ? c.greenDark : t.payMethod === "qris" ? c.primary : "#C89820";
            const methodIcon = t.payMethod === "cash" ? "💵" : t.payMethod === "qris" ? "📱" : "🏦";
            const isExpanded = expandedTxn === t.id;
            return (
              <div key={t.id} onClick={() => setExpandedTxn(isExpanded ? null : t.id)}
                style={{ background: c.cardBg, borderRadius: "14px", border: `1.5px solid ${isExpanded ? c.primary + "40" : c.border}`, overflow: "hidden", cursor: "pointer", transition: "all 0.2s" }}>
                {/* Main row */}
                <div style={{ display: "flex", alignItems: "center", gap: "14px", padding: "14px 18px" }}>
                  <div style={{ width: 38, height: 38, borderRadius: "10px", background: methodColor + "15", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", flexShrink: 0 }}>
                    {methodIcon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
                      <span style={{ fontSize: "13px", fontWeight: 700, color: c.primary, fontFamily: "monospace" }}>{t.orderNo}</span>
                      <span style={{ fontSize: "10px", color: c.textMuted, background: c.pageBg, padding: "1px 7px", borderRadius: "10px" }}>{t.tableNo}</span>
                      <span style={{ fontSize: "10px", fontWeight: 600, color: methodColor, background: methodColor + "15", padding: "1px 7px", borderRadius: "10px" }}>
                        {t.payMethod === "cash" ? "Tunai" : t.payMethod === "qris" ? "QRIS" : "Transfer"}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: "10px", fontSize: "11px", color: c.textMuted }}>
                      <span><Hash size={10} style={{ verticalAlign: "middle" }} /> {t.items.reduce((s, i) => s + i.qty, 0)} item</span>
                      <span><Users size={10} style={{ verticalAlign: "middle" }} /> {t.customerName || "Walk-in"}</span>
                      <span><Clock size={10} style={{ verticalAlign: "middle" }} /> {new Date(t.timestamp).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: c.textPrimary }}>{fmtRp(t.total)}</p>
                    {t.discountPct > 0 && <p style={{ margin: 0, fontSize: "10px", color: c.greenDark }}>Diskon {t.discountPct}%</p>}
                  </div>
                  <Eye size={14} color={isExpanded ? c.primary : c.textMuted} />
                </div>
                {/* Expanded detail */}
                {isExpanded && (
                  <div style={{ padding: "0 18px 14px", borderTop: `1px solid ${c.borderLight}` }}>
                    <div style={{ padding: "12px 0 0" }}>
                      {t.items.map((item, idx) => (
                        <div key={idx} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: idx < t.items.length - 1 ? `1px solid ${c.borderLight}` : "none" }}>
                          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                            <span style={{ fontSize: "12px", fontWeight: 600, color: c.textPrimary }}>{item.name}</span>
                            <span style={{ fontSize: "10px", color: c.textMuted, background: c.pageBg, padding: "1px 6px", borderRadius: "6px" }}>{item.category}</span>
                          </div>
                          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                            <span style={{ fontSize: "11px", color: c.textMuted }}>{item.qty}x</span>
                            <span style={{ fontSize: "12px", fontWeight: 600, color: c.primary }}>{fmtRp(item.qty * item.price)}</span>
                          </div>
                        </div>
                      ))}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px", marginTop: "10px", padding: "10px 0 0", borderTop: `1px solid ${c.border}` }}>
                        {[
                          { label: "Subtotal", value: fmtRp(t.subtotal) },
                          { label: `Diskon (${t.discountPct}%)`, value: t.discountAmt > 0 ? `-${fmtRp(t.discountAmt)}` : "—" },
                          { label: `PPN (${taxRate}%)`, value: fmtRp(t.taxAmt) },
                          { label: "Total", value: fmtRp(t.total), bold: true },
                        ].map(row => (
                          <div key={row.label}>
                            <p style={{ margin: "0 0 1px", fontSize: "10px", color: c.textMuted }}>{row.label}</p>
                            <p style={{ margin: 0, fontSize: "13px", fontWeight: row.bold ? 800 : 600, color: row.bold ? c.primary : c.textPrimary }}>{row.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══ TUTUP KASIR MODAL ═══ */}
      {showTutupKasir && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, backdropFilter: "blur(6px)" }}
          onClick={() => setShowTutupKasir(false)}>
          <div style={{ background: c.cardBg, borderRadius: "20px", width: "600px", maxHeight: "90vh", overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.25)", display: "flex", flexDirection: "column" }}
            onClick={e => e.stopPropagation()}>

            <div style={{ padding: "20px 24px", background: `linear-gradient(135deg, ${c.error}18, ${c.errorSoft})`, borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: "0 0 2px", fontSize: "16px", fontWeight: 800, color: c.errorDark }}>Tutup Kasir</h3>
                <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Kasir: {shift.cashierName} · {shift.outletName}</p>
              </div>
              <button onClick={() => setShowTutupKasir(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={20} /></button>
            </div>

            <div style={{ overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Ringkasan Shift */}
              <div style={{ background: c.pageBg, borderRadius: "12px", padding: "16px", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", border: `1px solid ${c.border}` }}>
                <h4 style={{ margin: 0, fontSize: "11px", fontWeight: 700, color: c.textMuted, gridColumn: "span 3", textTransform: "uppercase", letterSpacing: "0.5px" }}>Ringkasan Shift</h4>
                {[
                  { label: "Total Nota", value: String(totalNota) + "x" },
                  { label: "Total Omset", value: fmtRp(totalOmset) },
                  { label: "Total PPN", value: fmtRp(totalTax) },
                  { label: "Via Tunai", value: fmtRp(cashTxns.reduce((s, t) => s + t.total, 0)) },
                  { label: "Via QRIS", value: fmtRp(qrisTxns.reduce((s, t) => s + t.total, 0)) },
                  { label: "Via Transfer", value: fmtRp(transferTxns.reduce((s, t) => s + t.total, 0)) },
                ].map(row => (
                  <div key={row.label} style={{ background: c.cardBg, borderRadius: "9px", padding: "10px 12px" }}>
                    <p style={{ margin: "0 0 2px", fontSize: "10px", color: c.textMuted }}>{row.label}</p>
                    <p style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: c.primary }}>{row.value}</p>
                  </div>
                ))}
              </div>

              {/* Hitung Uang Fisik */}
              <div style={{ background: c.pageBg, borderRadius: "12px", padding: "16px", border: `1px solid ${c.border}` }}>
                <h4 style={{ margin: "0 0 12px", fontSize: "11px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>Hitung Uang Fisik</h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 1fr", gap: "6px", alignItems: "center" }}>
                  {["PECAHAN", "LEMBAR", "TOTAL"].map(h => (
                    <span key={h} style={{ fontSize: "9px", fontWeight: 700, color: c.textMuted, textAlign: h === "TOTAL" ? "right" : h === "LEMBAR" ? "center" : "left" }}>{h}</span>
                  ))}
                  {PECAHAN.map(p => (
                    <div key={p} style={{ display: "contents" }}>
                      <span style={{ fontSize: "12px", color: c.textSecondary }}>{fmtRp(p)}</span>
                      <input type="number" min={0} value={cashCount[p] || ""}
                        onChange={e => setCashCount(prev => ({ ...prev, [p]: parseInt(e.target.value) || 0 }))}
                        style={{ textAlign: "center", padding: "4px 6px", borderRadius: "6px", border: `1px solid ${c.border}`, background: c.cardBg, fontSize: "12px", fontWeight: 700, color: c.textPrimary, outline: "none", width: "100%" }} />
                      <span style={{ fontSize: "12px", fontWeight: 600, color: c.primary, textAlign: "right" }}>
                        {p * (cashCount[p] || 0) > 0 ? fmtRp(p * (cashCount[p] || 0)) : "—"}
                      </span>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: "10px", padding: "10px 12px", background: c.cardBg, borderRadius: "9px", display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: c.textPrimary }}>Total Fisik</span>
                  <span style={{ fontSize: "15px", fontWeight: 800, color: c.primary }}>{fmtRp(totalPhysical)}</span>
                </div>
              </div>

              {/* Selisih Kas */}
              <div style={{ padding: "14px", borderRadius: "12px", background: cashDiff === 0 ? c.greenSoft : Math.abs(cashDiff) < 5000 ? c.warningSoft : c.errorSoft, border: `1px solid ${cashDiff === 0 ? c.greenDark : Math.abs(cashDiff) < 5000 ? c.warningDark : c.errorDark}30` }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
                  {[
                    { label: "Modal Awal", value: fmtRp(startCash), color: c.textPrimary },
                    { label: "Pendapatan Tunai", value: fmtRp(cashRevenue), color: c.greenDark },
                    { label: "Dana Diharapkan", value: fmtRp(expectedCash), color: c.primary },
                    { label: "Uang Fisik", value: fmtRp(totalPhysical), color: c.textPrimary },
                    { label: "Selisih", value: (cashDiff >= 0 ? "+" : "") + fmtRp(cashDiff), color: cashDiff === 0 ? c.greenDark : cashDiff > 0 ? c.primary : c.errorDark },
                    { label: "Status", value: cashDiff === 0 ? "✅ Sesuai" : cashDiff > 0 ? "⬆ Lebih" : "⬇ Kurang", color: cashDiff === 0 ? c.greenDark : cashDiff > 0 ? c.primary : c.errorDark },
                  ].map(row => (
                    <div key={row.label}>
                      <p style={{ margin: "0 0 2px", fontSize: "10px", color: c.textMuted }}>{row.label}</p>
                      <p style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: row.color }}>{row.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ padding: "16px 24px", borderTop: `1px solid ${c.border}`, display: "flex", gap: "8px", flexShrink: 0 }}>
              <button onClick={() => setShowTutupKasir(false)}
                style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>
                Batal
              </button>
              <button onClick={() => { window.print(); setTimeout(() => setShowTutupKasir(false), 500); }}
                style={{ flex: 3, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.error}, ${c.errorDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                <Printer size={15} /> Cetak Laporan Kasir & Tutup Shift
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
