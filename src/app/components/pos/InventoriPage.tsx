import { useState } from "react";
import { Header } from "./Header";
import { c } from "./colors";
import {
  Package, Truck, ClipboardList, Plus, X, CheckCircle2, Clock,
  AlertTriangle, XCircle, Search, ChevronRight, Filter, Edit2, Trash2,
} from "lucide-react";
import { useAppStore } from "../../store/appStore";
import type { GoodsReceipt, StockItem } from "../../store/appStore";
import { fmtRp } from "../../lib/taxUtils";
import { getSavedUser, hasPermission } from "../../lib/api";

type Tab = "stok" | "penerimaan" | "mutasi";

const statusMap: Record<GoodsReceipt["status"], { label: string; color: string; bg: string; icon: React.ElementType }> = {
  pending: { label: "Menunggu", color: "#C89820", bg: "#FDF4D0", icon: Clock },
  partial: { label: "Diterima Sebagian", color: c.primary, bg: c.primarySoft, icon: AlertTriangle },
  received: { label: "Diterima Semua", color: c.greenDark, bg: c.greenSoft, icon: CheckCircle2 },
  rejected: { label: "Ditolak", color: c.errorDark, bg: c.errorSoft, icon: XCircle },
};

const getStatusDisplay = (status: string | undefined) => {
  return statusMap[status as GoodsReceipt["status"]] || { label: "Tidak Diketahui", color: c.textMuted, bg: c.borderLight, icon: Clock };
};

export function InventoriPage() {
  const user = getSavedUser();
  const { stock, goodsReceipts, addGoodsReceipt, updateGoodsReceipt, addStockItem, updateStockItem, deleteStockItem } = useAppStore();
  const [activeTab, setActiveTab] = useState<Tab>("stok");
  const [showAddReceipt, setShowAddReceipt] = useState(false);
  const [showAddStock, setShowAddStock] = useState(false);
  const [showEditStock, setShowEditStock] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState<GoodsReceipt | null>(null);
  const [searchStock, setSearchStock] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [updateQty, setUpdateQtyVal] = useState("");
  const [editingStockItem, setEditingStockItem] = useState<StockItem | null>(null);
  const [newReceipt, setNewReceipt] = useState({
    productId: 0, productName: "", qtyRequested: "", unit: "pcs", fromWarehouse: "Gudang Pusat", notes: "",
  });
  const [newStock, setNewStock] = useState({
    name: "", category: "Bahan Baku", unit: "kg", stockCurrent: "0", stockMin: "5", stockMax: "50"
  });

  const handleAddStock = () => {
    if (!newStock.name) return;
    addStockItem({
      name: newStock.name,
      category: newStock.category,
      unit: newStock.unit,
      stockCurrent: Number(newStock.stockCurrent),
      stockMin: Number(newStock.stockMin),
      stockMax: Number(newStock.stockMax)
    });
    setNewStock({ name: "", category: "Bahan Baku", unit: "kg", stockCurrent: "0", stockMin: "5", stockMax: "50" });
    setShowAddStock(false);
  };

  const resetStockForm = () => {
    setNewStock({ name: "", category: "Bahan Baku", unit: "kg", stockCurrent: "0", stockMin: "5", stockMax: "50" });
    setEditingStockItem(null);
  };

  const openEditStock = (item: StockItem) => {
    setEditingStockItem(item);
    setNewStock({
      name: item.name,
      category: item.category,
      unit: item.unit,
      stockCurrent: String(item.stockCurrent),
      stockMin: String(item.stockMin),
      stockMax: String(item.stockMax)
    });
    setShowEditStock(true);
  };

  const handleSaveStock = () => {
    if (!newStock.name) return;
    if (editingStockItem) {
      updateStockItem(editingStockItem.id, {
        name: newStock.name,
        category: newStock.category,
        unit: newStock.unit,
        stockCurrent: Number(newStock.stockCurrent),
        stockMin: Number(newStock.stockMin),
        stockMax: Number(newStock.stockMax)
      });
      setShowEditStock(false);
      resetStockForm();
    }
  };

  const handleDeleteStock = (id: number) => {
    if (!confirm("Hapus item stok ini?")) return;
    deleteStockItem(id);
  };

  const filteredStock = stock.filter(s =>
    s.name.toLowerCase().includes(searchStock.toLowerCase())
  );

  const filteredReceipts = goodsReceipts.filter(r =>
    filterStatus === "all" || r.status === filterStatus
  );

  const pendingCount = goodsReceipts.filter(r => r.status === "pending").length;

  const getStockStatus = (s: typeof stock[0]) => {
    if (s.stockCurrent <= 0) return { label: "Habis", color: c.errorDark, bg: c.errorSoft };
    if (s.stockCurrent <= s.stockMin) return { label: "Menipis", color: c.warningDark, bg: c.warningSoft };
    return { label: "Aman", color: c.greenDark, bg: c.greenSoft };
  };

  const handleAddReceipt = () => {
    if (!newReceipt.productId || !newReceipt.qtyRequested) return;
    const now = new Date().toISOString().slice(0, 10);
    
    // Cari produk di stock untuk memastikan data valid
    const selectedProduct = stock.find(s => s.id === newReceipt.productId);
    if (!selectedProduct) return;

    addGoodsReceipt({
      receiptNo: `PB-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      qtyRequested: parseInt(newReceipt.qtyRequested),
      qtyReceived: 0,
      unit: newReceipt.unit || selectedProduct.unit,
      fromWarehouse: newReceipt.fromWarehouse,
      status: "pending",
      requestDate: now,
      notes: newReceipt.notes,
      qcPassed: false,
    });
    setNewReceipt({ productId: 0, productName: "", qtyRequested: "", unit: "pcs", fromWarehouse: "Gudang Pusat", notes: "" });
    setShowAddReceipt(false);
  };

  const handleUpdateReceipt = (receipt: GoodsReceipt) => {
    const qty = parseInt(updateQty) || 0;
    const status: GoodsReceipt["status"] =
      qty >= receipt.qtyRequested ? "received" :
        qty > 0 ? "partial" : "pending";
    updateGoodsReceipt(receipt.id, {
      qtyReceived: qty,
      status,
      receiveDate: new Date().toISOString().slice(0, 10),
      qcPassed: qty > 0,
    });
    setShowUpdateModal(null);
    setUpdateQtyVal("");
  };

  const tabs = [
    { id: "stok" as Tab, label: "Stok Produk", icon: Package },
    { id: "penerimaan" as Tab, label: "Penerimaan Barang", icon: Truck, badge: pendingCount },
    { id: "mutasi" as Tab, label: "Mutasi Stok", icon: ClipboardList },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <Header title="Inventori" subtitle="Kelola stok, penerimaan barang dari gudang, dan audit stok outlet." />

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>

        {/* Tabs */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "4px", background: c.surface, padding: "4px", borderRadius: "12px", border: `1px solid ${c.border}` }}>
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                style={{ padding: "8px 16px", borderRadius: "9px", border: "none", background: activeTab === tab.id ? c.primary : "transparent", color: activeTab === tab.id ? "#fff" : c.textSecondary, fontSize: "12px", fontWeight: activeTab === tab.id ? 600 : 400, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", position: "relative", boxShadow: activeTab === tab.id ? `0 4px 10px ${c.primaryGlow}` : "none" }}>
                <tab.icon size={13} />
                {tab.label}
                {"badge" in tab && tab.badge! > 0 && (
                  <span style={{ position: "absolute", top: 4, right: 4, width: 14, height: 14, borderRadius: "50%", background: c.error, color: "#fff", fontSize: 8, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
          {(activeTab === "penerimaan" && hasPermission(user, "inventori", "baru")) && (
            <button onClick={() => setShowAddReceipt(true)}
              style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", cursor: "pointer", fontWeight: 600, boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
              <Plus size={14} /> Request Barang
            </button>
          )}
          {(activeTab === "stok" && hasPermission(user, "inventori", "baru")) && (
            <button onClick={() => setShowAddStock(true)}
              style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", cursor: "pointer", fontWeight: 600, boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
              <Plus size={14} /> Tambah Item
            </button>
          )}
        </div>

        {/* ═══ STOK PRODUK ═══ */}
        {activeTab === "stok" && (
          <>
            {/* Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" }}>
              {[
                { label: "Total Item", value: String(stock.length), color: c.primary, bg: c.primarySoft },
                { label: "Stok Menipis", value: String(stock.filter(s => s.stockCurrent > 0 && s.stockCurrent <= s.stockMin).length), color: c.warningDark, bg: c.warningSoft },
                { label: "Stok Habis", value: String(stock.filter(s => s.stockCurrent <= 0).length), color: c.errorDark, bg: c.errorSoft },
              ].map(s => (
                <div key={s.label} style={{ background: c.cardBg, borderRadius: "12px", padding: "16px 20px", border: `1px solid ${c.border}`, display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ width: 40, height: 40, borderRadius: "10px", background: s.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Package size={18} color={s.color} />
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>{s.label}</p>
                    <p style={{ margin: "2px 0 0", fontSize: "22px", fontWeight: 800, color: s.color }}>{s.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Search */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", background: c.cardBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "10px 14px", maxWidth: 320 }}>
              <Search size={14} color={c.textMuted} />
              <input value={searchStock} onChange={e => setSearchStock(e.target.value)} placeholder="Cari bahan / produk..."
                style={{ border: "none", background: "transparent", outline: "none", fontSize: "13px", color: c.textPrimary, width: "100%" }} />
            </div>

            {/* Stock table */}
            <div style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 80px 80px 80px 120px", padding: "10px 20px", background: c.pageBg, borderBottom: `1px solid ${c.borderLight}` }}>
                {["Nama Bahan/Produk", "Kategori", "Stok", "Min", "Max", "Aksi"].map(h => (
                  <span key={h} style={{ fontSize: "10px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</span>
                ))}
              </div>
              {filteredStock.map((s, i) => {
                const sts = getStockStatus(s);
                const pct = Math.min((s.stockCurrent / s.stockMax) * 100, 100);
                return (
                  <div key={s.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 80px 80px 80px 120px", padding: "13px 20px", borderBottom: i < filteredStock.length - 1 ? `1px solid ${c.borderLight}` : "none", alignItems: "center" }}>
                    <div>
                      <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: c.textPrimary }}>{s.name}</p>
                      <div style={{ height: 4, borderRadius: 2, background: c.borderLight, marginTop: 4, width: "80%" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: sts.color, borderRadius: 2 }} />
                      </div>
                    </div>
                    <span style={{ fontSize: "11px", color: c.textMuted, background: c.pageBg, padding: "2px 8px", borderRadius: "6px", width: "fit-content" }}>{s.category}</span>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: sts.color }}>{s.stockCurrent} {s.unit}</span>
                    <span style={{ fontSize: "12px", color: c.textMuted }}>{s.stockMin}</span>
                    <span style={{ fontSize: "12px", color: c.textMuted }}>{s.stockMax}</span>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {hasPermission(user, "inventori", "ubah") && (
                        <button onClick={() => openEditStock(s)}
                          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.primary}`, background: c.primarySoft, color: c.primary, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                          <Edit2 size={12} /> Edit
                        </button>
                      )}
                      {hasPermission(user, "inventori", "hapus") && (
                        <button onClick={() => handleDeleteStock(s.id)}
                          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.errorSoft}`, background: c.errorSoft, color: c.errorDark, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                          <Trash2 size={12} /> Hapus
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ═══ PENERIMAAN BARANG ═══ */}
        {activeTab === "penerimaan" && (
          <>
            {/* Filter status */}
            <div style={{ display: "flex", gap: "6px" }}>
              {[["all", "Semua"], ["pending", "Menunggu"], ["partial", "Sebagian"], ["received", "Diterima"], ["rejected", "Ditolak"]].map(([val, lbl]) => (
                <button key={val} onClick={() => setFilterStatus(val)}
                  style={{ padding: "6px 14px", borderRadius: "20px", border: `1px solid ${filterStatus === val ? c.primary : c.border}`, background: filterStatus === val ? c.primary : "transparent", color: filterStatus === val ? "#fff" : c.textSecondary, fontSize: "12px", cursor: "pointer", fontWeight: filterStatus === val ? 600 : 400 }}>
                  {lbl}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {filteredReceipts.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px", background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, color: c.textMuted }}>
                  <Truck size={32} color={c.border} strokeWidth={1.5} style={{ margin: "0 auto 12px", display: "block" }} />
                  <p style={{ margin: 0, fontSize: "13px" }}>Tidak ada penerimaan barang</p>
                </div>
              ) : filteredReceipts.map(r => {
                const st = getStatusDisplay(r.status);
                const pct = r.qtyRequested > 0 ? Math.round((r.qtyReceived / r.qtyRequested) * 100) : 0;
                return (
                  <div key={r.id} style={{ background: c.cardBg, borderRadius: "14px", border: `1.5px solid ${r.status === "pending" ? c.warning + "50" : r.status === "received" ? c.green + "40" : c.border}`, padding: "16px 20px" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "10px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          <span style={{ fontSize: "11px", fontFamily: "monospace", fontWeight: 700, color: c.primary, background: c.primarySoft, padding: "2px 8px", borderRadius: "6px" }}>{r.receiptNo}</span>
                          <span style={{ fontSize: "10px", fontWeight: 700, color: st.color, background: st.bg, padding: "2px 9px", borderRadius: "20px", display: "flex", alignItems: "center", gap: "4px" }}>
                            <st.icon size={9} />{st.label}
                          </span>
                        </div>
                        <h4 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>{r.productName}</h4>
                        <div style={{ display: "flex", gap: "12px", fontSize: "11px", color: c.textMuted }}>
                          <span>📦 Dari: {r.fromWarehouse}</span>
                          <span>📅 Req: {r.requestDate}</span>
                          {r.receiveDate && <span>✅ Terima: {r.receiveDate}</span>}
                        </div>
                      </div>
                      {(r.status !== "received" && r.status !== "rejected" && hasPermission(user, "inventori", "ubah")) && (
                        <button onClick={() => { setShowUpdateModal(r); setUpdateQtyVal(String(r.qtyReceived || "")); }}
                          style={{ display: "flex", alignItems: "center", gap: "6px", padding: "7px 14px", borderRadius: "8px", border: `1px solid ${c.primary}`, background: c.primarySoft, color: c.primary, fontSize: "12px", cursor: "pointer", fontWeight: 600, whiteSpace: "nowrap" }}>
                          Update QC <ChevronRight size={12} />
                        </button>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: r.notes ? "8px" : 0 }}>
                      <span style={{ fontSize: "12px", color: c.textSecondary, whiteSpace: "nowrap" }}>
                        {r.qtyReceived}/{r.qtyRequested} {r.unit}
                      </span>
                      <div style={{ flex: 1, height: 6, borderRadius: 3, background: c.borderLight, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: r.status === "received" ? c.greenDark : r.status === "rejected" ? c.errorDark : c.primary, borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: c.primary }}>{pct}%</span>
                    </div>
                    {r.notes && (
                      <p style={{ margin: "8px 0 0", fontSize: "11px", color: c.textMuted, fontStyle: "italic" }}>📝 {r.notes}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ═══ MUTASI STOK ═══ */}
        {activeTab === "mutasi" && (
          <div style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
            <div style={{ padding: "14px 20px", background: c.pageBg, borderBottom: `1px solid ${c.borderLight}`, display: "grid", gridTemplateColumns: "1fr 1fr 80px 80px 100px 100px" }}>
              {["No. Penerimaan", "Produk", "Req", "Terima", "Gudang Asal", "Status"].map(h => (
                <span key={h} style={{ fontSize: "10px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</span>
              ))}
            </div>
            {goodsReceipts.map((r, i) => {
              const st = getStatusDisplay(r.status);
              return (
                <div key={r.id} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 80px 80px 100px 100px", padding: "12px 20px", borderBottom: i < goodsReceipts.length - 1 ? `1px solid ${c.borderLight}` : "none", alignItems: "center" }}>
                  <span style={{ fontSize: "11px", fontFamily: "monospace", fontWeight: 700, color: c.primary }}>{r.receiptNo}</span>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: c.textPrimary }}>{r.productName}</span>
                  <span style={{ fontSize: "12px", color: c.textSecondary }}>{r.qtyRequested} {r.unit}</span>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: r.qtyReceived >= r.qtyRequested ? c.greenDark : c.primary }}>{r.qtyReceived} {r.unit}</span>
                  <span style={{ fontSize: "11px", color: c.textMuted }}>{r.fromWarehouse}</span>
                  <span style={{ fontSize: "10px", fontWeight: 700, color: st.color, background: st.bg, padding: "2px 8px", borderRadius: "12px", width: "fit-content" }}>{st.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ═══ ADD STOCK MODAL ═══ */}
      {showAddStock && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => setShowAddStock(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "420px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Tambah Item Stok</h3>
              <button onClick={() => setShowAddStock(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {[
                { label: "Nama Item", val: newStock.name, set: (v: string) => setNewStock({...newStock, name: v}) },
                { label: "Kategori", val: newStock.category, set: (v: string) => setNewStock({...newStock, category: v}) },
                { label: "Satuan (kg/pcs/ltr)", val: newStock.unit, set: (v: string) => setNewStock({...newStock, unit: v}) },
              ].map(f => (
                <div key={f.label}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>{f.label}</label>
                  <input value={f.val} onChange={e => f.set(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              ))}
              <div style={{ display: "flex", gap: "10px" }}>
                {[
                    { label: "Stok Awal", val: newStock.stockCurrent, set: (v: string) => setNewStock({...newStock, stockCurrent: v}) },
                    { label: "Min", val: newStock.stockMin, set: (v: string) => setNewStock({...newStock, stockMin: v}) },
                    { label: "Max", val: newStock.stockMax, set: (v: string) => setNewStock({...newStock, stockMax: v}) }
                ].map(f => (
                    <div key={f.label} style={{ flex: 1 }}>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>{f.label}</label>
                        <input type="number" value={f.val} onChange={e => f.set(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                    </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button onClick={() => setShowAddStock(false)} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleAddStock} style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 12px ${c.primaryGlow}` }}>Simpan</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ ADD RECEIPT MODAL ═══ */}
      {showAddReceipt && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => setShowAddReceipt(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "460px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Truck size={16} color={c.primary} />
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Request Penerimaan Barang</h3>
              </div>
              <button onClick={() => setShowAddReceipt(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Produk / Bahan Baku</label>
                  <select 
                    value={newReceipt.productId} 
                    onChange={e => {
                        const pid = Number(e.target.value);
                        const p = stock.find(s => s.id === pid);
                        setNewReceipt(prev => ({ ...prev, productId: pid, productName: p?.name || "", unit: p?.unit || "pcs" }));
                    }}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }}
                  >
                    <option value={0}>-- Pilih Produk --</option>
                    {stock.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.stockCurrent} {s.unit})</option>
                    ))}
                  </select>
              </div>

              {[
                { key: "fromWarehouse", label: "Dari Gudang", placeholder: "Gudang Pusat" },
                { key: "notes", label: "Catatan (opsional)", placeholder: "Keterangan tambahan..." },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>{f.label}</label>
                  <input value={(newReceipt as any)[f.key]} onChange={e => setNewReceipt(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              ))}
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Qty Diminta</label>
                  <input type="number" value={newReceipt.qtyRequested} onChange={e => setNewReceipt(prev => ({ ...prev, qtyRequested: e.target.value }))}
                    placeholder="0"
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Satuan</label>
                  <select value={newReceipt.unit} onChange={e => setNewReceipt(prev => ({ ...prev, unit: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", color: c.textPrimary }}>
                    {["pcs", "kg", "liter", "botol", "karton", "sachet"].map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => setShowAddReceipt(false)} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleAddReceipt}
                  style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
                  Kirim Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ UPDATE QC MODAL ═══ */}
      {showUpdateModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => setShowUpdateModal(null)}>
          <div style={{ background: c.cardBg, borderRadius: "16px", width: "380px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${c.border}`, background: c.primarySoft }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Update Penerimaan — QC</h3>
              <p style={{ margin: "4px 0 0", fontSize: "12px", color: c.textMuted }}>{showUpdateModal.productName} · Request: {showUpdateModal.qtyRequested} {showUpdateModal.unit}</p>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>
                  Qty Diterima (maks: {showUpdateModal.qtyRequested} {showUpdateModal.unit})
                </label>
                <input type="number" min={0} max={showUpdateModal.qtyRequested} value={updateQty}
                  onChange={e => setUpdateQtyVal(e.target.value)}
                  autoFocus
                  style={{ width: "100%", padding: "12px 14px", borderRadius: "9px", border: `1.5px solid ${c.primary}`, background: c.surface, fontSize: "16px", fontWeight: 700, color: c.primary, outline: "none", boxSizing: "border-box" }} />
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                {[0, Math.floor(showUpdateModal.qtyRequested / 2), showUpdateModal.qtyRequested].map(v => (
                  <button key={v} onClick={() => setUpdateQtyVal(String(v))}
                    style={{ flex: 1, padding: "7px", borderRadius: "8px", border: `1px solid ${c.border}`, background: parseInt(updateQty) === v ? c.primarySoft : "transparent", color: parseInt(updateQty) === v ? c.primary : c.textSecondary, fontSize: "11px", cursor: "pointer", fontWeight: parseInt(updateQty) === v ? 700 : 400 }}>
                    {v === 0 ? "Tolak" : v === showUpdateModal.qtyRequested ? "Semua" : `${v} (Sebagian)`}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => { updateGoodsReceipt(showUpdateModal.id, { status: "rejected", qtyReceived: 0, receiveDate: new Date().toISOString().slice(0, 10), qcPassed: false }); setShowUpdateModal(null); }}
                  style={{ flex: 1, padding: "10px", borderRadius: "9px", border: `1px solid ${c.errorSoft}`, background: c.errorSoft, color: c.errorDark, fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                  Tolak Semua
                </button>
                <button onClick={() => handleUpdateReceipt(showUpdateModal)}
                  style={{ flex: 2, padding: "10px", borderRadius: "9px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "12px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 12px ${c.primaryGlow}`, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                  <CheckCircle2 size={13} /> Konfirmasi Terima
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ EDIT STOCK MODAL ═══ */}
      {showEditStock && editingStockItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => setShowEditStock(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "420px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Edit Item Stok</h3>
              <button onClick={() => setShowEditStock(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {[
                { label: "Nama Item", val: newStock.name, set: (v: string) => setNewStock({...newStock, name: v}) },
                { label: "Kategori", val: newStock.category, set: (v: string) => setNewStock({...newStock, category: v}) },
                { label: "Satuan (kg/pcs/ltr)", val: newStock.unit, set: (v: string) => setNewStock({...newStock, unit: v}) },
              ].map(f => (
                <div key={f.label}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>{f.label}</label>
                  <input value={f.val} onChange={e => f.set(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                </div>
              ))}
              <div style={{ display: "flex", gap: "10px" }}>
                {[
                    { label: "Stok Saat Ini", val: newStock.stockCurrent, set: (v: string) => setNewStock({...newStock, stockCurrent: v}) },
                    { label: "Min", val: newStock.stockMin, set: (v: string) => setNewStock({...newStock, stockMin: v}) },
                    { label: "Max", val: newStock.stockMax, set: (v: string) => setNewStock({...newStock, stockMax: v}) }
                ].map(f => (
                    <div key={f.label} style={{ flex: 1 }}>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>{f.label}</label>
                        <input type="number" value={f.val} onChange={e => f.set(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                    </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button onClick={() => { setShowEditStock(false); resetStockForm(); }} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleSaveStock} style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 12px ${c.primaryGlow}` }}>Simpan Perubahan</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
