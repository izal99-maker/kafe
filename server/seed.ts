import bcrypt from "bcryptjs";
import { getDB } from "./db/database.js";

export function seedDatabase() {
    const db = getDB();

    // ─── Seed admin user ───
    const userCount = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
    if (userCount.cnt === 0) {
        const hash = bcrypt.hashSync("admin123", 10);
        db.prepare(`INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)`).run("admin", hash, "owner", "Admin Utama");
        db.prepare(`INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)`).run("kasir1", bcrypt.hashSync("kasir123", 10), "kasir", "Kasir 1");
        db.prepare(`INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)`).run("manager1", bcrypt.hashSync("manager123", 10), "manager", "Manager 1");
        console.log("👤 Users seeded (admin/admin123, kasir1/kasir123, manager1/manager123)");
    }

    // ─── Seed products ───
    const prodCount = db.prepare("SELECT COUNT(*) as cnt FROM products").get() as { cnt: number };
    if (prodCount.cnt === 0) {
        const products = [
            ["Caffe Latte", 28000, "Kopi"], ["Americano", 22000, "Kopi"], ["Cappuccino", 30000, "Kopi"],
            ["Mocha", 32000, "Kopi"], ["Espresso", 18000, "Kopi"], ["Flat White", 30000, "Kopi"],
            ["Matcha Latte", 30000, "Non-Kopi"], ["Cokelat Panas", 25000, "Non-Kopi"], ["Thai Tea", 22000, "Non-Kopi"],
            ["Red Velvet", 28000, "Non-Kopi"], ["Taro Latte", 26000, "Non-Kopi"],
            ["Croissant", 25000, "Makanan"], ["Sandwich Club", 35000, "Makanan"], ["French Fries", 22000, "Makanan"],
            ["Nasi Goreng", 30000, "Makanan"], ["Pasta Aglio Olio", 38000, "Makanan"],
            ["Cheesecake", 32000, "Dessert"], ["Brownies", 25000, "Dessert"], ["Tiramisu", 35000, "Dessert"],
            ["Jus Jeruk", 18000, "Minuman"], ["Lemon Tea", 15000, "Minuman"], ["Air Mineral", 5000, "Minuman"],
        ];
        const stmt = db.prepare("INSERT INTO products (name, price, category) VALUES (?, ?, ?)");
        for (const p of products) stmt.run(...p);
        console.log(`☕ ${products.length} products seeded`);
    }

    // ─── Seed customers ───
    const custCount = db.prepare("SELECT COUNT(*) as cnt FROM customers").get() as { cnt: number };
    if (custCount.cnt === 0) {
        const customers = [
            ["Budi Santoso", "628123456789", "budi@email.com", "Jl. Merdeka No. 1", "Gold", 1200, "", "2025-01-15", 1800000, 24],
            ["Siti Rahayu", "628578901234", "siti@email.com", "Jl. Sudirman No. 5", "Silver", 850, "", "2025-03-10", 900000, 15],
            ["Andi Wijaya", "628215678901", "andi@email.com", "Jl. Gatot Subroto No. 22", "Platinum", 2400, "REF001", "2024-11-01", 4200000, 38],
            ["Dewi Putri", "628382345678", "dewi@email.com", "Jl. Diponegoro No. 8", "Bronze", 400, "", "2025-08-20", 320000, 8],
        ];
        const stmt = db.prepare("INSERT INTO customers (name, whatsapp, email, address, tier, points, referral, join_date, total_spend, visit_count) VALUES (?,?,?,?,?,?,?,?,?,?)");
        for (const c of customers) stmt.run(...c);
        console.log(`👥 ${customers.length} customers seeded`);
    }

    // ─── Seed stock ───
    const stockCount = db.prepare("SELECT COUNT(*) as cnt FROM stock_items").get() as { cnt: number };
    if (stockCount.cnt === 0) {
        const stock = [
            ["Biji Kopi Arabika", "Bahan Baku", "kg", 12, 5, 50],
            ["Susu Full Cream", "Bahan Baku", "liter", 8, 10, 40],
            ["Gula Pasir", "Bahan Baku", "kg", 15, 5, 30],
            ["Matcha Powder", "Bahan Baku", "kg", 2, 2, 10],
            ["Cup 12oz", "Kemasan", "pcs", 450, 100, 1000],
            ["Cup 16oz", "Kemasan", "pcs", 380, 100, 1000],
            ["Sedotan Paper", "Kemasan", "pcs", 600, 200, 2000],
            ["Tepung Terigu", "Bahan Baku", "kg", 7, 5, 25],
            ["Cokelat Bubuk", "Bahan Baku", "kg", 3, 3, 15],
            ["Syrup Vanilla", "Bahan Baku", "botol", 4, 2, 12],
        ];
        const stmt = db.prepare("INSERT INTO stock_items (name, category, unit, stock_current, stock_min, stock_max) VALUES (?,?,?,?,?,?)");
        for (const s of stock) stmt.run(...s);
        console.log(`📦 ${stock.length} stock items seeded`);
    }

    // ─── Seed settings ───
    const settCount = db.prepare("SELECT COUNT(*) as cnt FROM settings").get() as { cnt: number };
    if (settCount.cnt === 0) {
        const settings = [
            ["taxRate", JSON.stringify(11)],
            ["taxMode", JSON.stringify("majoo_1_4")],
            ["printerConfig", JSON.stringify({ kasir: "Printer Kasir", checker: "Printer Checker", bar: "Printer Bar", kitchen: "Printer Kitchen", enabled: { kasir: true, checker: true, bar: true, kitchen: true } })],
            ["waConfig", JSON.stringify({ mode: "web", apiEndpoint: "", apiKey: "", senderNumber: "", businessName: "KafePro" })],
            ["shift", JSON.stringify({ cashierName: "Admin Utama", startTime: new Date().toISOString(), startCash: 500000, outletName: "Coffee Factory", outletAddress: "Kota Mojokerto", outletPhone: "0321-000000" })],
            ["wifiConfig", JSON.stringify({ ssid: "Coffee Factory", password: "Healingdulu" })],
        ];
        const stmt = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
        for (const s of settings) stmt.run(...s);
        console.log("⚙️ Settings seeded");
    }

    // ─── Seed goods receipts ───
    const grCount = db.prepare("SELECT COUNT(*) as cnt FROM goods_receipts").get() as { cnt: number };
    if (grCount.cnt === 0) {
        const receipts = [
            ["PB-2026-001", 2, "Susu Full Cream", 20, 15, "liter", "Gudang Pusat", "partial", "2026-03-01", "2026-03-03", "Sebagian rusak saat pengiriman", 1],
            ["PB-2026-002", 1, "Biji Kopi Arabika", 25, 0, "kg", "Gudang Pusat", "pending", "2026-03-04", null, "", 0],
            ["PB-2026-003", 5, "Cup 12oz", 500, 500, "pcs", "Gudang Selatan", "received", "2026-03-01", "2026-03-02", "", 1],
        ];
        const stmt = db.prepare("INSERT INTO goods_receipts (receipt_no, product_id, product_name, qty_requested, qty_received, unit, from_warehouse, status, request_date, receive_date, notes, qc_passed) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
        for (const r of receipts) stmt.run(...r);
        console.log("📋 Goods receipts seeded");
    }

    // ─── Seed promotions ───
    const promoCount = db.prepare("SELECT COUNT(*) as cnt FROM promotions").get() as { cnt: number };
    if (promoCount.cnt === 0) {
        const promos = [
            ["Diskon Weekend 10%", "discount_pct", 10, 50000, "2026-01-01", "2026-12-31", 1, 0, null, "[]", "[]"],
            ["Voucher Member Baru Rp 15.000", "discount_amt", 15000, 30000, "2026-01-01", "2026-06-30", 1, 0, 100, "[]", "[]"],
            ["Beli 3 Kopi Gratis 1", "buy_x_get_y", 1, 0, "2026-03-01", "2026-03-31", 1, 0, null, "[]", JSON.stringify(["Kopi"])],
        ];
        const stmt = db.prepare("INSERT INTO promotions (name, type, value, min_purchase, start_date, end_date, is_active, usage_count, max_usage, applicable_products, applicable_categories) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
        for (const p of promos) stmt.run(...p);
        console.log(`🎉 ${promos.length} promotions seeded`);
    }

    // ─── Seed stock mutations (contoh dari goods receipts) ───
    const mutCount = db.prepare("SELECT COUNT(*) as cnt FROM stock_mutations").get() as { cnt: number };
    if (mutCount.cnt === 0) {
        const mutations = [
            [2, "Susu Full Cream", "in_receipt", 15, 0, 15, 1, "goods_receipt", "Penerimaan: PB-2026-001", "Admin Utama", "2026-03-03"],
            [5, "Cup 12oz", "in_receipt", 500, 0, 500, 3, "goods_receipt", "Penerimaan: PB-2026-003", "Admin Utama", "2026-03-02"],
        ];
        const stmt = db.prepare("INSERT INTO stock_mutations (stock_item_id, item_name, type, qty_change, qty_before, qty_after, reference_id, reference_type, notes, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
        for (const m of mutations) stmt.run(...m);
        console.log("📊 Stock mutations seeded");
    }

    // ─── Seed sample shift ───
    const shiftCount = db.prepare("SELECT COUNT(*) as cnt FROM shifts").get() as { cnt: number };
    if (shiftCount.cnt === 0) {
        db.prepare(`
            INSERT INTO shifts (cashier_id, cashier_name, outlet_name, start_time, end_time, start_cash, end_cash_counted, total_transactions, total_omset, total_tax, total_cash_sales, total_transfer_sales, total_qris_sales, cash_difference, denomination_detail, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            2, "Kasir 1", "Outlet Pusat",
            "2026-03-09 08:00:00", "2026-03-09 16:00:00",
            500000, 2850000,
            15, 2500000, 275000,
            1800000, 400000, 300000,
            50000,
            JSON.stringify({ "100000": 20, "50000": 10, "20000": 10, "10000": 5, "5000": 2, "2000": 5, "1000": 10 }),
            "closed"
        );
        console.log("⏱️ Sample shift seeded");
    }

    // ─── Seed dummy transactions (7 hari terakhir) ───
    const txCount = db.prepare("SELECT COUNT(*) as cnt FROM transactions").get() as { cnt: number };
    if (txCount.cnt === 0) {
        const stmtTx = db.prepare(`
            INSERT INTO transactions (order_no, table_no, subtotal, discount_pct, discount_amt, tax_amt, total, pay_method, cash_received, change_amt, customer_id, customer_name, cashier_name, shift, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const stmtItem = db.prepare("INSERT INTO transaction_items (transaction_id, product_name, qty, price, category) VALUES (?, ?, ?, ?, ?)");

        // Helper: tanggal relatif dari hari ini
        const dayAgo = (d: number, h: number, m: number) => {
            const dt = new Date(); dt.setDate(dt.getDate() - d); dt.setHours(h, m, 0, 0);
            return dt.toISOString().replace("T", " ").slice(0, 19);
        };

        const dummyTxns = [
            // ── Hari ini (0 hari lalu) ──
            { no: "ORD-T001", tbl: "T-01", sub: 60000, disc: 0, discAmt: 0, tax: 6600, total: 66600, pay: "cash",    rcv: 70000, chg: 3400, custId: 1, custName: "Budi Santoso",  kasir: "Kasir 1", d: 0, h: 9,  m: 15, items: [["Caffe Latte", 1, 28000, "Kopi"], ["Matcha Latte", 1, 30000, "Non-Kopi"], ["Air Mineral", 1, 5000, "Minuman"]] },
            { no: "ORD-T002", tbl: "T-03", sub: 52000, disc: 0, discAmt: 0, tax: 5720, total: 57720, pay: "qris",    rcv: null,  chg: null, custId: null, custName: null,            kasir: "Kasir 1", d: 0, h: 10, m: 30, items: [["Americano", 2, 22000, "Kopi"], ["French Fries", 1, 22000, "Makanan"]] },
            { no: "ORD-T003", tbl: "T-02", sub: 93000, disc: 10, discAmt: 9300, tax: 9207, total: 92907, pay: "cash", rcv: 100000, chg: 7093, custId: 3, custName: "Andi Wijaya",    kasir: "Admin Utama", d: 0, h: 12, m: 0, items: [["Cappuccino", 1, 30000, "Kopi"], ["Sandwich Club", 1, 35000, "Makanan"], ["Lemon Tea", 1, 15000, "Minuman"], ["Croissant", 1, 25000, "Makanan"]] },
            { no: "ORD-T004", tbl: "T-05", sub: 67000, disc: 0, discAmt: 0, tax: 7370, total: 74370, pay: "transfer", rcv: null,  chg: null, custId: 2, custName: "Siti Rahayu",     kasir: "Kasir 1", d: 0, h: 14, m: 20, items: [["Tiramisu", 1, 35000, "Dessert"], ["Mocha", 1, 32000, "Kopi"]] },

            // ── 1 hari lalu ──
            { no: "ORD-Y001", tbl: "T-01", sub: 50000, disc: 0, discAmt: 0, tax: 5500, total: 55500, pay: "cash",    rcv: 60000, chg: 4500, custId: null, custName: null,            kasir: "Kasir 1", d: 1, h: 8,  m: 45, items: [["Flat White", 1, 30000, "Kopi"], ["Brownies", 1, 25000, "Dessert"]] },
            { no: "ORD-Y002", tbl: "T-02", sub: 86000, disc: 0, discAmt: 0, tax: 9460, total: 95460, pay: "qris",    rcv: null,  chg: null, custId: 1, custName: "Budi Santoso",    kasir: "Admin Utama", d: 1, h: 11, m: 10, items: [["Caffe Latte", 2, 28000, "Kopi"], ["Pasta Aglio Olio", 1, 38000, "Makanan"]] },
            { no: "ORD-Y003", tbl: "T-04", sub: 43000, disc: 0, discAmt: 0, tax: 4730, total: 47730, pay: "cash",    rcv: 50000, chg: 2270, custId: null, custName: null,            kasir: "Kasir 1", d: 1, h: 13, m: 30, items: [["Thai Tea", 1, 22000, "Non-Kopi"], ["Jus Jeruk", 1, 18000, "Minuman"]] },
            { no: "ORD-Y004", tbl: "T-03", sub: 55000, disc: 0, discAmt: 0, tax: 6050, total: 61050, pay: "transfer", rcv: null,  chg: null, custId: 3, custName: "Andi Wijaya",     kasir: "Admin Utama", d: 1, h: 15, m: 45, items: [["Cappuccino", 1, 30000, "Kopi"], ["Cheesecake", 1, 32000, "Dessert"]] },

            // ── 2 hari lalu ──
            { no: "ORD-2D01", tbl: "T-01", sub: 75000, disc: 0, discAmt: 0, tax: 8250, total: 83250, pay: "cash",    rcv: 90000, chg: 6750, custId: null, custName: null,            kasir: "Kasir 1", d: 2, h: 9,  m: 0, items: [["Espresso", 2, 18000, "Kopi"], ["Nasi Goreng", 1, 30000, "Makanan"], ["Jus Jeruk", 1, 18000, "Minuman"]] },
            { no: "ORD-2D02", tbl: "T-02", sub: 60000, disc: 0, discAmt: 0, tax: 6600, total: 66600, pay: "qris",    rcv: null,  chg: null, custId: 2, custName: "Siti Rahayu",     kasir: "Admin Utama", d: 2, h: 12, m: 15, items: [["Red Velvet", 1, 28000, "Non-Kopi"], ["Cheesecake", 1, 32000, "Dessert"]] },
            { no: "ORD-2D03", tbl: "T-05", sub: 48000, disc: 0, discAmt: 0, tax: 5280, total: 53280, pay: "cash",    rcv: 55000, chg: 1720, custId: 4, custName: "Dewi Putri",      kasir: "Kasir 1", d: 2, h: 16, m: 0, items: [["Cokelat Panas", 1, 25000, "Non-Kopi"], ["Croissant", 1, 25000, "Makanan"]] },

            // ── 3 hari lalu ──
            { no: "ORD-3D01", tbl: "T-01", sub: 96000, disc: 0, discAmt: 0, tax: 10560, total: 106560, pay: "cash",  rcv: 110000, chg: 3440, custId: 1, custName: "Budi Santoso",  kasir: "Kasir 1", d: 3, h: 10, m: 0, items: [["Caffe Latte", 1, 28000, "Kopi"], ["Sandwich Club", 1, 35000, "Makanan"], ["Brownies", 1, 25000, "Dessert"]] },
            { no: "ORD-3D02", tbl: "T-03", sub: 40000, disc: 0, discAmt: 0, tax: 4400, total: 44400, pay: "qris",    rcv: null,  chg: null, custId: null, custName: null,            kasir: "Admin Utama", d: 3, h: 14, m: 30, items: [["Americano", 1, 22000, "Kopi"], ["Lemon Tea", 1, 15000, "Minuman"]] },
            { no: "ORD-3D03", tbl: "T-02", sub: 63000, disc: 0, discAmt: 0, tax: 6930, total: 69930, pay: "transfer", rcv: null,  chg: null, custId: 3, custName: "Andi Wijaya",     kasir: "Kasir 1", d: 3, h: 17, m: 10, items: [["Matcha Latte", 1, 30000, "Non-Kopi"], ["Tiramisu", 1, 35000, "Dessert"]] },

            // ── 4 hari lalu ──
            { no: "ORD-4D01", tbl: "T-04", sub: 83000, disc: 0, discAmt: 0, tax: 9130, total: 92130, pay: "cash",    rcv: 100000, chg: 7870, custId: null, custName: null,          kasir: "Kasir 1", d: 4, h: 9,  m: 30, items: [["Mocha", 1, 32000, "Kopi"], ["Pasta Aglio Olio", 1, 38000, "Makanan"], ["Air Mineral", 1, 5000, "Minuman"]] },
            { no: "ORD-4D02", tbl: "T-01", sub: 50000, disc: 0, discAmt: 0, tax: 5500, total: 55500, pay: "qris",    rcv: null,  chg: null, custId: 2, custName: "Siti Rahayu",     kasir: "Admin Utama", d: 4, h: 11, m: 45, items: [["Taro Latte", 1, 26000, "Non-Kopi"], ["Croissant", 1, 25000, "Makanan"]] },
            { no: "ORD-4D03", tbl: "T-02", sub: 35000, disc: 0, discAmt: 0, tax: 3850, total: 38850, pay: "cash",    rcv: 40000, chg: 1150, custId: null, custName: null,            kasir: "Kasir 1", d: 4, h: 15, m: 0, items: [["Tiramisu", 1, 35000, "Dessert"]] },

            // ── 5 hari lalu ──
            { no: "ORD-5D01", tbl: "T-03", sub: 68000, disc: 0, discAmt: 0, tax: 7480, total: 75480, pay: "cash",    rcv: 80000, chg: 4520, custId: 1, custName: "Budi Santoso",  kasir: "Admin Utama", d: 5, h: 10, m: 15, items: [["Flat White", 1, 30000, "Kopi"], ["Nasi Goreng", 1, 30000, "Makanan"]] },
            { no: "ORD-5D02", tbl: "T-01", sub: 47000, disc: 0, discAmt: 0, tax: 5170, total: 52170, pay: "transfer", rcv: null,  chg: null, custId: null, custName: null,            kasir: "Kasir 1", d: 5, h: 13, m: 0, items: [["Americano", 1, 22000, "Kopi"], ["Brownies", 1, 25000, "Dessert"]] },
            { no: "ORD-5D03", tbl: "T-05", sub: 55000, disc: 0, discAmt: 0, tax: 6050, total: 61050, pay: "qris",    rcv: null,  chg: null, custId: 3, custName: "Andi Wijaya",     kasir: "Admin Utama", d: 5, h: 16, m: 30, items: [["Cappuccino", 1, 30000, "Kopi"], ["French Fries", 1, 22000, "Makanan"]] },

            // ── 6 hari lalu ──
            { no: "ORD-6D01", tbl: "T-02", sub: 73000, disc: 0, discAmt: 0, tax: 8030, total: 81030, pay: "cash",    rcv: 85000, chg: 3970, custId: 4, custName: "Dewi Putri",    kasir: "Kasir 1", d: 6, h: 9,  m: 45, items: [["Caffe Latte", 1, 28000, "Kopi"], ["Sandwich Club", 1, 35000, "Makanan"], ["Air Mineral", 2, 5000, "Minuman"]] },
            { no: "ORD-6D02", tbl: "T-01", sub: 52000, disc: 0, discAmt: 0, tax: 5720, total: 57720, pay: "qris",    rcv: null,  chg: null, custId: null, custName: null,            kasir: "Admin Utama", d: 6, h: 12, m: 30, items: [["Thai Tea", 1, 22000, "Non-Kopi"], ["Cheesecake", 1, 32000, "Dessert"]] },
            { no: "ORD-6D03", tbl: "T-04", sub: 90000, disc: 0, discAmt: 0, tax: 9900, total: 99900, pay: "transfer", rcv: null,  chg: null, custId: 1, custName: "Budi Santoso",    kasir: "Kasir 1", d: 6, h: 15, m: 15, items: [["Espresso", 1, 18000, "Kopi"], ["Pasta Aglio Olio", 1, 38000, "Makanan"], ["Tiramisu", 1, 35000, "Dessert"]] },
            { no: "ORD-6D04", tbl: "T-03", sub: 28000, disc: 0, discAmt: 0, tax: 3080, total: 31080, pay: "cash",    rcv: 35000, chg: 3920, custId: null, custName: null,            kasir: "Admin Utama", d: 6, h: 17, m: 0, items: [["Red Velvet", 1, 28000, "Non-Kopi"]] },
        ];

        let txInserted = 0;
        for (const t of dummyTxns) {
            const createdAt = dayAgo(t.d, t.h, t.m);
            const result = stmtTx.run(t.no, t.tbl, t.sub, t.disc, t.discAmt, t.tax, t.total, t.pay, t.rcv, t.chg, t.custId, t.custName, t.kasir, "", createdAt);
            const txId = result.lastInsertRowid;
            for (const item of t.items) {
                stmtItem.run(txId, item[0], item[1], item[2], item[3]);
            }
            txInserted++;
        }
        console.log(`💰 ${txInserted} dummy transactions seeded (7 hari terakhir)`);
    }

    console.log("🌱 Seed complete!\n");
}
