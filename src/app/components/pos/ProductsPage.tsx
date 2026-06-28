import { useState, useEffect } from "react";
import { Header } from "./Header";
import { c } from "./colors";
import { Search, Plus, MoreVertical, Tag, Package, X, Edit2, Trash2, Grid, List } from "lucide-react";
import { api, getSavedUser, hasPermission } from "../../lib/api";

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  is_active: number;
}

const defaultCategories = [
  { id: 1, name: "Kopi", color: c.primary, bg: c.primarySoft, icon: "☕" },
  { id: 2, name: "Non-Kopi", color: c.green, bg: c.greenSoft, icon: "🍵" },
  { id: 3, name: "Makanan", color: "#E09820", bg: "#FDF4D0", icon: "🍞" },
  { id: 4, name: "Dessert", color: "#E07070", bg: "#FDEAEA", icon: "🍰" },
  { id: 5, name: "Minuman", color: "#5AAEE0", bg: "#E4F2FC", icon: "🥤" },
];

const fmt = (v: number) => "Rp " + v.toLocaleString("id-ID");

export function ProductsPage() {
  const user = getSavedUser();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"products" | "categories">("products");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("Semua");
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState("Kopi");
  const [newImage, setNewImage] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const res = await api.get<Product[]>("/api/products");
      setProducts(res);
    } catch (err) {
      console.error("Gagal memuat produk:", err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setNewName("");
    setNewPrice("");
    setNewCategory("Kopi");
    setNewImage("");
    setEditingProduct(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setNewName(p.name);
    setNewPrice(String(p.price));
    setNewCategory(p.category);
    setNewImage(p.image || "");
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (!newName || !newPrice) return alert("Nama dan Harga wajib diisi");

      const payload = {
        name: newName,
        price: parseFloat(newPrice),
        category: newCategory,
        image: newImage || "",
      };

      if (editingProduct) {
        await api.put(`/api/products/${editingProduct.id}`, payload);
      } else {
        await api.post("/api/products", payload);
      }

      setShowModal(false);
      resetForm();
      loadProducts();
    } catch (err) {
      alert("Gagal menyimpan produk");
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus produk ini?")) return;
    try {
      await api.delete(`/api/products/${id}`);
      loadProducts();
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "Semua" || p.category === filterCat;
    return matchSearch && matchCat;
  });

  // Hitung item per kategori dari data real
  const categories = defaultCategories.map(cat => ({
    ...cat,
    items: products.filter(p => p.category === cat.name).length
  }));

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <Header title="Produk" subtitle="Kelola daftar produk dan kategori menu kafe Anda." />

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Tabs */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "4px", background: c.surface, padding: "4px", borderRadius: "12px", border: `1px solid ${c.border}` }}>
            {(["products", "categories"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{ padding: "8px 20px", borderRadius: "9px", border: "none", background: activeTab === tab ? c.primary : "transparent", color: activeTab === tab ? "#fff" : c.textSecondary, fontSize: "13px", fontWeight: activeTab === tab ? 600 : 400, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", boxShadow: activeTab === tab ? `0 4px 10px ${c.primaryGlow}` : "none" }}
              >
                {tab === "products" ? <Package size={13} /> : <Tag size={13} />}
                {tab === "products" ? "Daftar Produk" : "Kategori Produk"}
              </button>
            ))}
          </div>
          {hasPermission(user, "produk", "baru") && (
            <button
              onClick={openCreate}
              style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", cursor: "pointer", fontWeight: 600, boxShadow: `0 4px 12px ${c.primaryGlow}` }}
            >
              <Plus size={14} /> {activeTab === "products" ? "Tambah Produk" : "Tambah Kategori"}
            </button>
          )}
        </div>

        {activeTab === "products" && (
          <>
            {/* Filters */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", background: c.cardBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "8px 12px", flex: 1, maxWidth: "280px" }}>
                <Search size={13} color={c.textMuted} />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari produk..." style={{ border: "none", background: "transparent", outline: "none", fontSize: "12px", color: c.textPrimary, width: "100%" }} />
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                {["Semua", ...categories.map((c) => c.name)].map((cat) => (
                  <button key={cat} onClick={() => setFilterCat(cat)}
                    style={{ padding: "6px 12px", borderRadius: "8px", border: `1px solid ${filterCat === cat ? c.primary : c.border}`, background: filterCat === cat ? c.primarySoft : "transparent", color: filterCat === cat ? c.primary : c.textSecondary, fontSize: "11px", cursor: "pointer", fontWeight: filterCat === cat ? 600 : 400 }}>
                    {cat}
                  </button>
                ))}
              </div>
              <div style={{ marginLeft: "auto", display: "flex", gap: "4px", background: c.surface, padding: "3px", borderRadius: "8px", border: `1px solid ${c.border}` }}>
                {([["grid", Grid], ["list", List]] as const).map(([mode, Icon]) => (
                  <button key={mode} onClick={() => setViewMode(mode as "grid" | "list")}
                    style={{ width: "28px", height: "28px", borderRadius: "6px", border: "none", background: viewMode === mode ? c.primary : "transparent", color: viewMode === mode ? "#fff" : c.textMuted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon size={13} />
                  </button>
                ))}
              </div>
            </div>

            {loading && (
              <div style={{ textAlign: "center", padding: "40px", color: c.textMuted, fontSize: "13px" }}>Memuat produk...</div>
            )}

            {!loading && filtered.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px", color: c.textMuted, fontSize: "13px" }}>
                {products.length === 0 ? 'Belum ada produk. Klik "Tambah Produk" untuk menambahkan.' : "Tidak ada produk yang cocok dengan filter."}
              </div>
            )}

            {!loading && filtered.length > 0 && viewMode === "list" && (
              <div style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: "50px 2fr 1fr 1fr 1fr 140px", padding: "10px 20px", background: c.pageBg, borderBottom: `1px solid ${c.borderLight}` }}>
                  {["", "Produk", "Kategori", "Harga Jual", "Status", "Aksi"].map((h) => (
                    <span key={h} style={{ fontSize: "10px", fontWeight: 700, color: c.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</span>
                  ))}
                </div>
                {filtered.map((p, i) => (
                  <div key={p.id}
                    style={{ display: "grid", gridTemplateColumns: "50px 2fr 1fr 1fr 1fr 140px", padding: "12px 20px", borderBottom: i < filtered.length - 1 ? `1px solid ${c.borderLight}` : "none", alignItems: "center", cursor: "pointer", transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.background = c.pageBg}
                    onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.background = "transparent"}
                  >
                    {p.image ? (
                      <img src={p.image} alt={p.name} style={{ width: "36px", height: "36px", borderRadius: "8px", objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: "36px", height: "36px", borderRadius: "8px", background: c.primarySoft, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px" }}>📦</div>
                    )}
                    <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: c.textPrimary }}>{p.name}</p>
                    <span style={{ fontSize: "11px", color: c.textSecondary }}>{p.category}</span>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: c.primary }}>{fmt(p.price)}</span>
                    <span style={{ fontSize: "10px", color: p.is_active ? c.greenDark : c.errorDark, background: p.is_active ? c.greenSoft : c.errorSoft, padding: "1px 6px", borderRadius: "4px", fontWeight: 600, width: "fit-content" }}>
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {hasPermission(user, "produk", "ubah") && (
                        <button onClick={() => openEdit(p)}
                          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.primary}`, background: c.primarySoft, color: c.primary, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                          <Edit2 size={12} /> Edit
                        </button>
                      )}
                      {hasPermission(user, "produk", "hapus") && (
                        <button onClick={() => handleDelete(p.id)}
                          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.errorSoft}`, background: c.errorSoft, color: c.errorDark, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                          <Trash2 size={12} /> Hapus
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && filtered.length > 0 && viewMode === "grid" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "12px" }}>
                {filtered.map((p) => (
                  <div key={p.id} style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, overflow: "hidden", boxShadow: "0 2px 8px rgba(42,189,185,0.06)" }}>
                    <div style={{ position: "relative" }}>
                      {p.image ? (
                        <img src={p.image} alt={p.name} style={{ width: "100%", height: "120px", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "100%", height: "120px", background: c.primarySoft, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "36px" }}>📦</div>
                      )}
                      <div style={{ position: "absolute", top: "8px", right: "8px" }}>
                        <span style={{ fontSize: "10px", color: p.is_active ? c.greenDark : c.errorDark, background: p.is_active ? c.greenSoft : c.errorSoft, padding: "2px 7px", borderRadius: "20px", fontWeight: 700 }}>
                          {p.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                    </div>
                    <div style={{ padding: "12px" }}>
                      <p style={{ margin: "0 0 2px", fontSize: "13px", fontWeight: 700, color: c.textPrimary }}>{p.name}</p>
                      <p style={{ margin: "0 0 8px", fontSize: "10px", color: c.textMuted }}>{p.category}</p>
                      <p style={{ margin: "0 0 8px", fontSize: "14px", fontWeight: 800, color: c.primary }}>{fmt(p.price)}</p>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {hasPermission(user, "produk", "ubah") && (
                          <button onClick={() => openEdit(p)}
                            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.primary}`, background: c.primarySoft, color: c.primary, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                            <Edit2 size={12} /> Edit
                          </button>
                        )}
                        {hasPermission(user, "produk", "hapus") && (
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }}
                            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "6px 8px", borderRadius: "6px", border: `1px solid ${c.errorSoft}`, background: c.errorSoft, color: c.errorDark, fontSize: "11px", cursor: "pointer", fontWeight: 600 }}>
                            <Trash2 size={12} /> Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "categories" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "12px" }}>
            {categories.map((cat) => (
              <div key={cat.id} style={{ background: c.cardBg, borderRadius: "14px", border: `1px solid ${c.border}`, padding: "20px", boxShadow: "0 2px 8px rgba(42,189,185,0.06)", display: "flex", alignItems: "center", gap: "16px" }}>
                <div style={{ width: "56px", height: "56px", borderRadius: "16px", background: cat.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px", flexShrink: 0 }}>
                  {cat.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: "0 0 3px", fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>{cat.name}</p>
                  <p style={{ margin: 0, fontSize: "12px", color: c.textMuted }}>{cat.items} produk aktif</p>
                  <div style={{ marginTop: "8px", height: "4px", borderRadius: "2px", background: c.borderLight, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.min((cat.items / 10) * 100, 100)}%`, background: cat.color, borderRadius: "2px" }} />
                  </div>
                </div>
              </div>
            ))}
            {hasPermission(user, "produk", "baru") && (
              <div
                onClick={openCreate}
                style={{ background: c.primarySoft, borderRadius: "14px", border: `2px dashed ${c.primary}50`, padding: "20px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer", minHeight: "100px", transition: "all 0.15s" }}
                onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.background = c.primaryLight}
                onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.background = c.primarySoft}
              >
                <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: c.primary, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Plus size={18} color="#fff" />
                </div>
                <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: c.primary }}>Tambah Kategori</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }} onClick={() => { setShowModal(false); resetForm(); }}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "480px", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>
                {editingProduct ? "Edit Produk" : (activeTab === "products" ? "Tambah Produk Baru" : "Tambah Kategori")}
              </h3>
              <button onClick={() => { setShowModal(false); resetForm(); }} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {activeTab === "products" || editingProduct ? (
                <>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>Nama Produk</label>
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Masukkan nama produk"
                      style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>Harga Jual (Rp)</label>
                    <input
                      type="number"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="0"
                      style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>Kategori</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }}
                    >
                      {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>URL Gambar (opsional)</label>
                    <input
                      value={newImage}
                      onChange={(e) => setNewImage(e.target.value)}
                      placeholder="https://..."
                      style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>Nama Kategori</label>
                    <input style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "13px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>Emoji Ikon</label>
                    <input placeholder="☕" style={{ width: "100%", padding: "10px 12px", borderRadius: "9px", border: `1px solid ${c.border}`, background: c.surface, fontSize: "20px", outline: "none", boxSizing: "border-box", color: c.textPrimary }} />
                  </div>
                </>
              )}
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button onClick={() => { setShowModal(false); resetForm(); }} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleSave} style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 12px ${c.primaryGlow}` }}>
                  {editingProduct ? "Simpan Perubahan" : "Simpan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
