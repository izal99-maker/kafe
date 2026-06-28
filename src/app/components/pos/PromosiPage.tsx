import { useState, useEffect } from "react";
import { Header } from "./Header";
import { c } from "./colors";
import { Tag, Ticket, Plus, X, CheckCircle2, Clock, Edit2, Trash2, Copy, Lock } from "lucide-react";
import { api } from "../../lib/api";

// ─── Types ───────────────────────────────────────────────────────

interface Promotion {
  id: number;
  name: string;
  type: "discount_pct" | "discount_amt" | "voucher" | "buy_x_get_y";
  value: number;
  min_purchase: number;
  start_date: string | null;
  end_date: string | null;
  is_active: number;
  usage_count: number;
  max_usage: number | null;
  applicable_products: string[];
  applicable_categories: string[];
  created_at: string;
}

const statusMap: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  active: { label: "Aktif", color: c.greenDark, bg: c.greenSoft, icon: CheckCircle2 },
  expired: { label: "Kedaluwarsa", color: c.textMuted, bg: c.borderLight, icon: Clock },
  exhausted: { label: "Habis", color: c.errorDark, bg: c.errorSoft, icon: X },
  inactive: { label: "Nonaktif", color: c.textMuted, bg: c.borderLight, icon: Clock },
};

function deriveStatus(p: Promotion): string {
  if (!p.is_active) return "inactive";
  if (p.max_usage && p.usage_count >= p.max_usage) return "exhausted";
  if (p.end_date && new Date(p.end_date) < new Date()) return "expired";
  return "active";
}

const fmt = (v: number) => "Rp " + v.toLocaleString("id-ID");

// ─── Component ───────────────────────────────────────────────────

export function PromosiPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"campaign" | "voucher">("campaign");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<"percentage" | "fixed">("percentage");
  const [formValue, setFormValue] = useState("");
  const [formMinPurchase, setFormMinPurchase] = useState("");
  const [formStartDate, setFormStartDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formMaxUsage, setFormMaxUsage] = useState("");

  // ─── Data fetch ─────────────────────────────────────────────────

  useEffect(() => {
    loadPromotions();
  }, []);

  const loadPromotions = async () => {
    try {
      const res = await api.get<Promotion[]>("/api/promotions");
      setPromotions(res);
    } catch (err) {
      console.error("Gagal memuat promosi:", err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Derived data ──────────────────────────────────────────────

  const campaigns = promotions.filter(p => p.type !== "voucher");
  const vouchers = promotions.filter(p => p.type === "voucher");

  const campaignStats = [
    { label: "Kampanye Aktif", value: campaigns.filter(p => deriveStatus(p) === "active").length, color: c.primary, bg: c.primarySoft },
    { label: "Total Penggunaan", value: campaigns.reduce((a, p) => a + p.usage_count, 0).toLocaleString(), color: c.green, bg: c.greenSoft },
    { label: "Total Kampanye", value: campaigns.length, color: "#C89820", bg: "#FDF4D0" },
  ];

  const voucherStats = [
    { label: "Voucher Aktif", value: vouchers.filter(p => deriveStatus(p) === "active").length, color: c.primary, bg: c.primarySoft },
    { label: "Total Klaim", value: vouchers.reduce((a, p) => a + p.usage_count, 0).toLocaleString(), color: c.green, bg: c.greenSoft },
    { label: "Total Voucher", value: vouchers.length, color: "#C89820", bg: "#FDF4D0" },
  ];

  // ─── Handlers ──────────────────────────────────────────────────

  const resetForm = () => {
    setFormName("");
    setFormType("percentage");
    setFormValue("");
    setFormMinPurchase("");
    setFormStartDate("");
    setFormEndDate("");
    setFormMaxUsage("");
    setEditingId(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = (p: Promotion) => {
    setEditingId(p.id);
    setFormName(p.name);
    setFormType(p.type === "discount_pct" || p.type === "buy_x_get_y" ? "percentage" : "fixed");
    setFormValue(String(p.value));
    setFormMinPurchase(String(p.min_purchase));
    setFormStartDate(p.start_date || "");
    setFormEndDate(p.end_date || "");
    setFormMaxUsage(p.max_usage ? String(p.max_usage) : "");
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formName || !formValue) return alert("Nama dan nilai diskon wajib diisi");

    // Map frontend type to backend type
    let backendType: Promotion["type"];
    if (activeTab === "voucher") {
      backendType = "voucher";
    } else {
      backendType = formType === "percentage" ? "discount_pct" : "discount_amt";
    }

    const payload = {
      name: formName,
      type: backendType,
      value: parseFloat(formValue),
      min_purchase: parseFloat(formMinPurchase) || 0,
      start_date: formStartDate || null,
      end_date: formEndDate || null,
      max_usage: formMaxUsage ? parseInt(formMaxUsage) : null,
    };

    try {
      if (editingId) {
        await api.put(`/api/promotions/${editingId}`, payload);
      } else {
        await api.post("/api/promotions", payload);
      }
      setShowModal(false);
      resetForm();
      loadPromotions();
    } catch (err: any) {
      alert(err.message || "Gagal menyimpan promosi");
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Nonaktifkan promosi ini?")) return;
    try {
      await api.delete(`/api/promotions/${id}`);
      loadPromotions();
    } catch (err) {
      console.error(err);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      // Could use toast here
    }).catch(() => {});
  };

  const formatDate = (d: string | null) => {
    if (!d) return "-";
    return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  };

  // ─── Render ────────────────────────────────────────────────────

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <Header title="Promosi" subtitle="Buat dan kelola kampanye promosi serta voucher diskon." />

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Tabs */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "4px", background: c.surface, padding: "4px", borderRadius: "12px", border: `1px solid ${c.border}` }}>
            {(["campaign", "voucher"] as const).map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                style={{ padding: "8px 20px", borderRadius: "9px", border: "none", background: activeTab === tab ? c.primary : "transparent", color: activeTab === tab ? "#fff" : c.textSecondary, fontSize: "13px", fontWeight: activeTab === tab ? 600 : 400, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", boxShadow: activeTab === tab ? `0 4px 10px ${c.primaryGlow}` : "none" }}>
                {tab === "campaign" ? <Tag size={13} /> : <Ticket size={13} />}
                {tab === "campaign" ? "Kampanye / Promo" : "Voucher"}
              </button>
            ))}
          </div>
          <button onClick={openCreate}
            style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", cursor: "pointer", fontWeight: 600, boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
            <Plus size={14} /> {activeTab === "campaign" ? "Buat Kampanye" : "Buat Voucher"}
          </button>
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" }}>
          {(activeTab === "campaign" ? campaignStats : voucherStats).map((s) => (
            <div key={s.label} style={{ background: c.cardBg, borderRadius: "12px", padding: "16px 20px", border: `1px solid ${c.border}`, display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: s.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Tag size={18} color={s.color} strokeWidth={1.8} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>{s.label}</p>
                <p style={{ margin: "2px 0 0", fontSize: "22px", fontWeight: 800, color: s.color }}>{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        {loading && (
          <div style={{ textAlign: "center", padding: "40px", color: c.textMuted, fontSize: "13px" }}>Memuat data promosi...</div>
        )}

        {/* ═══ CAMPAIGNS ═══ */}
        {!loading && activeTab === "campaign" && (
          campaigns.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px", color: c.textMuted, fontSize: "13px" }}>Belum ada kampanye. Klik "Buat Kampanye" untuk membuat yang baru.</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "14px" }}>
              {campaigns.map((camp) => {
                const status = deriveStatus(camp);
                const st = statusMap[status];
                const isPercent = camp.type === "discount_pct" || camp.type === "buy_x_get_y";
                return (
                  <div key={camp.id}
                    style={{ background: c.cardBg, borderRadius: "16px", border: `1.5px solid ${status === "active" ? c.primary + "30" : c.border}`, overflow: "hidden", boxShadow: "0 2px 10px rgba(42,189,185,0.06)" }}>
                    <div style={{ padding: "16px 18px 14px", background: status === "active" ? `linear-gradient(135deg, ${c.primarySoft}, ${c.greenLight})` : c.pageBg, borderBottom: `1px solid ${c.borderLight}` }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px" }}>
                            <st.icon size={12} color={st.color} />
                            <span style={{ fontSize: "10px", fontWeight: 700, color: st.color, background: st.bg, padding: "2px 8px", borderRadius: "20px" }}>{st.label}</span>
                          </div>
                          <h4 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>{camp.name}</h4>
                          <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>
                            {camp.applicable_categories.length > 0 ? camp.applicable_categories.join(", ") : "Semua Produk"}
                          </p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <p style={{ margin: "0 0 2px", fontSize: "24px", fontWeight: 800, color: c.primary }}>
                            {isPercent ? `${camp.value}%` : fmt(camp.value)}
                          </p>
                          <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>Diskon</p>
                        </div>
                      </div>
                    </div>
                    <div style={{ padding: "12px 18px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "12px" }}>
                        <div style={{ padding: "8px 10px", borderRadius: "9px", background: c.pageBg }}>
                          <p style={{ margin: "0 0 2px", fontSize: "10px", color: c.textMuted }}>Min. Order</p>
                          <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: c.textPrimary }}>
                            {camp.min_purchase > 0 ? fmt(camp.min_purchase) : "Tanpa Min."}
                          </p>
                        </div>
                        <div style={{ padding: "8px 10px", borderRadius: "9px", background: c.pageBg }}>
                          <p style={{ margin: "0 0 2px", fontSize: "10px", color: c.textMuted }}>Penggunaan</p>
                          <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: c.primary }}>{camp.usage_count}x</p>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "4px", marginBottom: "12px" }}>
                        <Clock size={11} color={c.textMuted} />
                        <span style={{ fontSize: "11px", color: c.textMuted }}>
                          {formatDate(camp.start_date)} — {formatDate(camp.end_date)}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button onClick={() => openEdit(camp)}
                          style={{ flex: 1, padding: "7px", borderRadius: "8px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "12px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                          <Edit2 size={11} /> Edit
                        </button>
                        <button onClick={() => handleDelete(camp.id)}
                          style={{ flex: 1, padding: "7px", borderRadius: "8px", border: `1px solid ${c.errorSoft}`, background: c.errorSoft, color: c.errorDark, fontSize: "12px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                          <Trash2 size={11} /> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* ═══ VOUCHERS ═══ */}
        {!loading && activeTab === "voucher" && (
          vouchers.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px", color: c.textMuted, fontSize: "13px" }}>Belum ada voucher. Klik "Buat Voucher" untuk membuat yang baru.</div>
          ) : (
            <div style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 1fr 60px", padding: "10px 20px", background: c.pageBg, borderBottom: `1px solid ${c.borderLight}` }}>
                {["Kode", "Diskon", "Min. Order", "Kuota", "Status", "Kedaluwarsa", ""].map((h) => (
                  <span key={h} style={{ fontSize: "10px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</span>
                ))}
              </div>
              {vouchers.map((v, i) => {
                const status = deriveStatus(v);
                const st = statusMap[status];
                const usedPct = v.max_usage ? (v.usage_count / v.max_usage) * 100 : 0;
                return (
                  <div key={v.id}
                    style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 1fr 60px", padding: "14px 20px", borderBottom: i < vouchers.length - 1 ? `1px solid ${c.borderLight}` : "none", alignItems: "center", cursor: "pointer", transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.background = c.pageBg}
                    onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.background = "transparent"}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div style={{ padding: "4px 10px", borderRadius: "7px", background: c.primarySoft, border: `1px dashed ${c.primary}60` }}>
                        <span style={{ fontSize: "12px", fontWeight: 800, color: c.primary, fontFamily: "monospace", letterSpacing: "1px" }}>{v.name}</span>
                      </div>
                      <button onClick={() => copyCode(v.name)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted, padding: "2px" }}>
                        <Copy size={11} />
                      </button>
                    </div>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: c.textPrimary }}>
                      {v.type === "voucher" && v.value < 100 ? `${v.value}%` : fmt(v.value)}
                    </span>
                    <span style={{ fontSize: "12px", color: c.textSecondary }}>{fmt(v.min_purchase)}</span>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <span style={{ fontSize: "11px", color: c.textSecondary }}>{v.usage_count}/{v.max_usage || "∞"}</span>
                        {v.max_usage && <span style={{ fontSize: "11px", color: c.textMuted }}>{usedPct.toFixed(0)}%</span>}
                      </div>
                      {v.max_usage && (
                        <div style={{ height: "4px", borderRadius: "2px", background: c.borderLight, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${Math.min(usedPct, 100)}%`, background: usedPct >= 100 ? c.errorDark : c.primary, borderRadius: "2px" }} />
                        </div>
                      )}
                    </div>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, color: st.color, background: st.bg, padding: "2px 9px", borderRadius: "20px", width: "fit-content" }}>
                      <st.icon size={10} />{st.label}
                    </span>
                    <span style={{ fontSize: "11px", color: c.textMuted }}>{formatDate(v.end_date)}</span>
                    <div style={{ display: "flex", gap: "4px" }}>
                      <button onClick={() => openEdit(v)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><Edit2 size={13} /></button>
                      <button onClick={() => handleDelete(v.id)} style={{ background: "none", border: "none", cursor: "pointer", color: c.error }}><Trash2 size={13} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* ═══ CREATE / EDIT MODAL ═══ */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }} onClick={() => { setShowModal(false); resetForm(); }}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "500px", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {activeTab === "campaign" ? <Tag size={16} color={c.primary} /> : <Ticket size={16} color={c.primary} />}
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>
                  {editingId ? "Edit" : "Buat"} {activeTab === "campaign" ? "Kampanye" : "Voucher"} {editingId ? "" : "Baru"}
                </h3>
              </div>
              <button onClick={() => { setShowModal(false); resetForm(); }} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px", maxHeight: "70vh", overflowY: "auto" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>
                  {activeTab === "campaign" ? "Nama Kampanye" : "Nama / Kode Voucher"}
                </label>
                <input value={formName} onChange={e => setFormName(e.target.value)}
                  placeholder={activeTab === "campaign" ? "Contoh: Happy Hour Weekend" : "Contoh: KAFE20"}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary, letterSpacing: activeTab === "voucher" ? "1px" : "normal", fontWeight: activeTab === "voucher" ? 700 : 400 }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Tipe Diskon</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[{ id: "percentage", label: "Persentase (%)" }, { id: "fixed", label: "Nominal (Rp)" }].map((t) => (
                    <button key={t.id} onClick={() => setFormType(t.id as "percentage" | "fixed")}
                      style={{ flex: 1, padding: "10px", borderRadius: "9px", border: `2px solid ${formType === t.id ? c.primary : c.border}`, background: formType === t.id ? c.primarySoft : "transparent", color: formType === t.id ? c.primary : c.textSecondary, fontSize: "12px", cursor: "pointer", fontWeight: formType === t.id ? 600 : 400 }}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>
                    Nilai Diskon {formType === "percentage" ? "(%)" : "(Rp)"}
                  </label>
                  <input type="number" value={formValue} onChange={e => setFormValue(e.target.value)} placeholder="0"
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Min. Order (Rp)</label>
                  <input type="number" value={formMinPurchase} onChange={e => setFormMinPurchase(e.target.value)} placeholder="0"
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Tanggal Mulai</label>
                  <input type="date" value={formStartDate} onChange={e => setFormStartDate(e.target.value)}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Tanggal Berakhir</label>
                  <input type="date" value={formEndDate} onChange={e => setFormEndDate(e.target.value)}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              </div>
              {activeTab === "voucher" && (
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Batas Penggunaan</label>
                  <input type="number" value={formMaxUsage} onChange={e => setFormMaxUsage(e.target.value)} placeholder="Contoh: 100"
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button onClick={() => { setShowModal(false); resetForm(); }} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleSave} style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
                  {editingId ? "Simpan Perubahan" : "Simpan & Aktifkan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
