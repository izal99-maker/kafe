import { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import { Header } from "./Header";
import { c } from "./colors";
import { usersApi, type User as SystemUser, getSavedUser } from "../../lib/api";
import {
  Printer, Bell, Calculator, Store, User, Save, CheckCircle2,
  TestTube, Zap, Globe, Key, Phone, ChevronRight, FileText,
  BarChart2, Settings2, Ruler, Users, ShieldCheck, Trash2, Edit3, KeyRound, Plus, X, ShoppingCart, Wifi
} from "lucide-react";
import { useAppStore } from "../../store/appStore";
import { calcDailyTaxReport, fmtRp } from "../../lib/taxUtils";
import { printReceipt } from "../../lib/printService";
import type { PrinterType } from "../../lib/printService";

type Section = "printer" | "pajak" | "simulasi" | "notifikasi" | "kasir" | "outlet" | "users";

const permissionModules = [
  { id: "dashboard", label: "Dashboard & Analitik", actions: ["buka"] },
  { id: "pos", label: "Transaksi Kasir (POS)", actions: ["buka", "baru", "ubah", "hapus"] },
  { id: "master_data", label: "Master Data (Cust/Sup)", actions: ["buka", "baru", "ubah", "hapus"] },
  { id: "produk", label: "Menu & Produk", actions: ["buka", "baru", "ubah", "hapus"] },
  { id: "inventori", label: "Stok & Inventori", actions: ["buka", "baru", "ubah", "hapus"] },
  { id: "laporan", label: "Laporan Transaksi", actions: ["buka", "baru", "ubah", "hapus"] },
  { id: "promosi", label: "Promosi & Voucher", actions: ["buka", "baru", "ubah", "hapus"] },
  { id: "marketing", label: "Marketing & Blast", actions: ["buka", "baru", "ubah", "hapus"] },
  { id: "pengaturan", label: "Pengaturan Sistem", actions: ["buka", "baru", "ubah", "hapus"] },
];

export function PengaturanPage() {
  const {
    taxRate, setTaxRate,
    printerConfig, setPrinterConfig,
    waConfig, setWAConfig,
    shift, setShift,
    wifiConfig, setWiFiConfig,
  } = useAppStore();

  const user = getSavedUser();
  const role = user?.role || "kasir";

  const [activeSection, setActiveSection] = useState<Section>(role === "owner" ? "printer" : "kasir");
  const [searchParams] = useSearchParams();

  // Sync section from URL query param (e.g., /pengaturan?section=outlet)
  useEffect(() => {
    const section = searchParams.get("section") as Section | null;
    const valid = ["printer", "pajak", "simulasi", "notifikasi", "kasir", "outlet", "users"];
    if (section && valid.includes(section)) {
      setActiveSection(section);
    }
  }, [searchParams]);

  // User management state
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [userForm, setUserForm] = useState({ 
    username: "", 
    name: "", 
    password: "", 
    role: "kasir" as any,
    permissions: {} as Record<string, string[]>
  });

  const getDefaultPermissionsForRole = (role: string) => {
    if (role === "owner") {
      const p: any = {};
      permissionModules.forEach(m => p[m.id] = [...m.actions]);
      return p;
    }
    if (role === "manager") {
      return {
        dashboard: ["buka"],
        pos: ["buka", "baru", "ubah", "hapus"],
        master_data: ["buka", "baru", "ubah", "hapus"],
        produk: ["buka", "baru", "ubah", "hapus"],
        inventori: ["buka", "baru", "ubah", "hapus"],
        laporan: ["buka", "baru", "ubah", "hapus"],
        promosi: ["buka", "baru", "ubah", "hapus"],
        marketing: ["buka", "baru", "ubah", "hapus"]
      };
    }
    return { pos: ["buka", "baru"], laporan: ["buka"] };
  };

  useEffect(() => {
    if (activeSection === "users") {
      fetchUsers();
    }
  }, [activeSection]);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const data = await usersApi.getAll();
      setUsers(data);
    } catch (e) { console.error(e); }
    setLoadingUsers(false);
  };

  const [saved, setSaved] = useState(false);
  const [testPrinterState, setTestPrinterState] = useState<Record<string, "idle" | "testing" | "ok">>({});

  // Local form state
  const [localTax, setLocalTax] = useState(taxRate);
  const [localTaxInput, setLocalTaxInput] = useState(String(taxRate));
  const [localPrinters, setLocalPrinters] = useState(printerConfig);
  const [localWA, setLocalWA] = useState(waConfig);
  const [localShift, setLocalShift] = useState(shift);
  const [localWiFi, setLocalWiFi] = useState(wifiConfig);
  const [taxSimOmset, setTaxSimOmset] = useState("3000000");

  // Sync local state when global store updates (e.g. after async fetch)
  useEffect(() => {
    setLocalTax(taxRate);
    setLocalTaxInput(String(taxRate));
  }, [taxRate]);
  useEffect(() => setLocalPrinters(printerConfig), [printerConfig]);
  useEffect(() => setLocalWA(waConfig), [waConfig]);
  useEffect(() => setLocalShift(shift), [shift]);
  useEffect(() => setLocalWiFi(wifiConfig), [wifiConfig]);

  // Printer paper sizes (new feature)
  const [paperSizes, setPaperSizes] = useState<Record<string, "58mm" | "80mm">>({
    kasir: "80mm", checker: "58mm", bar: "58mm", kitchen: "58mm",
  });

  const handleSave = () => {
    setTaxRate(localTax);
    setPrinterConfig(localPrinters);
    setWAConfig(localWA);
    setShift(localShift);
    setWiFiConfig(localWiFi);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const testPrint = (type: PrinterType) => {
    setTestPrinterState(prev => ({ ...prev, [type]: "testing" }));
    printReceipt(type, {
      orderNo: "TEST-001",
      tableNo: "T-01",
      cashierName: localShift.cashierName,
      outletName: localShift.outletName,
      items: [
        { name: "TEST PRINT - Caffe Latte", qty: 1, price: 35000, category: "Kopi" },
        { name: "TEST PRINT - Croissant", qty: 2, price: 25000, category: "Makanan" },
      ],
      subtotal: 85000,
      discountAmt: 0,
      taxAmount: Math.round(85000 * localTax / 100),
      total: Math.round(85000 * (1 + localTax / 100)),
      payMethod: "cash",
      cashReceived: 100000,
      change: 100000 - Math.round(85000 * (1 + localTax / 100)),
      taxRate: localTax,
      timestamp: new Date(),
    });
    setTimeout(() => setTestPrinterState(prev => ({ ...prev, [type]: "ok" })), 1000);
    setTimeout(() => setTestPrinterState(prev => ({ ...prev, [type]: "idle" })), 4000);
  };

  const taxSim = calcDailyTaxReport(parseInt(taxSimOmset.replace(/\D/g, "") || "3000000"), localTax);

  const sections = [
    ...(role === "owner" ? [
      { id: "printer" as Section, label: "Konfigurasi Printer", icon: Printer, desc: "Nama, ukuran & toggle" },
      { id: "pajak" as Section, label: "Pengaturan PPN", icon: Calculator, desc: "Rate pajak transaksi" },
      { id: "simulasi" as Section, label: "Simulasi Laporan Pajak", icon: BarChart2, desc: "Perkiraan laporan" },
      { id: "notifikasi" as Section, label: "Notifikasi", icon: Bell, desc: "WhatsApp & pesan" },
    ] : []),
    { id: "users" as Section, label: "Pengguna & Akses", icon: Users, desc: "Kelola kasir & admin" },
    { id: "kasir" as Section, label: "Info Kasir & Shift", icon: User, desc: "Data kasir aktif" },
    { id: "outlet" as Section, label: "Info Outlet", icon: Store, desc: "Data toko" },
  ];

  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: "9px",
    border: `1px solid ${c.border}`, background: c.surface,
    fontSize: "13px", outline: "none", boxSizing: "border-box" as const,
    color: c.textPrimary,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "auto" }}>
      <Header title="Pengaturan" subtitle="Konfigurasi printer, pajak, notifikasi, dan informasi outlet." />

      <div style={{ padding: "20px 24px", display: "flex", gap: "20px" }}>

        {/* Sidebar nav */}
        <div style={{ width: "230px", flexShrink: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
          {sections.map(s => (
            <button key={s.id} onClick={() => setActiveSection(s.id)}
              style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", borderRadius: "12px", border: "none", background: activeSection === s.id ? c.primarySoft : "transparent", color: activeSection === s.id ? c.primary : c.textSecondary, fontSize: "13px", fontWeight: activeSection === s.id ? 600 : 400, cursor: "pointer", textAlign: "left", borderLeft: `3px solid ${activeSection === s.id ? c.primary : "transparent"}`, transition: "all 0.15s" }}>
              <div style={{ width: 30, height: 30, borderRadius: "8px", background: activeSection === s.id ? c.primary + "18" : c.pageBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <s.icon size={14} color={activeSection === s.id ? c.primary : c.textMuted} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: "12px", fontWeight: activeSection === s.id ? 700 : 500, color: activeSection === s.id ? c.primary : c.textPrimary }}>{s.label}</p>
                <p style={{ margin: 0, fontSize: "10px", color: c.textMuted }}>{s.desc}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* ═══ PRINTER ═══ */}
          {activeSection === "printer" && (
            <div style={{ background: c.cardBg, borderRadius: "16px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ padding: "18px 24px", borderBottom: `1px solid ${c.border}`, background: c.primarySoft }}>
                <h3 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Konfigurasi 4 Printer</h3>
                <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Setiap printer menerima jenis struk berbeda secara otomatis. Atur nama dan ukuran kertas.</p>
              </div>
              <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
                {([
                  { type: "kasir" as PrinterType, label: "Printer Kasir", desc: "Struk lengkap + harga + kembalian", color: c.primary, emoji: "🧾" },
                  { type: "checker" as PrinterType, label: "Printer Checker", desc: "Semua item + nomor meja (kontrol pesanan)", color: c.greenDark, emoji: "✅" },
                  { type: "bar" as PrinterType, label: "Printer Bar", desc: "Hanya item minuman (Kopi, Non-Kopi, Minuman)", color: "#C89820", emoji: "☕" },
                  { type: "kitchen" as PrinterType, label: "Printer Kitchen", desc: "Hanya item makanan & dessert", color: c.errorDark, emoji: "🍳" },
                ]).map(p => (
                  <div key={p.type} style={{ padding: "16px 18px", borderRadius: "14px", border: `1.5px solid ${localPrinters.enabled[p.type] ? p.color + "30" : c.border}`, background: localPrinters.enabled[p.type] ? c.pageBg : c.surfacePure, transition: "all 0.2s" }}>
                    {/* Header row */}
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                      <div style={{ width: 40, height: 40, borderRadius: "10px", background: p.color + "15", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>
                        {p.emoji}
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: c.textPrimary }}>{p.label}</p>
                        <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>{p.desc}</p>
                      </div>
                      {/* Toggle */}
                      <div onClick={() => setLocalPrinters(prev => ({ ...prev, enabled: { ...prev.enabled, [p.type]: !prev.enabled[p.type] } }))}
                        style={{ width: 44, height: 24, borderRadius: 12, background: localPrinters.enabled[p.type] ? p.color : c.border, cursor: "pointer", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
                        <div style={{ position: "absolute", top: 3, left: localPrinters.enabled[p.type] ? 23 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 4px rgba(0,0,0,0.15)" }} />
                      </div>
                    </div>

                    {/* Config row */}
                    <div style={{ display: "flex", gap: "8px", opacity: localPrinters.enabled[p.type] ? 1 : 0.4, pointerEvents: localPrinters.enabled[p.type] ? "auto" : "none" }}>
                      {/* Name input */}
                      <div style={{ flex: 2 }}>
                        <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: c.textMuted, marginBottom: "4px" }}>Nama Printer</label>
                        <input value={(localPrinters as unknown as Record<string, string>)[p.type]}
                          onChange={e => setLocalPrinters(prev => ({ ...prev, [p.type]: e.target.value }))}
                          placeholder={`Nama printer ${p.label}`}
                          style={inputStyle} />
                      </div>

                      {/* Paper size selector */}
                      <div style={{ flex: 1 }}>
                        <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: c.textMuted, marginBottom: "4px" }}>
                          <Ruler size={9} style={{ verticalAlign: "middle", marginRight: "3px" }} />Ukuran Kertas
                        </label>
                        <div style={{ display: "flex", gap: "3px" }}>
                          {(["58mm", "80mm"] as const).map(size => (
                            <button key={size} onClick={() => setPaperSizes(prev => ({ ...prev, [p.type]: size }))}
                              style={{ flex: 1, padding: "9px 4px", borderRadius: "8px", border: `2px solid ${paperSizes[p.type] === size ? p.color : c.border}`, background: paperSizes[p.type] === size ? p.color + "15" : c.surface, color: paperSizes[p.type] === size ? p.color : c.textSecondary, fontSize: "12px", fontWeight: paperSizes[p.type] === size ? 700 : 400, cursor: "pointer", transition: "all 0.15s" }}>
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Test button */}
                      <div style={{ flex: 0 }}>
                        <label style={{ display: "block", fontSize: "10px", fontWeight: 600, color: "transparent", marginBottom: "4px" }}>Test</label>
                        <button onClick={() => testPrint(p.type)}
                          style={{ padding: "9px 14px", borderRadius: "9px", border: `1.5px solid ${p.color}`, background: testPrinterState[p.type] === "ok" ? p.color : "transparent", color: testPrinterState[p.type] === "ok" ? "#fff" : p.color, fontSize: "11px", cursor: "pointer", whiteSpace: "nowrap", fontWeight: 600, display: "flex", alignItems: "center", gap: "5px", transition: "all 0.2s", height: "38px" }}>
                          {testPrinterState[p.type] === "ok" ? <><CheckCircle2 size={12} /> OK</> : testPrinterState[p.type] === "testing" ? "..." : <><TestTube size={12} /> Test</>}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═══ PAJAK (PPN) ═══ */}
          {activeSection === "pajak" && (
            <div style={{ background: c.cardBg, borderRadius: "16px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ padding: "18px 24px", borderBottom: `1px solid ${c.border}`, background: c.primarySoft }}>
                <h3 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Pengaturan PPN</h3>
                <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Rate pajak ini berlaku di seluruh transaksi POS secara real-time.</p>
              </div>
              <div style={{ padding: "24px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "10px" }}>Rate PPN</label>
                <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
                  <button onClick={() => { setLocalTax(11); setLocalTaxInput("11"); }}
                    style={{
                      padding: "14px 32px", borderRadius: "12px",
                      border: `2px solid ${c.primary}`,
                      background: c.primary,
                      color: "#fff",
                      fontSize: "16px",
                      fontWeight: 800,
                      cursor: "pointer",
                      boxShadow: `0 4px 12px ${c.primaryGlow}`,
                      position: "relative",
                    }}>
                    11%
                    <span style={{ position: "absolute", top: 4, right: 4, fontSize: "7px", fontWeight: 700, color: "#fff", background: "rgba(255,255,255,0.25)", padding: "1px 4px", borderRadius: "4px" }}>
                      PPN
                    </span>
                  </button>
                </div>

                <div style={{ marginTop: "16px" }}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Atau masukan rate kustom (%)</label>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <input
                      type="number" min={0} max={30} step={0.5}
                      value={localTaxInput}
                      onChange={e => {
                        setLocalTaxInput(e.target.value);
                        const n = parseFloat(e.target.value);
                        if (!isNaN(n) && n >= 0 && n <= 30) setLocalTax(n);
                      }}
                      style={{ ...inputStyle, fontSize: "22px", fontWeight: 800, color: c.primary, width: "140px", textAlign: "center" }}
                    />
                    <span style={{ fontSize: "20px", fontWeight: 800, color: c.primary }}>%</span>
                  </div>
                </div>

                <div style={{ marginTop: "16px", padding: "12px 14px", borderRadius: "10px", background: c.pageBg, border: `1px solid ${c.borderLight}` }}>
                  <p style={{ margin: 0, fontSize: "11px", color: c.textSecondary }}>
                    Rate PPN yang disimpan: <strong style={{ color: c.primary, fontSize: "14px" }}>{localTax}%</strong> — berlaku untuk semua transaksi baru di halaman POS, laporan, dan struk cetak.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ═══ SIMULASI LAPORAN PAJAK ═══ */}
          {activeSection === "simulasi" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ background: c.cardBg, borderRadius: "16px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
                <div style={{ padding: "18px 24px", borderBottom: `1px solid ${c.border}`, background: `linear-gradient(135deg, ${c.primarySoft}, ${c.greenLight})` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: 36, height: 36, borderRadius: "10px", background: c.primary + "20", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <BarChart2 size={18} color={c.primary} />
                    </div>
                    <div>
                      <h3 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Simulasi Laporan Pajak</h3>
                      <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Masukkan omset untuk melihat perkiraan laporan pajak harian</p>
                    </div>
                  </div>
                </div>
                <div style={{ padding: "24px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
                    <label style={{ fontSize: "13px", fontWeight: 600, color: c.textSecondary, whiteSpace: "nowrap" }}>Omset Harian</label>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flex: 1 }}>
                      <span style={{ fontSize: "14px", fontWeight: 800, color: c.textMuted }}>Rp</span>
                      <input value={taxSimOmset} onChange={e => setTaxSimOmset(e.target.value.replace(/\D/g, ""))}
                        style={{ ...inputStyle, fontSize: "18px", fontWeight: 800, color: c.primary }} />
                    </div>
                    <span style={{ fontSize: "12px", color: c.textMuted, background: c.pageBg, padding: "4px 10px", borderRadius: "8px", whiteSpace: "nowrap" }}>PPN {localTax}%</span>
                  </div>

                  {/* Quick shortcuts */}
                  <div style={{ display: "flex", gap: "6px", marginBottom: "20px" }}>
                    {[1000000, 3000000, 5000000, 10000000, 20000000].map(amt => (
                      <button key={amt} onClick={() => setTaxSimOmset(String(amt))}
                        style={{ flex: 1, padding: "7px 4px", borderRadius: "8px", border: `1px solid ${parseInt(taxSimOmset) === amt ? c.primary : c.border}`, background: parseInt(taxSimOmset) === amt ? c.primarySoft : "transparent", color: parseInt(taxSimOmset) === amt ? c.primary : c.textMuted, fontSize: "11px", fontWeight: parseInt(taxSimOmset) === amt ? 700 : 400, cursor: "pointer" }}>
                        {(amt / 1000000).toFixed(amt >= 1000000 && amt % 1000000 === 0 ? 0 : 1)}jt
                      </button>
                    ))}
                  </div>

                  {/* Results */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px" }}>
                    {[
                      { label: "Omset Bruto", value: fmtRp(taxSim.omset), color: c.textPrimary, desc: "Pendapatan kotor harian", icon: "💰" },
                      { label: `PPN ${localTax}%`, value: fmtRp(taxSim.ppn), color: "#C89820", desc: "Pajak dari konsumen", icon: "📊" },
                      { label: "Nota Manual (1/5 PPN)", value: fmtRp(taxSim.manualNota), color: c.greenDark, desc: "Dicatat sebagai nota manual", icon: "📝" },
                      { label: "Pajak Nasional (4/5 PPN)", value: fmtRp(taxSim.nationalTax), color: c.infoDark, desc: "Disetorkan ke negara", icon: "🏛️" },
                    ].map(row => (
                      <div key={row.label} style={{ padding: "16px", borderRadius: "12px", background: c.pageBg, border: `1px solid ${c.borderLight}` }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px" }}>
                          <span style={{ fontSize: "16px" }}>{row.icon}</span>
                          <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>{row.desc}</p>
                        </div>
                        <p style={{ margin: "0 0 4px", fontSize: "12px", fontWeight: 600, color: c.textSecondary }}>{row.label}</p>
                        <p style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: row.color }}>{row.value}</p>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: "16px", padding: "14px 16px", background: c.pageBg, borderRadius: "12px", border: `1px solid ${c.borderLight}`, gridColumn: "span 2" }}>
                    <p style={{ margin: "0 0 4px", fontSize: "11px", fontWeight: 700, color: c.textSecondary }}>Omset Bersih (Setelah Pajak)</p>
                    <p style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: c.textPrimary }}>{fmtRp(taxSim.netAfterTax)}</p>
                    <p style={{ margin: "6px 0 0", fontSize: "11px", color: c.textMuted, lineHeight: 1.5 }}>
                      {taxSim.breakdown}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══ NOTIFIKASI (was WhatsApp Business) ═══ */}
          {activeSection === "notifikasi" && (
            <div style={{ background: c.cardBg, borderRadius: "16px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ padding: "18px 24px", borderBottom: `1px solid ${c.border}`, background: "#25D36610" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: 36, height: 36, borderRadius: "10px", background: "#25D366", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Bell size={18} color="#fff" />
                  </div>
                  <div>
                    <h3 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Notifikasi</h3>
                    <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Konfigurasi pengiriman pesan & notifikasi ke pelanggan via WhatsApp</p>
                  </div>
                </div>
              </div>
              <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
                {/* Mode selector */}
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "8px" }}>Mode Pengiriman Notifikasi</label>
                  <div style={{ display: "flex", gap: "10px" }}>
                    {[
                      { id: "web", label: "WA Web (Gratis)", desc: "Buka wa.me di browser — user klik send manual", icon: Globe, emoji: "🌐" },
                      { id: "api", label: "WA API (Otomatis)", desc: "Kirim otomatis via Fonnte / Wablas / Whacenter", icon: Zap, emoji: "⚡" },
                    ].map(mode => (
                      <div key={mode.id} onClick={() => setLocalWA(prev => ({ ...prev, mode: mode.id as "web" | "api" }))}
                        style={{ flex: 1, padding: "16px", borderRadius: "14px", border: `2px solid ${localWA.mode === mode.id ? "#25D366" : c.border}`, background: localWA.mode === mode.id ? "#25D36608" : "transparent", cursor: "pointer", transition: "all 0.2s" }}>
                        <div style={{ display: "flex", gap: "8px", marginBottom: "6px", alignItems: "center" }}>
                          <span style={{ fontSize: "18px" }}>{mode.emoji}</span>
                          <span style={{ fontSize: "13px", fontWeight: 700, color: localWA.mode === mode.id ? "#25D366" : c.textPrimary }}>{mode.label}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>{mode.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Nama Bisnis (tampil di pesan)</label>
                  <input value={localWA.businessName} onChange={e => setLocalWA(prev => ({ ...prev, businessName: e.target.value }))}
                    placeholder="KafePro" style={inputStyle} />
                </div>

                {localWA.mode === "api" && (
                  <>
                    {[
                      { key: "apiEndpoint", label: "API Endpoint", placeholder: "https://api.fonnte.com/send", icon: Globe },
                      { key: "apiKey", label: "API Key", placeholder: "your-api-key-here", icon: Key },
                      { key: "senderNumber", label: "Nomor Pengirim", placeholder: "628123456789", icon: Phone },
                    ].map(f => (
                      <div key={f.key}>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>{f.label}</label>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", background: c.surface, border: `1px solid ${c.border}`, borderRadius: "9px", padding: "9px 12px" }}>
                          <f.icon size={13} color={c.textMuted} />
                          <input value={(localWA as unknown as Record<string, string>)[f.key]} onChange={e => setLocalWA(prev => ({ ...prev, [f.key]: e.target.value }))}
                            placeholder={f.placeholder}
                            style={{ border: "none", background: "transparent", outline: "none", fontSize: "13px", color: c.textPrimary, width: "100%" }} />
                        </div>
                      </div>
                    ))}
                    <div style={{ padding: "12px 14px", borderRadius: "10px", background: c.warningSoft, border: `1px solid ${c.warningDark}30` }}>
                      <p style={{ margin: 0, fontSize: "11px", color: c.warningDark }}>
                        💡 API WA membutuhkan langganan berbayar dari provider seperti <strong>Fonnte</strong>, <strong>Wablas</strong>, atau <strong>Whacenter</strong>. Pastikan API key aktif sebelum menyimpan.
                      </p>
                    </div>
                  </>
                )}

                {localWA.mode === "web" && (
                  <div style={{ padding: "12px 14px", borderRadius: "10px", background: "#25D36610", border: `1px solid #25D36630` }}>
                    <p style={{ margin: 0, fontSize: "11px", color: "#1a9e4a", lineHeight: 1.6 }}>
                      ✅ Mode WA Web gratis — saat kasir menekan tombol "Kirim WA", browser akan membuka WhatsApp Web dengan pesan yang sudah terisi otomatis. Pelanggan menerima pesan dari nomor WA kasir.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══ KASIR ═══ */}
          {activeSection === "kasir" && (
            <div style={{ background: c.cardBg, borderRadius: "16px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ padding: "18px 24px", borderBottom: `1px solid ${c.border}`, background: c.primarySoft }}>
                <h3 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Info Kasir & Shift</h3>
                <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Data kasir yang bertugas saat ini</p>
              </div>
              <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                {[
                  { key: "cashierName", label: "Nama Kasir", placeholder: "Nama kasir yang bertugas" },
                  { key: "outletName", label: "Nama Outlet", placeholder: "Outlet Pusat" },
                ].map(f => (
                  <div key={f.key}>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>{f.label}</label>
                    <input value={(localShift as unknown as Record<string, string>)[f.key]} onChange={e => setLocalShift(prev => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder} style={inputStyle} />
                  </div>
                ))}
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Modal Awal Shift (Rp)</label>
                  <input type="number" value={localShift.startCash} onChange={e => setLocalShift(prev => ({ ...prev, startCash: parseInt(e.target.value) || 0 }))}
                    style={{ ...inputStyle, fontSize: "15px", fontWeight: 700, color: c.primary }} />
                  <p style={{ margin: "4px 0 0", fontSize: "11px", color: c.textMuted }}>Uang tunai yang ada di laci kasir saat mulai shift</p>
                </div>
              </div>
            </div>
          )}

          {/* ═══ OUTLET ═══ */}
          {activeSection === "outlet" && (
            <div style={{ background: c.cardBg, borderRadius: "16px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ padding: "18px 24px", borderBottom: `1px solid ${c.border}`, background: c.primarySoft }}>
                <h3 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Info Outlet</h3>
                <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Informasi ini tampil di struk, laporan kasir, dan sidebar navigasi</p>
              </div>
              <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                {/* Nama Outlet */}
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Nama Outlet</label>
                  <input value={localShift.outletName} onChange={e => setLocalShift(prev => ({ ...prev, outletName: e.target.value }))}
                    placeholder="Outlet Pusat" style={inputStyle} />
                </div>
                {/* WhatsApp */}
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>WhatsApp</label>
                  <input value={localShift.outletWhatsapp} onChange={e => setLocalShift(prev => ({ ...prev, outletWhatsapp: e.target.value }))}
                    placeholder="Contoh: 081 231600681" style={inputStyle} />
                </div>
                {/* Email */}
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Email</label>
                  <input value={localShift.outletEmail} onChange={e => setLocalShift(prev => ({ ...prev, outletEmail: e.target.value }))}
                    placeholder="outlet@kafepro.com" style={inputStyle} />
                </div>
                {/* Alamat Lengkap */}
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Alamat Lengkap</label>
                  <textarea value={localShift.outletAddress} onChange={e => setLocalShift(prev => ({ ...prev, outletAddress: e.target.value }))}
                    placeholder="Contoh: Jalan Mangga No.12, Kota Mojokerto, Jawa Timur"
                    rows={3}
                    style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }} />
                  <p style={{ margin: "4px 0 0", fontSize: "10px", color: c.textMuted }}>Alamat ini akan tampil di struk/kuitansi cetak</p>
                </div>

                {/* WiFi Config (Only for Owner/Manager) */}
                {(role === "owner" || role === "manager") && (
                  <div style={{ padding: "16px", borderRadius: "12px", background: c.primarySoft, border: `1px solid ${c.primary}20`, marginTop: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                      <Wifi size={16} color={c.primary} />
                      <h4 style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: c.textPrimary }}>Konfigurasi WiFi Struk</h4>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: c.textSecondary, marginBottom: "4px" }}>Nama WiFi (SSID)</label>
                        <input value={localWiFi.ssid} onChange={e => setLocalWiFi(prev => ({ ...prev, ssid: e.target.value }))}
                          placeholder="Nama WiFi" style={inputStyle} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: c.textSecondary, marginBottom: "4px" }}>Password WiFi</label>
                        <input value={localWiFi.password} onChange={e => setLocalWiFi(prev => ({ ...prev, password: e.target.value }))}
                          placeholder="Password WiFi" style={inputStyle} />
                      </div>
                    </div>
                    <p style={{ margin: "8px 0 0", fontSize: "10px", color: c.textMuted, fontStyle: "italic" }}>* Informasi ini akan otomatis muncul di bagian bawah struk pesanan.</p>
                  </div>
                )}

                {/* Preview card */}
                <div style={{ padding: "14px 16px", borderRadius: "12px", background: c.pageBg, border: `1px solid ${c.borderLight}` }}>
                  <p style={{ margin: "0 0 6px", fontSize: "10px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>Preview Sidebar</p>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "10px", background: c.sidebarBg, border: `1px solid ${c.sidebarBorder}` }}>
                    <div style={{ width: 28, height: 28, borderRadius: "8px", background: `${c.primary}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Store size={13} color={c.primary} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: "11px", fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {localShift.outletName || "Nama Outlet"}
                      </p>
                      <p style={{ margin: 0, fontSize: "10px", color: c.sidebarText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {localShift.outletAddress || "Alamat belum diisi"}
                      </p>
                    </div>
                    <ChevronRight size={12} color={c.sidebarText} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══ USER MANAGEMENT ═══ */}
          {activeSection === "users" && (
            <div style={{ background: c.cardBg, borderRadius: "16px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ padding: "18px 24px", borderBottom: `1px solid ${c.border}`, background: c.primarySoft, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Daftar Pengguna & Otoritas</h3>
                  <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>Kelola siapa saja yang bisa mengakses aplikasi dan level aksesnya.</p>
                </div>
                <button onClick={() => { 
                  setEditingUser(null); 
                  setUserForm({ 
                    username: "", name: "", password: "", role: "kasir", 
                    permissions: getDefaultPermissionsForRole("kasir") 
                  }); 
                  setShowUserModal(true); 
                }}
                   style={{ padding: "8px 14px", borderRadius: "10px", border: "none", background: c.primary, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", boxShadow: `0 4px 10px ${c.primaryGlow}` }}>
                   <Plus size={15} /> Tambah User
                </button>
              </div>
              
              <div style={{ padding: "0" }}>
                {loadingUsers ? (
                  <div style={{ padding: "40px", textAlign: "center", color: c.textMuted }}>Loading data...</div>
                ) : users.length === 0 ? (
                  <div style={{ padding: "40px", textAlign: "center", color: c.textMuted }}>Belum ada data user.</div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                      <thead>
                        <tr style={{ textAlign: "left", background: c.pageBg, borderBottom: `1px solid ${c.border}` }}>
                          <th style={{ padding: "12px 20px", fontWeight: 600, color: c.textSecondary }}>Nama</th>
                          <th style={{ padding: "12px 20px", fontWeight: 600, color: c.textSecondary }}>Username</th>
                          <th style={{ padding: "12px 20px", fontWeight: 600, color: c.textSecondary }}>Role</th>
                          <th style={{ padding: "12px 20px", fontWeight: 600, color: c.textSecondary }}>Status</th>
                          <th style={{ padding: "12px 20px", fontWeight: 600, color: c.textSecondary, textAlign: "right" }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.filter(u => u.is_active === 1).map(u => (
                          <tr key={u.id} style={{ borderBottom: `1px solid ${c.borderLight}`, transition: "background 0.2s" }}>
                            <td style={{ padding: "12px 20px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <div style={{ width: 32, height: 32, borderRadius: "50%", background: u.role === "owner" ? c.primarySoft : u.role === "manager" ? c.greenSoft : c.pageBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 700, color: u.role === "owner" ? c.primary : u.role === "manager" ? c.greenDark : c.textMuted }}>
                                  {u.name.charAt(0).toUpperCase()}
                                </div>
                                <span style={{ fontWeight: 600, color: c.textPrimary }}>{u.name} {u.id === user?.id && <span style={{ fontSize: "10px", color: c.primary, background: c.primarySoft, padding: "1px 6px", borderRadius: "10px", marginLeft: "4px" }}>Anda</span>}</span>
                              </div>
                            </td>
                            <td style={{ padding: "12px 20px", color: c.textSecondary, fontFamily: "monospace" }}>{u.username}</td>
                            <td style={{ padding: "12px 20px" }}>
                              <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "3px 10px", borderRadius: "20px", background: u.role === "owner" ? c.primary + "15" : u.role === "manager" ? c.greenSoft : c.pageBg, color: u.role === "owner" ? c.primary : u.role === "manager" ? c.greenDark : c.textSecondary, fontSize: "11px", fontWeight: 700 }}>
                                {u.role === "owner" ? <ShieldCheck size={11} /> : u.role === "manager" ? <Settings2 size={11} /> : <User size={11} />}
                                {u.role.toUpperCase()}
                              </div>
                            </td>
                            <td style={{ padding: "12px 20px" }}>
                              <span style={{ fontSize: "11px", color: c.greenDark, display: "flex", alignItems: "center", gap: "4px" }}>
                                <div style={{ width: 6, height: 6, borderRadius: "50%", background: c.green }} /> Aktif
                              </span>
                            </td>
                            <td style={{ padding: "12px 20px", textAlign: "right" }}>
                              <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                                <button title="Edit User" onClick={() => { 
                                  setEditingUser(u); 
                                  setUserForm({ username: u.username, name: u.name, password: "", role: u.role, permissions: u.permissions || {} }); 
                                  setShowUserModal(true); 
                                }}
                                   style={{ padding: "6px", borderRadius: "8px", border: `1px solid ${c.border}`, background: "transparent", cursor: "pointer", color: c.textSecondary }}><Edit3 size={14} /></button>
                                <button title="Hapus User" onClick={() => { if(confirm(`Hapus user ${u.name}?`)) usersApi.delete(u.id).then(fetchUsers); }}
                                   style={{ padding: "6px", borderRadius: "8px", border: `1px solid ${c.error}30`, background: "transparent", cursor: "pointer", color: c.error }}><Trash2 size={14} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* User Modal */}
          {showUserModal && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }} onClick={() => setShowUserModal(false)}>
              <div style={{ width: "700px", maxWidth: "90vw", maxHeight: "90vh", background: "#fff", borderRadius: "20px", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 20px 50px rgba(0,0,0,0.2)" }} onClick={e => e.stopPropagation()}>
                <div style={{ padding: "20px 24px", background: c.primarySoft, borderBottom: `1px solid ${c.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: c.primary }}>{editingUser ? "Edit Pengguna" : "Tambah Pengguna Baru"}</h3>
                  <button onClick={() => setShowUserModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={20} /></button>
                </div>
                <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px", overflowY: "auto", flex: 1 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Nama Lengkap</label>
                      <input autoFocus value={userForm.name} onChange={e => setUserForm({...userForm, name: e.target.value})} placeholder="Masukkan nama panggilan/lengkap" style={inputStyle} />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Username</label>
                      <input value={userForm.username} onChange={e => setUserForm({...userForm, username: e.target.value})} placeholder="Username untuk login" style={inputStyle} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>{editingUser ? "Password Baru (Kosongkan jika tidak diubah)" : "Password"}</label>
                      <div style={{ position: "relative" }}>
                        <Key size={14} color={c.textMuted} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
                        <input type="password" value={userForm.password} onChange={e => setUserForm({...userForm, password: e.target.value})} placeholder="Min 4 karakter" style={{ ...inputStyle, paddingLeft: "34px" }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "8px" }}>Tipe Akun (Pilih Role)</label>
                      <div style={{ display: "flex", gap: "4px" }}>
                        {[
                          ...(role === "owner" ? [{ id: "owner", icon: ShieldCheck, label: "Owner" }] : []),
                           { id: "manager", icon: Settings2, label: "Manager" },
                           { id: "kasir", icon: ShoppingCart, label: "Kasir" }
                        ].map(r => (
                          <button key={r.id} onClick={() => {
                            const perms = getDefaultPermissionsForRole(r.id);
                            setUserForm({...userForm, role: r.id as any, permissions: perms});
                          }}
                            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px", borderRadius: "10px", border: `2px solid ${userForm.role === r.id ? c.primary : c.border}`, background: userForm.role === r.id ? c.primarySoft : "transparent", color: userForm.role === r.id ? c.primary : c.textSecondary, cursor: "pointer", transition: "all 0.15s" }}>
                            <r.icon size={12} />
                            <span style={{ fontSize: "11px", fontWeight: 700 }}>{r.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Granular Permissions Table */}
                  <div style={{ marginTop: "10px" }}>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: c.textPrimary, marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                      <ShieldCheck size={16} color={c.primary} /> Atur Otoritas & Hak Akses Detail
                    </label>
                    <div style={{ border: `1px solid ${c.border}`, borderRadius: "12px", overflow: "hidden" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                        <thead>
                          <tr style={{ background: c.pageBg, borderBottom: `1px solid ${c.border}` }}>
                            <th style={{ padding: "10px 16px", textAlign: "left", color: c.textSecondary, fontWeight: 700 }}>MODUL / FITUR</th>
                            {["buka", "baru", "ubah", "hapus"].map(act => (
                              <th key={act} style={{ padding: "10px 8px", width: "70px", textAlign: "center", color: c.textSecondary, fontWeight: 700, textTransform: "capitalize" }}>{act}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {permissionModules.map(m => (
                            <tr key={m.id} style={{ borderBottom: `1px solid ${c.borderLight}` }}>
                              <td style={{ padding: "10px 16px", fontWeight: 600, color: c.textPrimary }}>{m.label}</td>
                              {["buka", "baru", "ubah", "hapus"].map(act => {
                                const isSupported = m.actions.includes(act);
                                const isChecked = userForm.permissions[m.id]?.includes(act);
                                return (
                                  <td key={act} style={{ padding: "10px 8px", textAlign: "center" }}>
                                    {isSupported ? (
                                      <div onClick={() => {
                                        const current = userForm.permissions[m.id] || [];
                                        let next = [];
                                        if (isChecked) next = current.filter(x => x !== act);
                                        else next = [...current, act];
                                        setUserForm({...userForm, permissions: { ...userForm.permissions, [m.id]: next }});
                                      }} style={{ width: "20px", height: "20px", borderRadius: "5px", border: `2px solid ${isChecked ? c.primary : c.border}`, background: isChecked ? c.primary : "transparent", margin: "0 auto", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
                                        {isChecked && <CheckCircle2 size={12} color="#fff" />}
                                      </div>
                                    ) : (
                                      <span style={{ color: c.textMuted }}>-</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p style={{ margin: "8px 0 0", fontSize: "10px", color: c.textMuted, fontStyle: "italic" }}>
                      * Owner selalu memiliki akses penuh ke seluruh fitur sistem.
                    </p>
                  </div>
                </div>
                <div style={{ padding: "16px 24px", borderTop: `1px solid ${c.border}`, background: c.pageBg, display: "flex", gap: "10px" }}>
                  <button onClick={() => setShowUserModal(false)} style={{ flex: 1, padding: "12px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                  <button onClick={async () => {
                    try {
                      if (editingUser) {
                        await usersApi.update(editingUser.id, { 
                          username: userForm.username, 
                          name: userForm.name, 
                          role: userForm.role,
                          permissions: userForm.permissions
                        });
                        if (userForm.password) await usersApi.resetPassword(editingUser.id, userForm.password);
                      } else {
                        await usersApi.create(userForm);
                      }
                      setShowUserModal(false);
                      fetchUsers();
                    } catch (e: any) { alert(e.message); }
                  }} style={{ flex: 2, padding: "12px", borderRadius: "10px", border: "none", background: c.primary, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 10px ${c.primaryGlow}` }}>
                    {editingUser ? "Simpan Perubahan" : "Buat User"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Save button */}
          <div style={{ display: "flex", justifyContent: "flex-end", paddingBottom: "20px" }}>
            <button onClick={handleSave}
              style={{ padding: "13px 32px", borderRadius: "14px", border: "none", background: saved ? c.greenDark : `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "14px", fontWeight: 700, cursor: "pointer", boxShadow: `0 6px 18px ${saved ? c.greenSoft : c.primaryGlow}`, transition: "all 0.3s", display: "flex", alignItems: "center", gap: "8px" }}>
              {saved ? <><CheckCircle2 size={16} /> Tersimpan!</> : <><Save size={16} /> Simpan Pengaturan</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
