import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search, Plus, Minus, Trash2, User, ChevronDown, X, Percent,
  CreditCard, Banknote, QrCode, CheckCircle2, Tag, Receipt,
  UserPlus, Phone, Mail, Hash, MapPin, Star, Printer, Keyboard, ShieldAlert
} from "lucide-react";
import { c } from "./colors";
import { useAppStore } from "../../store/appStore";
import { calcTax, fmtRp } from "../../lib/taxUtils";
import { printAllReceipts, generateOrderNo } from "../../lib/printService";
import { getSavedUser, hasPermission } from "../../lib/api";
import type { Customer, Transaction } from "../../store/appStore";

const categories = ["Semua", "Kopi", "Non-Kopi", "Makanan", "Dessert", "Minuman"];

const products = [
  { id: 1, name: "Caffe Latte", category: "Kopi", price: 35000, image: "https://images.unsplash.com/photo-1688624535804-7f31e358b66b?w=300&q=80", available: true },
  { id: 2, name: "Cappuccino", category: "Kopi", price: 33000, image: "https://images.unsplash.com/photo-1769412340380-5d24f88c8576?w=300&q=80", available: true },
  { id: 3, name: "Iced Cold Brew", category: "Kopi", price: 30000, image: "https://images.unsplash.com/photo-1743584637392-75faeaae66c1?w=300&q=80", available: true },
  { id: 4, name: "Matcha Latte", category: "Non-Kopi", price: 32000, image: "https://images.unsplash.com/photo-1618309114154-6c1198efedf9?w=300&q=80", available: true },
  { id: 5, name: "Fruit Smoothie", category: "Minuman", price: 28000, image: "https://images.unsplash.com/photo-1564956213070-84f5a0cb2407?w=300&q=80", available: true },
  { id: 6, name: "Croissant", category: "Makanan", price: 25000, image: "https://images.unsplash.com/photo-1571157577110-493b325fdd3d?w=300&q=80", available: true },
  { id: 7, name: "Club Sandwich", category: "Makanan", price: 45000, image: "https://images.unsplash.com/photo-1765192846132-0e5186ad3ba9?w=300&q=80", available: true },
  { id: 8, name: "Chocolate Cake", category: "Dessert", price: 38000, image: "https://images.unsplash.com/photo-1649585735470-ea75bc2b6b42?w=300&q=80", available: true },
  { id: 9, name: "Espresso", category: "Kopi", price: 22000, image: "https://images.unsplash.com/photo-1769412340380-5d24f88c8576?w=300&q=80", available: false },
  { id: 10, name: "Americano", category: "Kopi", price: 25000, image: "https://images.unsplash.com/photo-1743584637392-75faeaae66c1?w=300&q=80", available: true },
  { id: 11, name: "Teh Tarik", category: "Non-Kopi", price: 18000, image: "https://images.unsplash.com/photo-1618309114154-6c1198efedf9?w=300&q=80", available: true },
  { id: 12, name: "Waffle", category: "Dessert", price: 35000, image: "https://images.unsplash.com/photo-1649585735470-ea75bc2b6b42?w=300&q=80", available: true },
];

interface CartItem { id: number; name: string; price: number; qty: number; image: string; category: string; }

const tierColors: Record<string, { color: string; bg: string }> = {
  Bronze: { color: "#A07040", bg: "#F5EDE0" },
  Silver: { color: "#6A7A8A", bg: "#EEF1F4" },
  Gold: { color: "#C89820", bg: "#FDF4D0" },
  Platinum: { color: c.primaryDeep, bg: c.primarySoft },
};

const emptyCustomerForm = {
  whatsapp: "", name: "", email: "", address: "",
  tier: "Bronze" as Customer["tier"], referral: "",
};

export function POSPage() {
  const user = getSavedUser();
  const { taxRate, customers, addCustomer, addTransaction, printerConfig, shift, wifiConfig } = useAppStore();

  const [activeCategory, setActiveCategory] = useState("Semua");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [payMethod, setPayMethod] = useState<"cash" | "transfer" | "qris">("cash");
  const [cashInput, setCashInput] = useState("");
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [tableNo, setTableNo] = useState("T-01");
  const [discount, setDiscount] = useState(0);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerForm, setCustomerForm] = useState(emptyCustomerForm);
  const [clock, setClock] = useState(new Date());
  const [showTableInput, setShowTableInput] = useState(false);
  const tableInputRef = useRef<HTMLInputElement>(null);

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  // F2 shortcut → open customer modal
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "F2") { e.preventDefault(); setShowCustomerModal(true); }
      if (e.key === "F1") { e.preventDefault(); setShowPayModal(cart.length > 0); }
      if (e.key === "Escape") {
        setShowCustomerModal(false);
        setShowAddCustomer(false);
        setShowPayModal(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [cart.length]);

  const filtered = products.filter((p) => {
    const matchCat = activeCategory === "Semua" || p.category === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const addToCart = (product: (typeof products)[0]) => {
    if (!product.available) return;
    setCart((prev) => {
      const ex = prev.find((i) => i.id === product.id);
      if (ex) return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: product.id, name: product.name, price: product.price, qty: 1, image: product.image, category: product.category }];
    });
  };

  const updateQty = (id: number, delta: number) => {
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0));
  };

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const taxBreak = calcTax(subtotal, discount, taxRate);
  const { discountAmount, taxAmount, total } = taxBreak;
  const cashAmt = parseInt(cashInput.replace(/\D/g, "") || "0");
  const change = cashAmt - total;
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const handleConfirmPay = useCallback(() => {
    const orderNo = generateOrderNo();
    const txn: Transaction = {
      id: String(Date.now()),
      orderNo,
      tableNo,
      items: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price, category: i.category })),
      subtotal,
      discountPct: discount,
      discountAmt: discountAmount,
      taxAmt: taxAmount,
      total,
      payMethod,
      cashReceived: payMethod === "cash" ? cashAmt : undefined,
      change: payMethod === "cash" && change > 0 ? change : undefined,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
      cashierName: shift.cashierName,
      timestamp: new Date().toISOString(),
      shift: shift.startTime,
    };
    addTransaction(txn);

    // Update customer points (1 poin per Rp 1000)
    if (selectedCustomer) {
      // Note: updateCustomer is available from store but we'll use addTransaction for now
    }

    // Print to all enabled printers
    const activePrinters = (Object.keys(printerConfig.enabled) as (keyof typeof printerConfig.enabled)[])
      .filter(k => printerConfig.enabled[k]) as import("../../lib/printService").PrinterType[];

    const printData = {
      orderNo,
      tableNo,
      cashierName: shift.cashierName,
      outletName: shift.outletName,
      items: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price, category: i.category })),
      subtotal,
      discountAmt: discountAmount,
      taxAmount,
      total,
      payMethod,
      cashReceived: payMethod === "cash" ? cashAmt : undefined,
      change: payMethod === "cash" && change > 0 ? change : undefined,
      customerName: selectedCustomer?.name,
      taxRate,
      timestamp: new Date(),
      wifiConfig,
    };
    printAllReceipts(printData, activePrinters);

    setOrderSuccess(true);
    setTimeout(() => {
      setOrderSuccess(false);
      setShowPayModal(false);
      setCart([]);
      setSelectedCustomer(null);
      setDiscount(0);
      setCashInput("");
    }, 2500);
  }, [cart, tableNo, subtotal, discount, discountAmount, taxAmount, total, payMethod, cashAmt, change, selectedCustomer, shift, taxRate, printerConfig, addTransaction]);

  const filteredCustomers = customers.filter(
    (cu) => cu.name.toLowerCase().includes(customerSearch.toLowerCase()) || cu.whatsapp.includes(customerSearch)
  );

  const handleAddCustomer = () => {
    if (!customerForm.whatsapp || !customerForm.name) return;
    const newC = addCustomer({
      ...customerForm,
      points: 0,
      joinDate: new Date().toISOString().slice(0, 10),
      totalSpend: 0,
      visitCount: 0,
    });
    setSelectedCustomer(newC);
    setShowAddCustomer(false);
    setCustomerForm(emptyCustomerForm);
  };

  const inputStyle = {
    border: "none", background: "transparent", outline: "none",
    fontSize: "13px", color: c.textPrimary, width: "100%",
  } as const;

  const wrapStyle = (focused?: boolean) => ({
    display: "flex", alignItems: "center", gap: "8px",
    background: c.surface, border: `1px solid ${focused ? c.primary : c.border}`,
    borderRadius: "9px", padding: "9px 12px",
  } as const);

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>

      {/* ===== LEFT: PRODUCT PANEL ===== */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: c.pageBg, minWidth: 0, overflow: "hidden" }}>

        {/* Top Bar */}
        <div style={{ padding: "12px 20px", background: c.cardBg, borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Receipt size={16} color={c.primary} />
            <span style={{ fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Point of Sale</span>
          </div>

          {/* Table selector */}
          {showTableInput ? (
            <input
              ref={tableInputRef}
              value={tableNo}
              onChange={e => setTableNo(e.target.value)}
              onBlur={() => setShowTableInput(false)}
              onKeyDown={e => e.key === "Enter" && setShowTableInput(false)}
              style={{ width: "80px", padding: "5px 10px", borderRadius: "8px", border: `1.5px solid ${c.primary}`, fontSize: "12px", fontWeight: 600, outline: "none", color: c.textPrimary }}
            />
          ) : (
            <div onClick={() => { setShowTableInput(true); setTimeout(() => tableInputRef.current?.focus(), 50); }}
              style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", borderRadius: "8px", border: `1px solid ${c.border}`, background: c.surface, cursor: "pointer" }}>
              <Tag size={12} color={c.primary} />
              <span style={{ fontSize: "12px", color: c.textSecondary, fontWeight: 500 }}>{tableNo}</span>
              <ChevronDown size={12} color={c.textMuted} />
            </div>
          )}

          {/* F2 hint */}
          <div style={{ display: "flex", alignItems: "center", gap: "5px", padding: "5px 10px", borderRadius: "7px", background: c.primarySoft, border: `1px solid ${c.primaryLight}`, cursor: "pointer" }}
            onClick={() => setShowCustomerModal(true)}>
            <Keyboard size={12} color={c.primary} />
            <span style={{ fontSize: "11px", color: c.primary, fontWeight: 600 }}>F2 Pelanggan</span>
          </div>

          <div style={{ flex: 1 }} />

          {/* Search */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", background: c.surface, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "8px 12px", width: "200px" }}>
            <Search size={14} color={c.textMuted} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari produk..." style={{ border: "none", background: "transparent", outline: "none", fontSize: "13px", color: c.textPrimary, width: "100%" }} />
          </div>

          <div style={{ fontSize: "12px", color: c.textMuted, whiteSpace: "nowrap" }}>
            {clock.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
          </div>
        </div>

        {/* Category tabs */}
        <div style={{ display: "flex", gap: "8px", padding: "12px 20px", background: c.cardBg, borderBottom: `1px solid ${c.border}`, flexShrink: 0, overflowX: "auto" }}>
          {categories.map((cat) => (
            <button key={cat} onClick={() => setActiveCategory(cat)}
              style={{ padding: "7px 16px", borderRadius: "20px", border: `1.5px solid ${activeCategory === cat ? c.primary : c.border}`, background: activeCategory === cat ? c.primary : "transparent", color: activeCategory === cat ? "#fff" : c.textSecondary, fontSize: "12px", fontWeight: activeCategory === cat ? 600 : 400, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.15s", boxShadow: activeCategory === cat ? `0 4px 10px ${c.primaryGlow}` : "none" }}>
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "12px", alignContent: "start" }}>
          {filtered.map((product) => {
            const inCart = cart.find((i) => i.id === product.id);
            return (
              <div key={product.id} onClick={() => addToCart(product)}
                style={{ background: c.cardBg, borderRadius: "14px", border: inCart ? `1.5px solid ${c.primary}` : "1.5px solid transparent", overflow: "hidden", cursor: product.available ? "pointer" : "not-allowed", opacity: product.available ? 1 : 0.55, transition: "all 0.2s", boxShadow: inCart ? `0 4px 14px ${c.primaryGlow}` : "0 0 0 1px rgba(0,0,0,0.04), 0 6px 16px rgba(0,0,0,0.06)", position: "relative" }}
                onMouseEnter={e => { if (product.available) { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-3px)"; (e.currentTarget as HTMLDivElement).style.boxShadow = "0 0 0 1px rgba(0,0,0,0.04), 0 16px 32px rgba(0,0,0,0.1)"; } }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLDivElement).style.boxShadow = inCart ? `0 4px 14px ${c.primaryGlow}` : "0 0 0 1px rgba(0,0,0,0.04), 0 6px 16px rgba(0,0,0,0.06)"; }}>
                {inCart && (
                  <div style={{ position: "absolute", top: 8, right: 8, width: 20, height: 20, borderRadius: "50%", background: c.primary, color: "#fff", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2 }}>
                    {inCart.qty}
                  </div>
                )}
                <img src={product.image} alt={product.name} style={{ width: "100%", height: "95px", objectFit: "cover" }} />
                <div style={{ padding: "10px 12px" }}>
                  <p style={{ margin: "0 0 3px", fontSize: "12px", fontWeight: 600, color: c.textPrimary, lineHeight: 1.3 }}>{product.name}</p>
                  <p style={{ margin: "0 0 6px", fontSize: "10px", color: c.textMuted }}>{product.category}</p>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: c.primary }}>{fmtRp(product.price)}</span>
                    {!product.available && <span style={{ fontSize: "9px", color: c.error, fontWeight: 600, background: c.errorSoft, padding: "2px 6px", borderRadius: "4px" }}>Habis</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===== RIGHT: ORDER PANEL ===== */}
      <div style={{ width: "340px", minWidth: "340px", background: c.cardBg, borderLeft: `1px solid ${c.border}`, display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>

        {/* Order Header */}
        <div style={{ padding: "14px 16px", borderBottom: `1px solid ${c.border}`, background: c.primarySoft, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "14px", fontWeight: 700, color: c.textPrimary }}>Pesanan</span>
            <span style={{ fontSize: "11px", fontWeight: 600, color: c.primary, background: c.primaryLight, padding: "3px 10px", borderRadius: "20px" }}>
              {cartCount} item
            </span>
          </div>

          {/* Customer selector */}
          <button onClick={() => setShowCustomerModal(true)}
            style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: `1.5px solid ${selectedCustomer ? c.primary : c.border}`, background: selectedCustomer ? c.primaryLight : c.white, display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", textAlign: "left" }}>
            {selectedCustomer ? (
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: tierColors[selectedCustomer.tier]?.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: tierColors[selectedCustomer.tier]?.color, flexShrink: 0 }}>
                {selectedCustomer.name.charAt(0)}
              </div>
            ) : (
              <User size={14} color={c.textMuted} />
            )}
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "12px", color: selectedCustomer ? c.primary : c.textMuted, fontWeight: selectedCustomer ? 600 : 400 }}>
                {selectedCustomer ? selectedCustomer.name : "Pilih Pelanggan (F2)"}
              </div>
              {selectedCustomer && (
                <div style={{ fontSize: "10px", color: c.textMuted }}>{selectedCustomer.tier} · {selectedCustomer.points.toLocaleString()} poin</div>
              )}
            </div>
            {selectedCustomer ? (
              <X size={13} color={c.primary} onClick={(e) => { e.stopPropagation(); setSelectedCustomer(null); }} />
            ) : (
              <ChevronDown size={13} color={c.textMuted} />
            )}
          </button>
        </div>

        {/* Cart Items */}
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px" }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", color: c.textMuted }}>
              <Receipt size={32} color={c.border} strokeWidth={1.5} style={{ margin: "0 auto 12px", display: "block" }} />
              <p style={{ margin: 0, fontSize: "13px" }}>Belum ada pesanan</p>
              <p style={{ margin: "4px 0 0", fontSize: "11px" }}>Klik produk untuk menambahkan</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {cart.map((item) => (
                <div key={item.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px", borderRadius: "10px", background: c.surface, border: `1px solid ${c.borderLight}` }}>
                  <img src={item.image} alt={item.name} style={{ width: "38px", height: "38px", borderRadius: "8px", objectFit: "cover" }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: c.textPrimary, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.name}</p>
                    <p style={{ margin: "2px 0 0", fontSize: "11px", color: c.primary, fontWeight: 600 }}>{fmtRp(item.price * item.qty)}</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <button onClick={() => updateQty(item.id, -1)} style={{ width: 22, height: 22, borderRadius: "6px", border: `1px solid ${c.border}`, background: c.white, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
                      <Minus size={11} color={c.textSecondary} />
                    </button>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: c.textPrimary, minWidth: "16px", textAlign: "center" }}>{item.qty}</span>
                    <button onClick={() => updateQty(item.id, 1)} style={{ width: 22, height: 22, borderRadius: "6px", border: "none", background: c.primary, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
                      <Plus size={11} color="#fff" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Discount */}
        {cart.length > 0 && (
          <div style={{ padding: "8px 16px", borderTop: `1px solid ${c.borderLight}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Percent size={13} color={c.textMuted} />
              <span style={{ fontSize: "12px", color: c.textSecondary }}>Diskon:</span>
              <div style={{ display: "flex", gap: "4px" }}>
                {[0, 5, 10, 15, 20].map((d) => (
                  <button key={d} onClick={() => setDiscount(d)}
                    style={{ padding: "3px 7px", borderRadius: "6px", border: `1px solid ${discount === d ? c.primary : c.border}`, background: discount === d ? c.primary : "transparent", color: discount === d ? "#fff" : c.textSecondary, fontSize: "11px", cursor: "pointer", fontWeight: discount === d ? 600 : 400 }}>
                    {d}%
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Summary & Pay */}
        <div style={{ padding: "14px 16px", borderTop: `1px solid ${c.border}`, background: c.white, flexShrink: 0 }}>
          {cart.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginBottom: "14px" }}>
              {[
                { label: "Subtotal", value: subtotal },
                ...(discount > 0 ? [{ label: `Diskon ${discount}%`, value: -discountAmount }] : []),
                { label: `PPN ${taxRate}%`, value: taxAmount },
              ].map((row) => (
                <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", color: c.textMuted }}>{row.label}</span>
                  <span style={{ fontSize: "12px", color: row.value < 0 ? c.green : c.textSecondary, fontWeight: 500 }}>
                    {row.value < 0 ? "- " + fmtRp(Math.abs(row.value)) : fmtRp(row.value)}
                  </span>
                </div>
              ))}
              <div style={{ height: "1px", background: c.border, margin: "4px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "14px", fontWeight: 700, color: c.textPrimary }}>Total</span>
                <span style={{ fontSize: "16px", fontWeight: 800, color: c.primary }}>{fmtRp(total)}</span>
              </div>
            </div>
          )}
          <button onClick={() => {
            if (!hasPermission(user, "pos", "baru")) {
              alert("Anda tidak memiliki otoritas untuk membuat transaksi baru.");
              return;
            }
            if (cart.length > 0) setShowPayModal(true);
          }}
            style={{ width: "100%", padding: "13px", borderRadius: "11px", border: "none", background: cart.length === 0 ? c.border : `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})`, color: cart.length === 0 ? c.textMuted : "#fff", fontSize: "14px", fontWeight: 700, cursor: cart.length === 0 ? "not-allowed" : "pointer", boxShadow: cart.length === 0 ? "none" : `0 6px 18px ${c.primaryGlow}`, transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
            {!hasPermission(user, "pos", "baru") && <ShieldAlert size={16} />}
            {cart.length === 0 ? "Tambah Item Dulu" : `Bayar ${fmtRp(total)}`}
          </button>
          {(cart.length > 0 && hasPermission(user, "pos", "hapus")) && (
            <button onClick={() => setCart([])}
              style={{ width: "100%", marginTop: "6px", padding: "8px", borderRadius: "9px", border: `1px solid ${c.errorSoft}`, background: "transparent", color: c.errorDark, fontSize: "12px", cursor: "pointer" }}>
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {/* ===== CUSTOMER MODAL (F2) ===== */}
      {showCustomerModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => setShowCustomerModal(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "460px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <User size={16} color={c.primary} />
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Pilih Pelanggan</h3>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "10px", color: c.primary, background: c.primaryLight, padding: "2px 8px", borderRadius: "10px" }}>F2</span>
                <button onClick={() => setShowCustomerModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
              </div>
            </div>
            <div style={{ padding: "14px 20px" }}>
              <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "8px", background: c.surface, border: `1px solid ${c.border}`, borderRadius: "9px", padding: "8px 12px" }}>
                  <Search size={13} color={c.textMuted} />
                  <input autoFocus value={customerSearch} onChange={e => setCustomerSearch(e.target.value)}
                    placeholder="Cari nama / nomor WA..."
                    style={{ border: "none", background: "transparent", outline: "none", fontSize: "13px", color: c.textPrimary, width: "100%" }} />
                </div>
                <button onClick={() => { setShowCustomerModal(false); setShowAddCustomer(true); }}
                  style={{ padding: "8px 12px", borderRadius: "9px", border: `1px solid ${c.primary}`, background: c.primarySoft, color: c.primary, fontSize: "12px", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap" }}>
                  <UserPlus size={13} /> Tambah
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "280px", overflowY: "auto" }}>
                {filteredCustomers.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "20px", color: c.textMuted, fontSize: "13px" }}>Tidak ada pelanggan ditemukan</div>
                ) : filteredCustomers.map(cu => {
                  const tc = tierColors[cu.tier];
                  return (
                    <div key={cu.id} onClick={() => { setSelectedCustomer(cu); setShowCustomerModal(false); setCustomerSearch(""); }}
                      style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "10px", border: `1px solid ${c.border}`, background: c.surface, cursor: "pointer", transition: "all 0.15s" }}
                      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = c.primary; (e.currentTarget as HTMLDivElement).style.background = c.primarySoft; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = c.border; (e.currentTarget as HTMLDivElement).style.background = c.surface; }}>
                      <div style={{ width: 36, height: 36, borderRadius: "50%", background: tc?.bg || c.primaryLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: tc?.color || c.primary }}>
                        {cu.name.charAt(0)}
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: c.textPrimary }}>{cu.name}</p>
                        <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>{cu.whatsapp}</p>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span style={{ fontSize: "10px", fontWeight: 700, color: tc?.color, background: tc?.bg, padding: "2px 8px", borderRadius: "12px" }}>{cu.tier}</span>
                        <p style={{ margin: "2px 0 0", fontSize: "10px", color: c.textMuted }}>{cu.points.toLocaleString()} poin</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== ADD CUSTOMER MODAL ===== */}
      {showAddCustomer && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 110, backdropFilter: "blur(4px)" }}
          onClick={() => setShowAddCustomer(false)}>
          <div style={{ background: c.cardBg, borderRadius: "18px", width: "480px", boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: `linear-gradient(135deg, ${c.primarySoft}, ${c.greenLight})` }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <UserPlus size={16} color={c.primary} />
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Tambah Pelanggan Baru</h3>
              </div>
              <button onClick={() => setShowAddCustomer(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
              {[
                { key: "whatsapp", label: "Nomor WhatsApp *", icon: Phone, placeholder: "628123456789", required: true },
                { key: "name", label: "Nama Lengkap *", icon: User, placeholder: "Masukkan nama", required: true },
                { key: "email", label: "Email", icon: Mail, placeholder: "email@contoh.com", required: false },
                { key: "address", label: "Alamat", icon: MapPin, placeholder: "Alamat pelanggan", required: false },
                { key: "referral", label: "Kode Referral (opsional)", icon: Hash, placeholder: "REF-XXXX", required: false },
              ].map(field => (
                <div key={field.key}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>{field.label}</label>
                  <div style={wrapStyle()}>
                    <field.icon size={13} color={c.textMuted} />
                    <input value={(customerForm as Record<string, string>)[field.key]} onChange={e => setCustomerForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                      placeholder={field.placeholder} style={inputStyle} />
                  </div>
                </div>
              ))}
              {/* Tier selector */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "5px" }}>Tier Member</label>
                <div style={{ display: "flex", gap: "6px" }}>
                  {(["Bronze", "Silver", "Gold", "Platinum"] as Customer["tier"][]).map(tier => {
                    const tc = tierColors[tier];
                    const active = customerForm.tier === tier;
                    return (
                      <button key={tier} onClick={() => setCustomerForm(prev => ({ ...prev, tier }))}
                        style={{ flex: 1, padding: "7px 4px", borderRadius: "8px", border: `2px solid ${active ? tc.color : c.border}`, background: active ? tc.bg : "transparent", color: active ? tc.color : c.textMuted, fontSize: "11px", fontWeight: active ? 700 : 400, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "3px" }}>
                        <Star size={9} fill={active ? tc.color : "none"} color={active ? tc.color : c.textMuted} />
                        {tier}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button onClick={() => setShowAddCustomer(false)} style={{ flex: 1, padding: "11px", borderRadius: "10px", border: `1px solid ${c.border}`, background: "transparent", color: c.textSecondary, fontSize: "13px", cursor: "pointer" }}>Batal</button>
                <button onClick={handleAddCustomer}
                  style={{ flex: 2, padding: "11px", borderRadius: "10px", border: "none", background: customerForm.whatsapp && customerForm.name ? `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})` : c.border, color: customerForm.whatsapp && customerForm.name ? "#fff" : c.textMuted, fontSize: "13px", fontWeight: 600, cursor: customerForm.whatsapp && customerForm.name ? "pointer" : "not-allowed", boxShadow: customerForm.whatsapp && customerForm.name ? `0 4px 12px ${c.primaryGlow}` : "none" }}>
                  Simpan Pelanggan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== PAYMENT MODAL ===== */}
      {showPayModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
          onClick={() => !orderSuccess && setShowPayModal(false)}>
          <div style={{ background: c.cardBg, borderRadius: "20px", width: "480px", boxShadow: "0 24px 70px rgba(0,0,0,0.22)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}>
            {orderSuccess ? (
              <div style={{ padding: "50px 40px", textAlign: "center" }}>
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: c.greenSoft, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                  <CheckCircle2 size={32} color={c.greenDark} />
                </div>
                <h3 style={{ margin: "0 0 6px", fontSize: "20px", fontWeight: 800, color: c.textPrimary }}>Pembayaran Berhasil!</h3>
                <p style={{ margin: "0 0 6px", fontSize: "13px", color: c.textMuted }}>Struk dicetak ke semua printer aktif</p>
                <div style={{ display: "flex", gap: "6px", justifyContent: "center", marginBottom: "20px" }}>
                  {(["Kasir", "Checker", "Bar", "Kitchen"]).map(p => (
                    <div key={p} style={{ display: "flex", alignItems: "center", gap: "4px", padding: "3px 8px", borderRadius: "6px", background: c.primarySoft }}>
                      <Printer size={10} color={c.primary} />
                      <span style={{ fontSize: "10px", color: c.primary, fontWeight: 600 }}>{p}</span>
                    </div>
                  ))}
                </div>
                <div style={{ background: c.primarySoft, borderRadius: "12px", padding: "16px", display: "flex", justifyContent: "space-around" }}>
                  <div>
                    <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>Total Bayar</p>
                    <p style={{ margin: "2px 0 0", fontSize: "20px", fontWeight: 800, color: c.primary }}>{fmtRp(total)}</p>
                  </div>
                  {payMethod === "cash" && change > 0 && (
                    <div>
                      <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>Kembalian</p>
                      <p style={{ margin: "2px 0 0", fontSize: "20px", fontWeight: 800, color: c.greenDark }}>{fmtRp(change)}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div style={{ padding: "18px 20px", borderBottom: `1px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: c.primarySoft }}>
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: c.textPrimary }}>Proses Pembayaran</h3>
                  <button onClick={() => setShowPayModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: c.textMuted }}><X size={18} /></button>
                </div>
                <div style={{ padding: "20px" }}>
                  {/* Total */}
                  <div style={{ textAlign: "center", padding: "16px", background: c.primarySoft, borderRadius: "12px", marginBottom: "20px" }}>
                    <p style={{ margin: "0 0 2px", fontSize: "11px", color: c.textMuted }}>Total Pembayaran · PPN {taxRate}%</p>
                    <p style={{ margin: 0, fontSize: "28px", fontWeight: 800, color: c.primary }}>{fmtRp(total)}</p>
                    {selectedCustomer && <p style={{ margin: "6px 0 0", fontSize: "11px", color: c.textSecondary }}>Pelanggan: {selectedCustomer.name} · {selectedCustomer.tier}</p>}
                  </div>

                  {/* Payment method */}
                  <p style={{ margin: "0 0 8px", fontSize: "12px", fontWeight: 600, color: c.textSecondary }}>Metode Pembayaran</p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "16px" }}>
                    {[
                      { id: "cash", label: "Tunai", icon: Banknote },
                      { id: "transfer", label: "Transfer", icon: CreditCard },
                      { id: "qris", label: "QRIS", icon: QrCode },
                    ].map(method => (
                      <button key={method.id} onClick={() => setPayMethod(method.id as typeof payMethod)}
                        style={{ padding: "12px 8px", borderRadius: "10px", border: `2px solid ${payMethod === method.id ? c.primary : c.border}`, background: payMethod === method.id ? c.primarySoft : c.surface, color: payMethod === method.id ? c.primary : c.textSecondary, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", transition: "all 0.15s" }}>
                        <method.icon size={18} strokeWidth={payMethod === method.id ? 2.2 : 1.8} />
                        <span style={{ fontSize: "11px", fontWeight: payMethod === method.id ? 700 : 400 }}>{method.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Cash input */}
                  {payMethod === "cash" && (
                    <div style={{ marginBottom: "16px" }}>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: c.textSecondary, marginBottom: "6px" }}>Nominal Diterima</label>
                      <input value={cashInput ? fmtRp(parseInt(cashInput)) : ""}
                        onChange={e => setCashInput(e.target.value.replace(/\D/g, ""))}
                        placeholder="Rp 0"
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: `1.5px solid ${c.border}`, background: c.surface, fontSize: "15px", fontWeight: 700, color: c.textPrimary, outline: "none", boxSizing: "border-box" }} />
                      <div style={{ display: "flex", gap: "6px", marginTop: "8px", flexWrap: "wrap" }}>
                        {[total, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000, 100000, 200000].filter((v, i, a) => a.indexOf(v) === i).map(amt => (
                          <button key={amt} onClick={() => setCashInput(String(amt))}
                            style={{ padding: "4px 10px", borderRadius: "6px", border: `1px solid ${cashAmt === amt ? c.primary : c.border}`, background: cashAmt === amt ? c.primarySoft : c.surface, color: cashAmt === amt ? c.primary : c.textSecondary, fontSize: "11px", cursor: "pointer", fontWeight: cashAmt === amt ? 600 : 400 }}>
                            {fmtRp(amt)}
                          </button>
                        ))}
                      </div>
                      {cashAmt > 0 && (
                        <div style={{ marginTop: "8px", padding: "8px 12px", borderRadius: "8px", background: change >= 0 ? c.greenSoft : c.errorSoft, display: "flex", justifyContent: "space-between" }}>
                          <span style={{ fontSize: "12px", color: change >= 0 ? c.greenDark : c.errorDark, fontWeight: 600 }}>
                            {change >= 0 ? "Kembalian" : "Kurang"}
                          </span>
                          <span style={{ fontSize: "14px", fontWeight: 800, color: change >= 0 ? c.greenDark : c.errorDark }}>
                            {fmtRp(Math.abs(change))}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* QRIS */}
                  {payMethod === "qris" && (
                    <div style={{ marginBottom: "16px", textAlign: "center", padding: "16px", background: c.pageBg, borderRadius: "10px" }}>
                      <div style={{ width: 120, height: 120, background: "#fff", margin: "0 auto 8px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px", border: "2px solid #000", fontSize: "12px", color: c.textMuted }}>
                        QR Code
                      </div>
                      <p style={{ margin: 0, fontSize: "11px", color: c.textMuted }}>Scan untuk bayar {fmtRp(total)}</p>
                    </div>
                  )}

                  <button onClick={handleConfirmPay}
                    disabled={payMethod === "cash" && cashAmt < total}
                    style={{ width: "100%", padding: "13px", borderRadius: "11px", border: "none", background: (payMethod !== "cash" || cashAmt >= total) ? `linear-gradient(135deg, ${c.primary}, ${c.primaryDark})` : c.border, color: (payMethod !== "cash" || cashAmt >= total) ? "#fff" : c.textMuted, fontSize: "14px", fontWeight: 700, cursor: (payMethod !== "cash" || cashAmt >= total) ? "pointer" : "not-allowed", boxShadow: (payMethod !== "cash" || cashAmt >= total) ? `0 6px 18px ${c.primaryGlow}` : "none", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                    <Printer size={16} /> Konfirmasi & Cetak Struk
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
