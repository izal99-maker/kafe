import { useState } from "react";
import { Header } from "./Header";
import { c } from "./colors";
import {
  MessageSquare, Calendar, Users, Plus, X, Send, Star, Clock,
  CheckCircle2, Edit2, Trash2, Phone, Mail, Search, Zap, Link, Lock,
} from "lucide-react";
import { useAppStore } from "../../store/appStore";
import type { Customer } from "../../store/appStore";
import { fmtRp } from "../../lib/taxUtils";

type Tab = "followup" | "events" | "member";

const followUps = [
  { id: 1, name: "Follow Up Setelah Kunjungan", trigger: "1 hari setelah transaksi", channel: "WhatsApp", sent: 1240, opened: 892, converted: 156, status: "active" },
  { id: 2, name: "Ingatkan Member Tidak Aktif", trigger: "30 hari tidak transaksi", channel: "Email", sent: 580, opened: 310, converted: 45, status: "active" },
  { id: 3, name: "Ucapan Selamat Ulang Tahun", trigger: "Hari ulang tahun", channel: "WhatsApp", sent: 84, opened: 78, converted: 32, status: "active" },
  { id: 4, name: "Review Produk Baru", trigger: "3 hari setelah beli produk baru", channel: "Email", sent: 320, opened: 145, converted: 28, status: "inactive" },
];

const events = [
  { id: 1, name: "Coffee Tasting Night", date: "28 Feb 2026", time: "18:00 WIB", location: "Outlet Pusat", quota: 40, registered: 35, status: "upcoming" },
  { id: 2, name: "Latte Art Workshop", date: "07 Mar 2026", time: "10:00 WIB", location: "Outlet Selatan", quota: 20, registered: 12, status: "upcoming" },
  { id: 3, name: "Valentine Special Brunch", date: "14 Feb 2026", time: "10:00 WIB", location: "Semua Outlet", quota: 100, registered: 100, status: "completed" },
];

const tierColors: Record<string, { color: string; bg: string }> = {
  Bronze: { color: "#A07040", bg: "#F5EDE0" },
  Silver: { color: "#6A7A8A", bg: "#EEF1F4" },
  Gold: { color: "#C89820", bg: "#FDF4D0" },
  Platinum: { color: c.primaryDeep, bg: c.primarySoft },
};

const emptyMemberForm = {
  whatsapp: "", name: "", email: "", address: "",
  tier: "Bronze" as Customer["tier"], referral: "",
};

const WA_TEMPLATES = [
  { id: "welcome", name: "Selamat Datang Member Baru", template: "Halo {{nama}}! 👋\n\nSelamat datang di KafePro! Kamu sudah terdaftar sebagai member tier *{{tier}}*.\n\nKamu punya *{{poin}} poin* yang bisa ditukar dengan berbagai hadiah menarik.\n\n☕ Nikmati minumanmu dan sampai jumpa lagi!" },
  { id: "birthday", name: "Selamat Ulang Tahun", template: "Halo {{nama}}! 🎂\n\nSelamat Ulang Tahun! Semoga hari-harimu menyenangkan.\n\nSebagai hadiah, kamu mendapat *DISKON 20%* untuk kunjungan hari ini! 🎁\n\nTunjukkan pesan ini ke kasir. Berlaku hari ini saja.\n\nSalam hangat,\nKafePro ☕" },
  { id: "promo", name: "Promo Khusus Member", template: "Halo {{nama}}! 🎯\n\nAda promo spesial untukmu!\n\n*{{promo_nama}}*\nDiskon *{{diskon}}%* untuk pembelian minimum Rp {{min_order}}.\n\nBerlaku hingga *{{expired}}*.\n\nKode: `{{kode}}`\n\nJangan sampai kelewatan! ☕" },
];

export function MarketingPage() {
  const { customers, addCustomer, waConfig } = useAppStore();
  const [activeTab, setActiveTab] = useState<Tab>("member");
  const [showModal, setShowModal] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [memberForm, setMemberForm] = useState(emptyMemberForm);
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState(WA_TEMPLATES[0]);
  const [showWAPreview, setShowWAPreview] = useState(false);
  const [previewMember, setPreviewMember] = useState<Customer | null>(null);

  const filteredMembers = customers.filter(
    cu => cu.name.toLowerCase().includes(memberSearch.toLowerCase()) || cu.whatsapp.includes(memberSearch)
  );

  const handleAddMember = () => {
    if (!memberForm.whatsapp || !memberForm.name) return;
    const newC = addCustomer({
      ...memberForm,
      points: 0,
      joinDate: new Date().toISOString().slice(0, 10),
      totalSpend: 0,
      visitCount: 0,
    });
    setMemberForm(emptyMemberForm);
    setShowMemberForm(false);

    // Self-service: offer to send WA welcome message
    setPreviewMember(newC);
    setShowWAPreview(true);
  };

  const buildMessage = (template: string, customer: Customer) =>
    template
      .replace(/{{nama}}/g, customer.name)
      .replace(/{{tier}}/g, customer.tier)
      .replace(/{{poin}}/g, String(customer.points))
      .replace(/{{promo_nama}}/g, "Happy Hour Sore")
      .replace(/{{diskon}}/g, "20")
      .replace(/{{min_order}}/g, "50.000")
      .replace(/{{expired}}/g, "31 Mar 2026")
      .replace(/{{kode}}/g, "KAFE20");

  const sendWAMessage = (customer: Customer, message: string) => {
    const wa = customer.whatsapp.replace(/\D/g, "");
    const encodedMsg = encodeURIComponent(message);
    if (waConfig.mode === "web") {
      window.open(`https://wa.me/${wa}?text=${encodedMsg}`, "_blank");
    } else {
      alert("API WA: Fitur ini membutuhkan API key yang dikonfigurasi di Pengaturan → WhatsApp Business");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <Header title="Marketing" subtitle="Kelola pesan otomatis, event, dan program loyalitas member." />

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Tabs */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "4px", background: c.surface, padding: "4px", borderRadius: "12px", border: `1px solid ${c.border}` }}>
            {([
              { id: "member", label: "Member", icon: Users, locked: false },
              { id: "followup", label: "Follow Up", icon: MessageSquare, locked: true },
              { id: "events", label: "Event", icon: Calendar, locked: true },
            ] as const).map(tab => {
              const isLocked = tab.locked;
              return (
                <button key={tab.id} onClick={() => { if (!isLocked) setActiveTab(tab.id as Tab); }}
                  style={{ padding: "8px 18px", borderRadius: "9px", border: "none", background: activeTab === tab.id && !isLocked ? c.primary : "transparent", color: isLocked ? c.textMuted : (activeTab === tab.id ? "#fff" : c.textSecondary), fontSize: "13px", fontWeight: activeTab === tab.id && !isLocked ? 600 : 400, cursor: isLocked ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "6px", boxShadow: activeTab === tab.id && !isLocked ? `0 4px 10px ${c.primaryGlow}` : "none", opacity: isLocked ? 0.5 : 1 }}>
                  {isLocked ? <Lock size={12} /> : <tab.icon size={13} />}{tab.label}
                  {isLocked && <span style={{ fontSize: "9px", background: c.borderLight, color: c.textMuted, padding: "1px 6px", borderRadius: "10px", marginLeft: "2px" }}>Segera</span>}
                </button>
              );
            })}
          </div>
          <button onClick={() => activeTab === "member" ? setShowMemberForm(true) : setShowModal(true)}
            style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", cursor: "pointer", fontWeight: 600, boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
            <Plus size={14} /> {activeTab === "member" ? "Tambah Member" : activeTab === "followup" ? "Buat Pesan" : "Buat Event"}
          </button>
        </div>

        {/* ═══ FOLLOW UP ═══ */}
        {activeTab === "followup" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" }}>
              {([
                { label: "Pesan Aktif", value: followUps.filter(f => f.status === "active").length, color: c.primary, bg: c.primarySoft },
                { label: "Total Terkirim", value: followUps.reduce((a, f) => a + f.sent, 0).toLocaleString(), color: c.green, bg: c.greenSoft },
                { label: "Total Dibuka", value: followUps.reduce((a, f) => a + f.opened, 0).toLocaleString(), color: "#C89820", bg: "#FDF4D0" },
                { label: "Konversi", value: followUps.reduce((a, f) => a + f.converted, 0).toLocaleString(), color: c.primaryDeep, bg: c.primaryLight },
              ]).map((s) => (
                <div key={s.label} style={{ background: c.cardBg, borderRadius: "12px", padding: "16px", border: `1px solid ${c.border}` }}>
                  <p style={{ margin: "0 0 4px", fontSize: "11px", color: c.textMuted }}>{s.label}</p>
                  <p style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {followUps.map(fu => (
                <div key={fu.id} style={{ background: c.cardBg, borderRadius: "14px", border: `1.5px solid ${fu.status === "active" ? c.primary + "30" : c.border}`, padding: "18px 20px", display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: 44, height: 44, borderRadius: "12px", background: fu.status === "active" ? c.primarySoft : c.borderLight, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {fu.channel === "WhatsApp" ? <Phone size={18} color={fu.status === "active" ? c.primary : c.textMuted} /> : <Mail size={18} color={fu.status === "active" ? c.primary : c.textMuted} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: c.textPrimary }}>{fu.name}</h4>
                      <span style={{ fontSize: "10px", fontWeight: 600, color: fu.status === "active" ? c.greenDark : c.textMuted, background: fu.status === "active" ? c.greenSoft : c.borderLight, padding: "2px 8px", borderRadius: "20px" }}>
                        {fu.status === "active" ? "Aktif" : "Nonaktif"}
                      </span>
                      <span style={{ fontSize: "11px", color: c.textMuted, background: c.pageBg, padding: "2px 8px", borderRadius: "6px", border: `1px solid ${c.borderLight}` }}>{fu.channel}</span>
                    </div>
                    <p style={{ margin: "0 0 10px", fontSize: "12px", color: c.textMuted }}><Clock size={11} color={c.textMuted} style={{ verticalAlign: "middle", marginRight: "4px" }} />{fu.trigger}</p>
                    <div style={{ display: "flex", gap: "16px" }}>
                      {[
                        { label: "Terkirim", value: fu.sent, color: c.textSecondary },
                        { label: "Dibuka", value: fu.opened, color: c.primary },
                        { label: "Open Rate", value: `${Math.round((fu.opened / fu.sent) * 100)}%`, color: "#C89820" },
                        { label: "Konversi", value: fu.converted, color: c.greenDark },
                      ].map(stat => (
                        <div key={stat.label}>
                          <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>{stat.label}</p>
                          <p style={{ margin: "1px 0 0", fontSize: "13px", fontWeight: 700, color: stat.color }}>{typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button style={{ padding: "6px 12px", borderRadius: "8px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "12px", cursor: "pointer" }}><Edit2 size={12} /></button>
                    <button style={{ padding: "6px 12px", borderRadius: "8px", border: "none", background: c.primarySoft, color: c.primary, fontSize: "12px", cursor: "pointer" }}><Send size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ═══ EVENTS ═══ */}
        {activeTab === "events" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "14px" }}>
            {events.map(ev => {
              const pct = (ev.registered / ev.quota) * 100;
              const isCompleted = ev.status === "completed";
              return (
                <div key={ev.id} style={{ background: c.cardBg, borderRadius: "16px", border: `1.5px solid ${!isCompleted ? c.primary + "30" : c.border}`, overflow: "hidden" }}>
                  <div style={{ padding: "18px", background: !isCompleted ? `linear-gradient(135deg, ${c.primarySoft}, ${c.greenLight})` : c.pageBg, borderBottom: `1px solid ${c.borderLight}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "10px", fontWeight: 700, color: !isCompleted ? c.greenDark : c.textMuted, background: !isCompleted ? c.greenSoft : c.borderLight, padding: "2px 9px", borderRadius: "20px" }}>
                        {isCompleted ? "Selesai" : "Upcoming"}
                      </span>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><Edit2 size={13} /></button>
                        <button style={{ background: "none", border: "none", cursor: "pointer", color: c.error }}><Trash2 size={13} /></button>
                      </div>
                    </div>
                    <h4 style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 700, color: c.textPrimary }}>{ev.name}</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", color: c.textSecondary }}>
                      <p style={{ margin: 0 }}>📅 {ev.date} · {ev.time}</p>
                      <p style={{ margin: 0 }}>📍 {ev.location}</p>
                    </div>
                  </div>
                  <div style={{ padding: "14px 18px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <span style={{ fontSize: "12px", color: c.textSecondary }}>Pendaftar</span>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: pct >= 100 ? c.errorDark : c.primary }}>{ev.registered}/{ev.quota}</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 3, background: c.borderLight, overflow: "hidden", marginBottom: "12px" }}>
                      <div style={{ height: "100%", width: `${Math.min(pct, 100)}%`, background: pct >= 100 ? c.errorDark : c.primary, borderRadius: 3 }} />
                    </div>
                    {!isCompleted && (
                      <button style={{ width: "100%", padding: "9px", borderRadius: "9px", border: "none", background: pct >= 100 ? c.borderLight : `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: pct >= 100 ? c.textMuted : "#fff", fontSize: "12px", fontWeight: 600, cursor: pct >= 100 ? "not-allowed" : "pointer" }}>
                        {pct >= 100 ? "Kuota Penuh" : "Daftarkan Peserta"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            <div onClick={() => setShowModal(true)} style={{ background: c.primarySoft, borderRadius: "16px", border: `2px dashed ${c.primary}50`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "10px", minHeight: "200px", cursor: "pointer" }}>
              <div style={{ width: 44, height: 44, borderRadius: "12px", background: c.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Plus size={22} color="#fff" />
              </div>
              <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: c.primary }}>Buat Event Baru</p>
            </div>
          </div>
        )}

        {/* ═══ MEMBER ═══ */}
        {activeTab === "member" && (
          <>
            {/* Tier summary */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" }}>
              {[
                { tier: "Bronze", emoji: "🥉", color: "#A07040", bg: "#F5EDE0" },
                { tier: "Silver", emoji: "🥈", color: "#6A7A8A", bg: "#EEF1F4" },
                { tier: "Gold", emoji: "🥇", color: "#C89820", bg: "#FDF4D0" },
                { tier: "Platinum", emoji: "💎", color: c.primaryDeep, bg: c.primarySoft },
              ].map(t => {
                const count = customers.filter(cu => cu.tier === t.tier).length;
                return (
                  <div key={t.tier} style={{ background: c.cardBg, borderRadius: "12px", padding: "16px", border: `1px solid ${c.border}`, display: "flex", alignItems: "center", gap: "12px" }}>
                    <span style={{ fontSize: "24px" }}>{t.emoji}</span>
                    <div>
                      <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>Member {t.tier}</p>
                      <p style={{ margin: "2px 0 0", fontSize: "22px", fontWeight: 800, color: t.color }}>{count}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* WA Template builder */}
            <div style={{ background: c.cardBg, borderRadius: "14px", padding: "18px", border: `1px solid ${c.border}` }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: c.textPrimary }}>Template Pesan WhatsApp</h4>
                <Zap size={14} color={c.primary} />
              </div>
              <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "4px", marginBottom: "12px" }}>
                {WA_TEMPLATES.map(t => (
                  <button key={t.id} onClick={() => setSelectedTemplate(t)}
                    style={{ padding: "6px 14px", borderRadius: "20px", border: `1px solid ${selectedTemplate.id === t.id ? c.primary : c.border}`, background: selectedTemplate.id === t.id ? c.primary : "transparent", color: selectedTemplate.id === t.id ? "#fff" : c.textSecondary, fontSize: "11px", cursor: "pointer", fontWeight: selectedTemplate.id === t.id ? 600 : 400, whiteSpace: "nowrap" }}>
                    {t.name}
                  </button>
                ))}
              </div>
              <textarea value={selectedTemplate.template} onChange={e => setSelectedTemplate(prev => ({ ...prev, template: e.target.value }))}
                style={{ width: "100%", padding: "12px", borderRadius: "10px", border: `1px solid ${c.border}`, background: c.pageBg, fontSize: "12px", color: c.textPrimary, outline: "none", minHeight: "120px", resize: "vertical", boxSizing: "border-box", lineHeight: 1.6 }} />
              <p style={{ margin: "6px 0 0", fontSize: "10px", color: c.textMuted }}>
                Variabel: {`{{nama}} {{tier}} {{poin}} {{promo_nama}} {{diskon}} {{kode}} {{expired}}`}
              </p>
            </div>

            {/* Search */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", background: c.cardBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "10px 14px", maxWidth: 320 }}>
              <Search size={14} color={c.textMuted} />
              <input value={memberSearch} onChange={e => setMemberSearch(e.target.value)} placeholder="Cari member (nama / WA)..."
                style={{ border: "none", background: "transparent", outline: "none", fontSize: "13px", color: c.textPrimary, width: "100%" }} />
            </div>

            {/* Member table */}
            <div style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 100px", padding: "10px 20px", background: c.pageBg, borderBottom: `1px solid ${c.borderLight}` }}>
                {["Member", "Tier", "Poin", "Kunjungan", "Terakhir", "Aksi"].map(h => (
                  <span key={h} style={{ fontSize: "10px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</span>
                ))}
              </div>
              {filteredMembers.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px", color: c.textMuted, fontSize: "13px" }}>Tidak ada member ditemukan</div>
              ) : filteredMembers.map((m, i) => {
                const tier = tierColors[m.tier];
                return (
                  <div key={m.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 100px", padding: "13px 20px", borderBottom: i < filteredMembers.length - 1 ? `1px solid ${c.borderLight}` : "none", alignItems: "center", cursor: "pointer", transition: "background 0.15s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = c.pageBg}
                    onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = "transparent"}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ width: 34, height: 34, borderRadius: "50%", background: tier?.bg || c.primaryLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: tier?.color || c.primary }}>
                        {m.name.charAt(0)}
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: c.textPrimary }}>{m.name}</p>
                        <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>{m.whatsapp}</p>
                      </div>
                    </div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: tier?.color, background: tier?.bg, padding: "3px 9px", borderRadius: "20px", width: "fit-content", display: "flex", alignItems: "center", gap: "4px" }}>
                      <Star size={9} fill={tier?.color} color={tier?.color} />{m.tier}
                    </span>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: c.primary }}>{m.points.toLocaleString()}</span>
                    <span style={{ fontSize: "12px", color: c.textSecondary }}>{m.visitCount}x</span>
                    <span style={{ fontSize: "11px", color: c.textMuted }}>{m.joinDate}</span>
                    <div style={{ display: "flex", gap: "4px" }}>
                      <button onClick={() => {
                        const msg = buildMessage(selectedTemplate.template, m);
                        sendWAMessage(m, msg);
                      }} style={{ padding: "5px 8px", borderRadius: "7px", border: `1px solid ${c.primary}`, background: c.primarySoft, color: c.primary, fontSize: "11px", cursor: "pointer", display: "flex", alignItems: "center", gap: "3px" }}>
                        <Send size={10} /> WA
                      </button>
                      <button style={{ padding: "5px 8px", borderRadius: "7px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "11px", cursor: "pointer" }}>
                        <Edit2 size={10} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ═══ ADD MEMBER MODAL ═══ */}
      {showMemberForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => setShowMemberForm(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "480px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: `linear-gradient(135deg, ${c.primarySoft}, ${c.greenLight})` }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Users size={16} color={c.primary} />
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Daftarkan Member Baru</h3>
              </div>
              <button onClick={() => setShowMemberForm(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
              {[
                { key: "whatsapp", label: "Nomor WhatsApp *", placeholder: "628123456789 (dengan kode negara)", icon: Phone },
                { key: "name", label: "Nama Lengkap *", placeholder: "Nama pelanggan", icon: Users },
                { key: "email", label: "Email", placeholder: "email@contoh.com", icon: Mail },
                { key: "address", label: "Alamat", placeholder: "Alamat pelanggan", icon: null },
                { key: "referral", label: "Kode Referral (opsional)", placeholder: "REF-XXXX", icon: null },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>{f.label}</label>
                  <input value={(memberForm as Record<string, string>)[f.key]}
                    onChange={e => setMemberForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              ))}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>Tier Member</label>
                <div style={{ display: "flex", gap: "6px" }}>
                  {(["Bronze", "Silver", "Gold", "Platinum"] as Customer["tier"][]).map(tier => {
                    const tc = tierColors[tier];
                    const active = memberForm.tier === tier;
                    return (
                      <button key={tier} onClick={() => setMemberForm(prev => ({ ...prev, tier }))}
                        style={{ flex: 1, padding: "7px 4px", borderRadius: "8px", border: `2px solid ${active ? tc.color : c.border}`, background: active ? tc.bg : "transparent", color: active ? tc.color : c.textMuted, fontSize: "11px", fontWeight: active ? 700 : 400, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "3px" }}>
                        <Star size={9} fill={active ? tc.color : "none"} color={active ? tc.color : c.textMuted} />
                        {tier}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => setShowMemberForm(false)} style={{ flex: 1, padding: "10px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleAddMember}
                  disabled={!memberForm.whatsapp || !memberForm.name}
                  style={{ flex: 2, padding: "10px", borderRadius: "10px", border: "none", background: memberForm.whatsapp && memberForm.name ? `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})` : c.border, color: memberForm.whatsapp && memberForm.name ? "#fff" : c.textMuted, fontSize: "13px", fontWeight: 700, cursor: memberForm.whatsapp && memberForm.name ? "pointer" : "not-allowed", boxShadow: memberForm.whatsapp && memberForm.name ? `0 4px 12px ${c.primaryGlow}` : "none" }}>
                  Simpan & Kirim Pesan Selamat Datang
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ WA PREVIEW MODAL ═══ */}
      {showWAPreview && previewMember && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 110, backdropFilter: "blur(4px)" }}
          onClick={() => setShowWAPreview(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "420px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${c.border}`, background: "#25D366" + "15", display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#25D366", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <MessageSquare size={15} color="#fff" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: c.textPrimary }}>Kirim Pesan WA?</h3>
                <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>ke {previewMember.name} · {previewMember.whatsapp}</p>
              </div>
              <button onClick={() => setShowWAPreview(false)} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={16} /></button>
            </div>
            <div style={{ padding: "16px 20px" }}>
              <div style={{ background: "#25D366" + "10", borderRadius: "10px", padding: "12px 14px", marginBottom: "14px", borderLeft: `3px solid #25D366` }}>
                <p style={{ margin: 0, fontSize: "12px", color: c.textPrimary, whiteSpace: "pre-wrap", lineHeight: 1.7 }}>
                  {buildMessage(WA_TEMPLATES[0].template, previewMember)}
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => setShowWAPreview(false)} style={{ flex: 1, padding: "10px", borderRadius: "9px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Lewati</button>
                <button onClick={() => { sendWAMessage(previewMember, buildMessage(WA_TEMPLATES[0].template, previewMember)); setShowWAPreview(false); }}
                  style={{ flex: 2, padding: "10px", borderRadius: "9px", border: "none", background: "#25D366", color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                  <Send size={13} /> Kirim via WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Generic create modal */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }} onClick={() => setShowModal(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "460px", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>
                Buat {activeTab === "followup" ? "Pesan Follow Up" : "Event Baru"}
              </h3>
              <button onClick={() => setShowModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {["Nama", "Tanggal", activeTab === "events" ? "Lokasi" : "Channel"].map(label => (
                <div key={label}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>{label}</label>
                  <input style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              ))}
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => setShowModal(false)} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={() => setShowModal(false)} style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}>Simpan</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

