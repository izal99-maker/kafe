// ===================================================
// App Store — KafePro
// Global state via React Context + localStorage persistence
// ===================================================

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { getTaxRate, saveTaxRate } from "../lib/taxUtils";
import type { PrinterType } from "../lib/printService";

// ─── Types ───────────────────────────────────────────────────────

export interface Customer {
    id: number;
    name: string;
    whatsapp: string;
    email: string;
    address: string;
    tier: "Bronze" | "Silver" | "Gold" | "Platinum";
    points: number;
    referral: string;
    joinDate: string;
    totalSpend: number;
    visitCount: number;
}

export interface Transaction {
    id: string;
    orderNo: string;
    tableNo: string;
    items: { name: string; qty: number; price: number; category: string }[];
    subtotal: number;
    discountPct: number;
    discountAmt: number;
    taxAmt: number;
    total: number;
    payMethod: "cash" | "transfer" | "qris";
    cashReceived?: number;
    change?: number;
    customerId?: number;
    customerName?: string;
    cashierName: string;
    timestamp: string; // ISO string
    shift: string;
}

export interface StockItem {
    id: number;
    name: string;
    category: string;
    unit: string;
    stockCurrent: number;
    stockMin: number;
    stockMax: number;
}

export interface GoodsReceipt {
    id: number;
    receiptNo: string;
    productId: number;
    productName: string;
    qtyRequested: number;
    qtyReceived: number;
    unit: string;
    fromWarehouse: string;
    status: "pending" | "partial" | "received" | "rejected";
    requestDate: string;
    receiveDate?: string;
    notes: string;
    qcPassed: boolean;
}

export interface PrinterConfig {
    kasir: string;
    checker: string;
    bar: string;
    kitchen: string;
    enabled: Record<PrinterType, boolean>;
}

export interface WAConfig {
    mode: "web" | "api";
    apiEndpoint: string;
    apiKey: string;
    senderNumber: string;
    businessName: string;
}

export interface WiFiConfig {
    ssid: string;
    password: string;
}

export interface ShiftInfo {
    cashierName: string;
    startTime: string;
    startCash: number;
    outletName: string;
    outletWhatsapp: string;
    outletEmail: string;
    outletAddress: string;
}

// ─── Defaults ────────────────────────────────────────────────────

const defaultCustomers: Customer[] = [
    { id: 1, name: "Budi Santoso", whatsapp: "628123456789", email: "budi@email.com", address: "Jl. Merdeka No. 1", tier: "Gold", points: 1200, referral: "", joinDate: "2025-01-15", totalSpend: 1800000, visitCount: 24 },
    { id: 2, name: "Siti Rahayu", whatsapp: "628578901234", email: "siti@email.com", address: "Jl. Sudirman No. 5", tier: "Silver", points: 850, referral: "", joinDate: "2025-03-10", totalSpend: 900000, visitCount: 15 },
    { id: 3, name: "Andi Wijaya", whatsapp: "628215678901", email: "andi@email.com", address: "Jl. Gatot Subroto No. 22", tier: "Platinum", points: 2400, referral: "REF001", joinDate: "2024-11-01", totalSpend: 4200000, visitCount: 38 },
    { id: 4, name: "Dewi Putri", whatsapp: "628382345678", email: "dewi@email.com", address: "Jl. Diponegoro No. 8", tier: "Bronze", points: 400, referral: "", joinDate: "2025-08-20", totalSpend: 320000, visitCount: 8 },
];

const defaultStock: StockItem[] = [
    { id: 1, name: "Biji Kopi Arabika", category: "Bahan Baku", unit: "kg", stockCurrent: 12, stockMin: 5, stockMax: 50 },
    { id: 2, name: "Susu Full Cream", category: "Bahan Baku", unit: "liter", stockCurrent: 8, stockMin: 10, stockMax: 40 },
    { id: 3, name: "Gula Pasir", category: "Bahan Baku", unit: "kg", stockCurrent: 15, stockMin: 5, stockMax: 30 },
    { id: 4, name: "Matcha Powder", category: "Bahan Baku", unit: "kg", stockCurrent: 2, stockMin: 2, stockMax: 10 },
    { id: 5, name: "Cup 12oz", category: "Kemasan", unit: "pcs", stockCurrent: 450, stockMin: 100, stockMax: 1000 },
    { id: 6, name: "Cup 16oz", category: "Kemasan", unit: "pcs", stockCurrent: 380, stockMin: 100, stockMax: 1000 },
    { id: 7, name: "Sedotan Paper", category: "Kemasan", unit: "pcs", stockCurrent: 600, stockMin: 200, stockMax: 2000 },
    { id: 8, name: "Tepung Terigu", category: "Bahan Baku", unit: "kg", stockCurrent: 7, stockMin: 5, stockMax: 25 },
    { id: 9, name: "Cokelat Bubuk", category: "Bahan Baku", unit: "kg", stockCurrent: 3, stockMin: 3, stockMax: 15 },
    { id: 10, name: "Syrup Vanilla", category: "Bahan Baku", unit: "botol", stockCurrent: 4, stockMin: 2, stockMax: 12 },
];

const defaultReceipts: GoodsReceipt[] = [
    { id: 1, receiptNo: "PB-2026-001", productId: 2, productName: "Susu Full Cream", qtyRequested: 20, qtyReceived: 15, unit: "liter", fromWarehouse: "Gudang Pusat", status: "partial", requestDate: "2026-03-01", receiveDate: "2026-03-03", notes: "Sebagian rusak saat pengiriman", qcPassed: true },
    { id: 2, receiptNo: "PB-2026-002", productId: 1, productName: "Biji Kopi Arabika", qtyRequested: 25, qtyReceived: 0, unit: "kg", fromWarehouse: "Gudang Pusat", status: "pending", requestDate: "2026-03-04", notes: "", qcPassed: false },
    { id: 3, receiptNo: "PB-2026-003", productId: 5, productName: "Cup 12oz", qtyRequested: 500, qtyReceived: 500, unit: "pcs", fromWarehouse: "Gudang Selatan", status: "received", requestDate: "2026-03-01", receiveDate: "2026-03-02", notes: "", qcPassed: true },
];

// ─── Context ─────────────────────────────────────────────────────

interface AppState {
    taxRate: number;
    setTaxRate: (rate: number) => void;
    printerConfig: PrinterConfig;
    setPrinterConfig: (cfg: PrinterConfig) => void;
    waConfig: WAConfig;
    setWAConfig: (cfg: WAConfig) => void;
    customers: Customer[];
    addCustomer: (c: Omit<Customer, "id">) => Customer;
    updateCustomer: (id: number, updates: Partial<Customer>) => void;
    transactions: Transaction[];
    addTransaction: (t: Transaction) => void;
    stock: StockItem[];
    addStockItem: (item: Omit<StockItem, "id">) => void;
    updateStock: (id: number, qty: number) => void;
    updateStockItem: (id: number, updates: Partial<StockItem>) => void;
    deleteStockItem: (id: number) => void;
    goodsReceipts: GoodsReceipt[];
    addGoodsReceipt: (r: Omit<GoodsReceipt, "id">) => void;
    updateGoodsReceipt: (id: number, updates: Partial<GoodsReceipt>) => void;
    shift: ShiftInfo;
    setShift: (s: ShiftInfo) => void;
    wifiConfig: WiFiConfig;
    setWiFiConfig: (cfg: WiFiConfig) => void;
    loadData: () => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

function loadFromLS<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        if (raw) return JSON.parse(raw) as T;
    } catch { }
    return fallback;
}

function saveToLS<T>(key: string, val: T) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch { }
}

const defaultPrinterConfig: PrinterConfig = {
    kasir: "Printer Kasir",
    checker: "Printer Checker",
    bar: "Printer Bar",
    kitchen: "Printer Kitchen",
    enabled: { kasir: true, checker: true, bar: true, kitchen: true },
};

const defaultWAConfig: WAConfig = {
    mode: "web",
    apiEndpoint: "",
    apiKey: "",
    senderNumber: "",
    businessName: "KafePro",
};

const defaultShift: ShiftInfo = {
    cashierName: "Admin Utama",
    startTime: new Date().toISOString(),
    startCash: 500000,
    outletName: "Outlet Pusat",
    outletWhatsapp: "",
    outletEmail: "",
    outletAddress: "Jl. Sudirman No. 12",
};

const defaultWiFiConfig: WiFiConfig = {
    ssid: "Coffee Factory",
    password: "Healingdulu",
};

// ─── Provider ────────────────────────────────────────────────────

export function AppProvider({ children }: { children: ReactNode }) {
    const [taxRate, setTaxRateState] = useState<number>(11);
    const [printerConfig, setPrinterConfigState] = useState<PrinterConfig>(defaultPrinterConfig);
    const [waConfig, setWAConfigState] = useState<WAConfig>(defaultWAConfig);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [stock, setStock] = useState<StockItem[]>([]);
    const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceipt[]>([]);
    const [shift, setShiftState] = useState<ShiftInfo>(defaultShift);
    const [wifiConfig, setWiFiConfigState] = useState<WiFiConfig>(defaultWiFiConfig);
    const [isLoading, setIsLoading] = useState(true);
    const [isOnline, setIsOnline] = useState(true);
    const [pendingSync, setPendingSync] = useState(0);

    // Fungsi untuk mensinkronisasi data lokal ke server
    const syncOfflineData = async () => {
        const { api } = await import("../lib/api");

        // Ambil antrean dari localStorage
        const offlineTxns: Transaction[] = loadFromLS("kafepro_offline_txns", []);
        const offlineCustomers: Customer[] = loadFromLS("kafepro_offline_customers", []);

        if (offlineTxns.length === 0 && offlineCustomers.length === 0) {
            setPendingSync(0);
            return;
        }

        try {
            // Sync pelanggan dulu agar transaksi bisa punya referensi ID yang benar
            if (offlineCustomers.length > 0) {
                // Di dunia nyata, backend butuh endpoint bulk-insert untuk ini
                for (const c of offlineCustomers) {
                    await api.post("/api/customers", c).catch(() => { });
                }
                saveToLS("kafepro_offline_customers", []); // Bersihkan antrean
            }

            // Sync transaksi menggunakan endpoint batch
            if (offlineTxns.length > 0) {
                const batchPayload = {
                    transactions: offlineTxns.map(t => ({
                        order_no: t.orderNo,
                        table_no: t.tableNo,
                        subtotal: t.subtotal,
                        discount_pct: t.discountPct,
                        discount_amt: t.discountAmt,
                        tax_amt: t.taxAmt,
                        total: t.total,
                        pay_method: t.payMethod,
                        cash_received: t.cashReceived,
                        change_amt: t.change,
                        customer_id: t.customerId,
                        customer_name: t.customerName,
                        cashier_name: t.cashierName,
                        shift: t.shift,
                        timestamp: t.timestamp,
                        items: t.items.map(item => ({
                            product_name: item.name,
                            qty: item.qty,
                            price: item.price,
                            category: item.category
                        }))
                    }))
                };

                await api.post("/api/transactions/batch", batchPayload)
                    .then(() => {
                        saveToLS("kafepro_offline_txns", []); // Bersihkan antrean jika sukses
                    })
                    .catch((err) => console.error("Gagal batch sync transaksi:", err));
            }

            setPendingSync(0);
        } catch (error) {
            console.error("Gagal melakukan sinkronisasi background", error);
        }
    };

    // Monitor status online/offline setiap 10 detik
    useEffect(() => {
        const checkConnection = async () => {
            const { api } = await import("../lib/api");
            const online = await api.ping();

            setIsOnline(online);

            if (online) {
                // Jika kembali online, jalankan sync
                syncOfflineData();
            } else {
                // Jika offline, update jumlah antrean dari localstorage
                const txns = loadFromLS("kafepro_offline_txns", []);
                const custs = loadFromLS("kafepro_offline_customers", []);
                setPendingSync(txns.length + custs.length);
            }
        };

        // Cek awal
        checkConnection();

        // Interval pengecekan (5 detik)
        const interval = setInterval(checkConnection, 5000);
        return () => clearInterval(interval);
    }, []);

    // Fungsi utama untuk mengambil data dari server (bisa dipanggil ulang saat login)
    const loadData = async () => {
        setIsLoading(true);
        try {
            const { api, isAuthenticated } = await import("../lib/api");

            if (!isAuthenticated()) {
                setIsLoading(false);
                return;
            }

            // Fetch data in parallel
            const [
                customersDataRaw,
                stockData,
                receiptsData,
                settingsData,
                transactionsDataRaw
            ] = await Promise.all([
                api.get("/api/customers").catch(() => []),
                api.get("/api/stock").catch(() => []),
                api.get("/api/goods-receipts").catch(() => []),
                api.get("/api/settings").catch(() => ({})),
                api.get("/api/transactions").catch(() => [])
            ]);

            // Map backend properties
            const customersData = customersDataRaw.map((c: any) => ({
                ...c,
                joinDate: c.join_date || c.joinDate,
                totalSpend: c.total_spend || c.totalSpend || 0,
                visitCount: c.visit_count || c.visitCount || 0
            }));

            // Map transactions from snake_case to camelCase
            const transactionsData = Array.isArray(transactionsDataRaw) ? transactionsDataRaw.map((t: any) => ({
                id: String(t.id),
                orderNo: t.order_no || t.orderNo || "",
                tableNo: t.table_no || t.tableNo || "",
                items: Array.isArray(t.items) ? t.items.map((i: any) => ({
                    name: i.name || i.product_name || "",
                    qty: i.qty || 0,
                    price: i.price || 0,
                    category: i.category || ""
                })) : [],
                subtotal: t.subtotal || 0,
                discountPct: t.discount_pct || t.discountPct || 0,
                discountAmt: t.discount_amt || t.discountAmt || 0,
                taxAmt: t.tax_amt || t.taxAmt || 0,
                total: t.total || 0,
                payMethod: t.pay_method || t.payMethod || "cash",
                cashReceived: t.cash_received || t.cashReceived,
                change: t.change_amt || t.change,
                customerId: t.customer_id || t.customerId,
                customerName: t.customer_name || t.customerName || "",
                cashierName: t.cashier_name || t.cashierName || "",
                timestamp: t.created_at || t.timestamp || new Date().toISOString(),
                shift: t.shift || "",
            })) : [];

            const mappedStockData = stockData.map((s: any) => ({
                ...s,
                stockCurrent: s.stock_current !== undefined ? s.stock_current : s.stockCurrent,
                stockMin: s.stock_min !== undefined ? s.stock_min : s.stockMin,
                stockMax: s.stock_max !== undefined ? s.stock_max : s.stockMax,
            }));

            setCustomers(customersData);
            setStock(mappedStockData);
            setGoodsReceipts(receiptsData);
            setTransactions(transactionsData);

            if (settingsData.taxRate) {
                setTaxRateState(Number(settingsData.taxRate));
                saveTaxRate(Number(settingsData.taxRate));
            }
            if (settingsData.printerConfig) {
                setPrinterConfigState(settingsData.printerConfig);
                saveToLS("kafepro_printers", settingsData.printerConfig);
            }
            if (settingsData.waConfig) {
                setWAConfigState(settingsData.waConfig);
                saveToLS("kafepro_wa", settingsData.waConfig);
            }
            if (settingsData.shift) {
                setShiftState(settingsData.shift);
                saveToLS("kafepro_shift", settingsData.shift);
            } else {
                setShiftState(loadFromLS("kafepro_shift", defaultShift));
            }
            if (settingsData.wifiConfig) {
                setWiFiConfigState(settingsData.wifiConfig);
                saveToLS("kafepro_wifi", settingsData.wifiConfig);
            } else {
                setWiFiConfigState(loadFromLS("kafepro_wifi", defaultWiFiConfig));
            }

        } catch (error) {
            console.error("Failed to fetch initial data:", error);
            // Fallback to local storage if API fails
            setCustomers(loadFromLS("kafepro_customers", defaultCustomers));
            setStock(loadFromLS("kafepro_stock", defaultStock));
            setTransactions(loadFromLS("kafepro_txns", []));
            setTaxRateState(getTaxRate());
            setPrinterConfigState(loadFromLS("kafepro_printers", defaultPrinterConfig));
            setWAConfigState(loadFromLS("kafepro_wa", defaultWAConfig));
            setShiftState(loadFromLS("kafepro_shift", defaultShift));
            setWiFiConfigState(loadFromLS("kafepro_wifi", defaultWiFiConfig));
        } finally {
            setIsLoading(false);
        }
    };

    // Initial data fetch pada saat komponen di mount pertama kali
    useEffect(() => {
        loadData();
    }, []);

    const setTaxRate = (rate: number) => {
        setTaxRateState(rate);
        saveTaxRate(rate);
        import("../lib/api").then(({ api }) => api.put("/api/settings/taxRate", { value: rate }).catch(console.error));
    };

    const setPrinterConfig = (cfg: PrinterConfig) => {
        setPrinterConfigState(cfg);
        saveToLS("kafepro_printers", cfg);
        import("../lib/api").then(({ api }) => api.put("/api/settings/printerConfig", { value: cfg }).catch(console.error));
    };

    const setWAConfig = (cfg: WAConfig) => {
        setWAConfigState(cfg);
        saveToLS("kafepro_wa", cfg);
        import("../lib/api").then(({ api }) => api.put("/api/settings/waConfig", { value: cfg }).catch(console.error));
    };

    const setShift = (s: ShiftInfo) => {
        setShiftState(s);
        saveToLS("kafepro_shift", s);
        import("../lib/api").then(({ api }) => api.put("/api/settings/shift", { value: s }).catch(console.error));
    };

    const setWiFiConfig = (cfg: WiFiConfig) => {
        setWiFiConfigState(cfg);
        saveToLS("kafepro_wifi", cfg);
        import("../lib/api").then(({ api }) => api.put("/api/settings/wifiConfig", { value: cfg }).catch(console.error));
    };

    // Save to LocalStorage for offline fallback
    useEffect(() => { if (!isLoading) saveToLS("kafepro_customers", customers); }, [customers, isLoading]);
    useEffect(() => { if (!isLoading) saveToLS("kafepro_txns", transactions); }, [transactions, isLoading]);
    useEffect(() => { if (!isLoading) saveToLS("kafepro_stock", stock); }, [stock, isLoading]);
    useEffect(() => { if (!isLoading) saveToLS("kafepro_receipts", goodsReceipts); }, [goodsReceipts, isLoading]);

    const addCustomer = (c: Omit<Customer, "id">): Customer => {
        const tempId = Date.now();
        const newC: Customer = { ...c, id: tempId } as Customer;

        // Optimistic UI update
        setCustomers(prev => [...prev, newC]);

        if (isOnline) {
            // API call
            import("../lib/api").then(({ api }) => {
                api.post("/api/customers", c).then(savedCustomer => {
                    setCustomers(prev => prev.map(cust => cust.id === tempId ? savedCustomer : cust));
                }).catch(err => {
                    console.error("Failed to add customer to API", err);
                });
            });
        } else {
            // Offline: Masukkan ke antrean
            const offlineCustomers = loadFromLS<Customer[]>("kafepro_offline_customers", []);
            saveToLS("kafepro_offline_customers", [...offlineCustomers, newC]);
            setPendingSync(prev => prev + 1);
        }

        return newC;
    };

    const updateCustomer = (id: number, updates: Partial<Customer>) => {
        // Optimistic UI update
        setCustomers(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));

        if (isOnline) {
            // API call
            import("../lib/api").then(({ api }) => {
                api.put(`/api/customers/${id}`, updates).catch(err => {
                    console.error("Failed to update customer", err);
                });
            });
        }
    };

    const addTransaction = (t: Transaction) => {
        setTransactions(prev => [t, ...prev]);

        if (isOnline) {
            import("../lib/api").then(({ api }) => {
                // Adapt frontend transaction model to backend expected format
                const payload = {
                    order_no: t.orderNo,
                    table_no: t.tableNo,
                    subtotal: t.subtotal,
                    discount_pct: t.discountPct,
                    discount_amt: t.discountAmt,
                    tax_amt: t.taxAmt,
                    total: t.total,
                    pay_method: t.payMethod,
                    cash_received: t.cashReceived,
                    change: t.change,
                    customer_id: t.customerId,
                    cashier_name: t.cashierName,
                    items: t.items.map(item => ({
                        product_id: null, // If we don't have it, backend might need adjustment
                        product_name: item.name,
                        qty: item.qty,
                        price: item.price,
                        category: item.category
                    }))
                };

                api.post("/api/transactions", payload).catch(err => {
                    console.error("Failed to save transaction", err);
                });
            });
        } else {
            // Offline: Masukkan ke antrean
            const offlineTxns = loadFromLS<Transaction[]>("kafepro_offline_txns", []);
            saveToLS("kafepro_offline_txns", [...offlineTxns, t]);
            setPendingSync(prev => prev + 1);
        }
    };

    const updateStock = (id: number, qty: number) => {
        setStock(prev => prev.map(s => s.id === id ? { ...s, stockCurrent: qty } : s));

        import("../lib/api").then(({ api }) => {
            api.put(`/api/stock/${id}`, { stock_current: qty }).catch(err => {
                console.error("Failed to update stock", err);
            });
        });
    };

    const addStockItem = (item: Omit<StockItem, "id">) => {
        const tempId = Date.now();
        setStock(prev => [...prev, { ...item, id: tempId }]);

        import("../lib/api").then(({ api }) => {
            api.post("/api/stock", {
                name: item.name,
                category: item.category,
                unit: item.unit,
                stock_current: item.stockCurrent,
                stock_min: item.stockMin,
                stock_max: item.stockMax
            }).then(saved => {
                setStock(prev => prev.map(s => s.id === tempId ? { ...s, id: saved.id } : s));
            }).catch(console.error);
        });
    };

    const addGoodsReceipt = (r: Omit<GoodsReceipt, "id">) => {
        const tempId = Date.now();
        setGoodsReceipts(prev => [...prev, { ...r, id: tempId }]);

        import("../lib/api").then(({ api }) => {
            const payload = {
                receipt_no: r.receiptNo,
                product_id: r.productId,
                product_name: r.productName,
                qty_requested: r.qtyRequested,
                from_warehouse: r.fromWarehouse,
                notes: r.notes
            };
            api.post("/api/goods-receipts", payload).then(saved => {
                setGoodsReceipts(prev => prev.map(receipt => receipt.id === tempId ? { ...receipt, id: saved.id } : receipt));
            }).catch(console.error);
        });
    };

    const updateGoodsReceipt = (id: number, updates: Partial<GoodsReceipt>) => {
        setGoodsReceipts(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));

        import("../lib/api").then(({ api }) => {
            const payload: any = {};
            if (updates.status) payload.status = updates.status;
            if (updates.qtyReceived !== undefined) payload.qty_received = updates.qtyReceived;
            if (updates.notes) payload.notes = updates.notes;

            api.put(`/api/goods-receipts/${id}`, payload).catch(console.error);
        });
    };

    const updateStockItem = (id: number, updates: Partial<StockItem>) => {
        setStock(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));

        import("../lib/api").then(({ api }) => {
            const payload: any = {};
            if (updates.name !== undefined) payload.name = updates.name;
            if (updates.category !== undefined) payload.category = updates.category;
            if (updates.unit !== undefined) payload.unit = updates.unit;
            if (updates.stockCurrent !== undefined) payload.stock_current = updates.stockCurrent;
            if (updates.stockMin !== undefined) payload.stock_min = updates.stockMin;
            if (updates.stockMax !== undefined) payload.stock_max = updates.stockMax;

            api.put(`/api/stock/${id}`, payload).catch(console.error);
        });
    };

    const deleteStockItem = (id: number) => {
        setStock(prev => prev.filter(s => s.id !== id));

        import("../lib/api").then(({ api }) => {
            api.delete(`/api/stock/${id}`).catch(console.error);
        });
    };

    return (
        <AppContext.Provider value={{
            taxRate, setTaxRate,
            printerConfig, setPrinterConfig,
            waConfig, setWAConfig,
            customers, addCustomer, updateCustomer,
            transactions, addTransaction,
            stock, addStockItem, updateStock, updateStockItem, deleteStockItem,
            goodsReceipts, addGoodsReceipt, updateGoodsReceipt,
            shift, setShift, wifiConfig, setWiFiConfig, loadData,
        }}>
            {/* Indikator Status Koneksi */}
            {isOnline && pendingSync > 0 && (
                <div style={{ position: 'fixed', bottom: 12, left: 240, background: '#fef3c7', color: '#d97706', border: '1px solid #fbbf24', padding: '4px 8px', borderRadius: '6px', fontSize: '8px', fontWeight: '700', zIndex: 9999, boxShadow: '0 2px 8px rgba(217, 119, 6, 0.15)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '12px' }}>🔄</span> SINKRONISASI... <span style={{ background: '#d97706', color: 'white', padding: '2px 4px', borderRadius: '4px', fontSize: '12px', marginLeft: '4px' }}>{pendingSync} data</span>
                </div>
            )}

            {isLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f5f5f5', color: '#666' }}>
                    Loading data from server...
                </div>
            ) : children}
        </AppContext.Provider>
    );
}

export function useAppStore() {
    const ctx = useContext(AppContext);
    if (!ctx) throw new Error("useAppStore must be used within AppProvider");
    return ctx;
}
