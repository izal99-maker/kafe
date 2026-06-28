import { useState } from "react";
import { Header } from "./Header";
import { c } from "./colors";
import { Search, Plus, MoreVertical, MapPin, Phone, Mail, Edit2, Trash2, Store, User, X, Star, Lock } from "lucide-react";
import { api } from "../../lib/api";
import { useAppStore, Customer } from "../../store/appStore";

const tierConfig: Record<string, { color: string; bg: string }> = {
  Bronze: { color: "#A07040", bg: "#F5EDE0" },
  Silver: { color: "#6A7A8A", bg: "#EEF1F4" },
  Gold: { color: "#C89820", bg: "#FDF4D0" },
  Platinum: { color: c.primaryDeep, bg: c.primarySoft },
};

const fmt = (v: number) => "Rp " + (v || 0).toLocaleString("id-ID");

function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, boxShadow: "0 2px 10px rgba(42,189,185,0.06)", overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${c.borderLight}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: c.textPrimary }}>{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export function MasterDataPage() {
  const { customers, addCustomer } = useAppStore();
  const [activeTab, setActiveTab] = useState<"customer" | "outlet">("customer");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Form State
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");

  // ─── Computed Stats from real data ──────────────────────────────
  const totalCustomers = customers.length;
  const activeMembers = customers.filter(cu => (cu.visitCount || 0) > 0).length;
  const totalPoints = customers.reduce((a, cu) => a + (cu.points || 0), 0);
  const avgSpend = totalCustomers > 0 ? Math.round(customers.reduce((a, cu) => a + (cu.totalSpend || 0), 0) / Math.max(totalCustomers, 1)) : 0;

  const resetForm = () => {
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    setEditingCustomer(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = (cu: Customer) => {
    setEditingCustomer(cu);
    setNewName(cu.name);
    setNewPhone(cu.whatsapp);
    setNewEmail(cu.email);
    setShowModal(true);
  };

  const handleSaveCustomer = async () => {
    if (!newName || !newPhone) return alert("Nama dan Nomor HP wajib diisi");
    try {
      if (editingCustomer) {
        // Update existing customer
        await api.put(`/api/customers/${editingCustomer.id}`, {
          name: newName,
          whatsapp: newPhone,
          email: newEmail,
        });
        // Refresh page data by reloading
        window.location.reload();
      } else {
        // Create new customer
        addCustomer({
          name: newName,
          whatsapp: newPhone,
          email: newEmail,
          address: "-",
          tier: "Bronze",
          points: 0,
          referral: "",
          joinDate: new Date().toISOString().slice(0, 10),
          totalSpend: 0,
          visitCount: 0
        });
      }
      setShowModal(false);
      resetForm();
    } catch (err) {
      alert("Gagal menyimpan pelanggan");
      console.error(err);
    }
  };

  const handleDeleteCustomer = async (id: number) => {
    if (!confirm("Hapus pelanggan ini?")) return;
    try {
      await api.delete(`/api/customers/${id}`);
      window.location.reload();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredCust = customers.filter((cu) =>
    cu.name.toLowerCase().includes(search.toLowerCase()) ||
    cu.whatsapp.includes(search) ||
    cu.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <Header title="Master Data" subtitle="Kelola data pelanggan dan outlet bisnis Anda." />

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px", background: c.surface, padding: "4px", borderRadius: "12px", width: "fit-content", border: `1px solid ${c.border}` }}>
          {(["customer", "outlet"] as const).map((tab) => {
            const isLocked = tab === "outlet";
            return (
              <button
                key={tab}
                onClick={() => { if (!isLocked) { setActiveTab(tab); setSearch(""); } }}
                style={{
                  padding: "8px 20px",
                  borderRadius: "9px",
                  border: "none",
                  background: activeTab === tab && !isLocked ? c.primary : "transparent",
                  color: isLocked ? c.textMuted : (activeTab === tab ? "#fff" : c.textSecondary),
                  fontSize: "13px",
                  fontWeight: activeTab === tab && !isLocked ? 600 : 400,
                  cursor: isLocked ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.15s",
                  boxShadow: activeTab === tab && !isLocked ? `0 4px 10px ${c.primaryGlow}` : "none",
                  opacity: isLocked ? 0.5 : 1,
                }}
              >
                {isLocked ? <Lock size={12} /> : (tab === "customer" ? <User size={13} /> : <Store size={13} />)}
                {tab === "customer" ? "Pelanggan" : "Outlet"}
                {isLocked && <span style={{ fontSize: "9px", background: c.borderLight, color: c.textMuted, padding: "1px 6px", borderRadius: "10px", marginLeft: "2px" }}>Segera</span>}
              </button>
            );
          })}
        </div>

        {activeTab === "customer" && (
          <>
            {/* Stats — computed from real data */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" }}>
              {[
                { label: "Total Pelanggan", value: totalCustomers.toLocaleString("id-ID"), sub: `Data dari database`, color: c.primary, bg: c.primarySoft },
                { label: "Member Aktif", value: activeMembers.toLocaleString("id-ID"), sub: `${totalCustomers > 0 ? ((activeMembers / totalCustomers) * 100).toFixed(1) : 0}% dari total`, color: c.green, bg: c.greenSoft },
                { label: "Total Poin", value: totalPoints >= 1000 ? `${(totalPoints / 1000).toFixed(1)}k` : totalPoints.toLocaleString("id-ID"), sub: "Diberikan ke member", color: "#C89820", bg: "#FDF4D0" },
                { label: "Avg. Transaksi", value: fmt(avgSpend), sub: "Per pelanggan", color: c.primaryDeep, bg: c.primaryLight },
              ].map((s) => (
                <div key={s.label} style={{ background: c.cardBg, borderRadius: "12px", padding: "16px", border: `1px solid ${c.border}`, boxShadow: "0 2px 8px rgba(42,189,185,0.05)" }}>
                  <p style={{ margin: "0 0 6px", fontSize: "11px", color: c.textMuted }}>{s.label}</p>
                  <p style={{ margin: "0 0 3px", fontSize: "20px", fontWeight: 800, color: s.color }}>{s.value}</p>
                  <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>{s.sub}</p>
                </div>
              ))}
            </div>

            <Card
              title={`Daftar Pelanggan (${filteredCust.length})`}
              action={
                <div style={{ display: "flex", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", background: c.surface, border: `1px solid ${c.border}`, borderRadius: "9px", padding: "6px 10px" }}>
                    <Search size={12} color={c.textMuted} />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari pelanggan..." style={{ border: "none", background: "transparent", outline: "none", fontSize: "12px", color: c.textPrimary, width: "160px" }} />
                  </div>
                  <button
                    onClick={openCreate}
                    style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 14px", borderRadius: "9px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "12px", cursor: "pointer", fontWeight: 600, boxShadow: `0 4px 10px ${c.primaryGlow}` }}
                  >
                    <Plus size={13} /> Tambah
                  </button>
                </div>
              }
            >
              {/* Table Header */}
              <div style={{ display: "grid", gridTemplateColumns: "2.5fr 1.5fr 1fr 1fr 1fr 1fr 140px", padding: "10px 20px", background: c.pageBg, borderBottom: `1px solid ${c.borderLight}` }}>
                {["Pelanggan", "Kontak", "Tier", "Poin", "Order", "Total Belanja", "Aksi"].map((h) => (
                  <span key={h} style={{ fontSize: "10px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</span>
                ))}
              </div>
              {filteredCust.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px", color: c.textMuted, fontSize: "13px" }}>Tidak ada pelanggan ditemukan</div>
              ) : filteredCust.map((cu, i) => {
                const tier = tierConfig[cu.tier];
                return (
                  <div
                    key={cu.id}
                    style={{ display: "grid", gridTemplateColumns: "2.5fr 1.5fr 1fr 1fr 1fr 1fr 140px", padding: "13px 20px", borderBottom: i < filteredCust.length - 1 ? `1px solid ${c.borderLight}` : "none", alignItems: "center", cursor: "pointer", transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.background = c.pageBg}
                    onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.background = "transparent"}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: c.primaryLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 700, color: c.primary }}>
                        {cu.name.charAt(0)}
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: c.textPrimary }}>{cu.name}</p>
                        <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>{cu.joinDate}</p>
                      </div>
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: "11px", color: c.textSecondary }}>{cu.whatsapp}</p>
                      <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>{cu.email}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Star size={10} color={tier.color} fill={tier.color} />
                      <span style={{ fontSize: "11px", fontWeight: 700, color: tier.color, background: tier.bg, padding: "2px 8px", borderRadius: "20px" }}>{cu.tier}</span>
                    </div>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: c.primary }}>{(cu.points || 0).toLocaleString("id-ID")}</span>
                    <span style={{ fontSize: "12px", color: c.textSecondary }}>{cu.visitCount || 0}x</span>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: c.textPrimary }}>{fmt(cu.totalSpend || 0)}</span>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button onClick={() => openEdit(cu)}
                        style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.primary}`, background: c.primarySoft, color: c.primary, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                        <Edit2 size={12} /> Edit
                      </button>
                      <button onClick={() => handleDeleteCustomer(cu.id)}
                        style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.errorSoft}`, background: c.errorSoft, color: c.errorDark, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                        <Trash2 size={12} /> Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </Card>
          </>
        )}
      </div>

      {/* Add/Edit Customer Modal */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => { setShowModal(false); resetForm(); }}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "440px", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>
                {editingCustomer ? "Edit Pelanggan" : "Tambah Pelanggan"}
              </h3>
              <button onClick={() => { setShowModal(false); resetForm(); }} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {[
                { label: "Nama Lengkap", placeholder: "Masukkan nama", val: newName, set: setNewName },
                { label: "Nomor HP", placeholder: "0812-XXXX-XXXX", val: newPhone, set: setNewPhone },
                { label: "Email", placeholder: "email@contoh.com", val: newEmail, set: setNewEmail },
              ].map((f) => (
                <div key={f.label}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>{f.label}</label>
                  <input
                    placeholder={f.placeholder}
                    value={f.val}
                    onChange={(e) => f.set(e.target.value)}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", color: c.textPrimary, outline: "none", boxSizing: "border-box" }}
                  />
                </div>
              ))}
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button onClick={() => { setShowModal(false); resetForm(); }} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleSaveCustomer} style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
                  {editingCustomer ? "Simpan Perubahan" : "Simpan Pelanggan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
