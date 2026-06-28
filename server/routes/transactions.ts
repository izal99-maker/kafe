import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";
import { AuthRequest } from "../middleware/auth.js";

const router = Router();

// GET /api/transactions — daftar dengan filter tanggal + items
router.get("/", (req: Request, res: Response) => {
    const { date, method } = req.query;
    let query = "SELECT * FROM transactions WHERE 1=1";
    const params: any[] = [];
    if (date) { query += " AND date(created_at) = ?"; params.push(date); }
    if (method && method !== "all") { query += " AND pay_method = ?"; params.push(method); }
    query += " ORDER BY created_at DESC";
    const db = getDB();
    const rows = db.prepare(query).all(...params) as any[];
    
    // Attach items ke setiap transaksi (untuk dashboard ranking)
    const stmtItems = db.prepare("SELECT product_name, qty, price, category FROM transaction_items WHERE transaction_id = ?");
    const result = rows.map(tx => ({
        ...tx,
        items: stmtItems.all(tx.id).map((item: any) => ({
            name: item.product_name,
            qty: item.qty,
            price: item.price,
            category: item.category || ""
        }))
    }));
    res.json(result);
});

// GET /api/transactions/summary/daily
router.get("/summary/daily", (_req: Request, res: Response) => {
    const db = getDB();
    const today = new Date().toISOString().split("T")[0];
    const row = db.prepare(`
    SELECT 
      COALESCE(SUM(total), 0) as omset,
      COUNT(*) as totalNota,
      COALESCE(AVG(total), 0) as avgNota,
      COALESCE(SUM(json_array_length('{}')), 0) as itemCount
    FROM transactions WHERE date(created_at) = ?
  `).get(today) as any;
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    const yesterdayRow = db.prepare("SELECT COALESCE(SUM(total), 0) as omset, COUNT(*) as totalNota FROM transactions WHERE date(created_at) = ?").get(yesterday) as any;
    res.json({
        omset: row.omset,
        totalNota: row.totalNota,
        avgNota: Math.round(row.avgNota),
        growth: yesterdayRow.omset > 0 ? Math.round(((row.omset - yesterdayRow.omset) / yesterdayRow.omset) * 100) : 0,
        yesterdayOmset: yesterdayRow.omset,
    });
});

// GET /api/transactions/summary/weekly — data grafik 7 hari
router.get("/summary/weekly", (_req: Request, res: Response) => {
    const db = getDB();
    const days: { date: string; omset: number; nota: number }[] = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000).toISOString().split("T")[0];
        const row = db.prepare("SELECT COALESCE(SUM(total), 0) as omset, COUNT(*) as nota FROM transactions WHERE date(created_at) = ?").get(d) as any;
        days.push({ date: d, omset: row.omset, nota: row.nota });
    }
    res.json(days);
});

// GET /api/transactions/top/products
router.get("/top/products", (_req: Request, res: Response) => {
    const today = new Date().toISOString().split("T")[0];
    const rows = getDB().prepare(`
    SELECT ti.product_name as name, SUM(ti.qty) as totalQty, SUM(ti.qty * ti.price) as totalRevenue
    FROM transaction_items ti JOIN transactions t ON ti.transaction_id = t.id
    WHERE date(t.created_at) = ?
    GROUP BY ti.product_name ORDER BY totalQty DESC LIMIT 5
  `).all(today);
    res.json(rows);
});

// GET /api/transactions/top/categories
router.get("/top/categories", (_req: Request, res: Response) => {
    const today = new Date().toISOString().split("T")[0];
    const rows = getDB().prepare(`
    SELECT ti.category as name, SUM(ti.qty) as totalQty, SUM(ti.qty * ti.price) as totalRevenue
    FROM transaction_items ti JOIN transactions t ON ti.transaction_id = t.id
    WHERE date(t.created_at) = ?
    GROUP BY ti.category ORDER BY totalRevenue DESC LIMIT 5
  `).all(today);
    res.json(rows);
});

// GET /api/transactions/top/members
router.get("/top/members", (_req: Request, res: Response) => {
    const today = new Date().toISOString().split("T")[0];
    const rows = getDB().prepare(`
    SELECT customer_name as name, COUNT(*) as visits, SUM(total) as totalSpend
    FROM transactions
    WHERE date(created_at) = ? AND customer_name IS NOT NULL AND customer_name != ''
    GROUP BY customer_name ORDER BY totalSpend DESC LIMIT 5
  `).all(today);
    res.json(rows);
});

// GET /api/transactions/:id
router.get("/:id", (req: Request, res: Response) => {
    const db = getDB();
    const tx = db.prepare("SELECT * FROM transactions WHERE id = ?").get(req.params.id);
    if (!tx) return res.status(404).json({ error: "Transaksi tidak ditemukan" });
    const items = db.prepare("SELECT * FROM transaction_items WHERE transaction_id = ?").all(req.params.id);
    res.json({ ...(tx as object), items });
});

// ─── POST /api/transactions — buat transaksi + potong stok otomatis ───
router.post("/", (req: AuthRequest, res: Response) => {
    const { order_no, table_no, subtotal, discount_pct, discount_amt, tax_amt, total, pay_method, cash_received, change_amt, customer_id, customer_name, cashier_name, shift, items } = req.body;
    if (!order_no || total == null) return res.status(400).json({ error: "order_no dan total wajib" });

    const db = getDB();

    // Gunakan db.transaction() agar semua insert bersifat atomik
    const insertTransaction = db.transaction(() => {
        // ─── Insert transaksi ───
        const txResult = db.prepare(`
            INSERT INTO transactions (order_no, table_no, subtotal, discount_pct, discount_amt, tax_amt, total, pay_method, cash_received, change_amt, customer_id, customer_name, cashier_name, shift)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(order_no, table_no || "", subtotal, discount_pct || 0, discount_amt || 0, tax_amt || 0, total, pay_method || "cash", cash_received, change_amt, customer_id, customer_name, cashier_name || "", shift || "");

        const txId = txResult.lastInsertRowid;

        // ─── Insert items ───
        if (Array.isArray(items) && items.length > 0) {
            const stmtItem = db.prepare("INSERT INTO transaction_items (transaction_id, product_name, qty, price, category) VALUES (?, ?, ?, ?, ?)");
            const stmtFindStock = db.prepare("SELECT * FROM stock_items WHERE name = ? LIMIT 1");
            const stmtUpdateStock = db.prepare("UPDATE stock_items SET stock_current = stock_current - ? WHERE id = ?");
            const stmtMutation = db.prepare(`
                INSERT INTO stock_mutations (stock_item_id, item_name, type, qty_change, qty_before, qty_after, reference_id, reference_type, notes, created_by)
                VALUES (?, ?, 'sale', ?, ?, ?, ?, 'transaction', ?, ?)
            `);

            for (const item of items) {
                const productName = item.name || item.product_name;
                stmtItem.run(txId, productName, item.qty, item.price, item.category || "");

                // ─── Potong stok otomatis (match by product name) ───
                const stockItem = stmtFindStock.get(productName) as any;
                if (stockItem) {
                    const qtyBefore = stockItem.stock_current;
                    const qtyAfter = qtyBefore - item.qty;
                    stmtUpdateStock.run(item.qty, stockItem.id);
                    stmtMutation.run(
                        stockItem.id, stockItem.name,
                        -item.qty, qtyBefore, qtyAfter,
                        txId, `Penjualan: ${order_no}`,
                        cashier_name || ""
                    );
                }
            }
        }

        // ─── Update customer visit + spend ───
        if (customer_id) {
            db.prepare("UPDATE customers SET visit_count = visit_count + 1, total_spend = total_spend + ? WHERE id = ?").run(total, customer_id);
        }

        return txId;
    });

    try {
        const txId = insertTransaction();
        const created = db.prepare("SELECT * FROM transactions WHERE id = ?").get(txId);
        res.status(201).json(created);
    } catch (err: any) {
        res.status(500).json({ error: "Gagal membuat transaksi", details: err.message });
    }
});

// ─── POST /api/transactions/batch — untuk sinkronisasi offline ───
router.post("/batch", (req: AuthRequest, res: Response) => {
    const { transactions } = req.body;
    if (!Array.isArray(transactions) || transactions.length === 0) {
        return res.status(400).json({ error: "Data transaksi kosong" });
    }

    const db = getDB();
    const results = [];
    const errors: any[] = [];

    // Gunakan transaction SQLite agar aman
    const insertMany = db.transaction((txns: any[]) => {
        const stmtTx = db.prepare(`
            INSERT INTO transactions (order_no, table_no, subtotal, discount_pct, discount_amt, tax_amt, total, pay_method, cash_received, change_amt, customer_id, customer_name, cashier_name, shift, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const stmtItem = db.prepare("INSERT INTO transaction_items (transaction_id, product_name, qty, price, category) VALUES (?, ?, ?, ?, ?)");
        const stmtFindStock = db.prepare("SELECT * FROM stock_items WHERE name = ? LIMIT 1");
        const stmtUpdateStock = db.prepare("UPDATE stock_items SET stock_current = stock_current - ? WHERE id = ?");
        const stmtMutation = db.prepare(`
            INSERT INTO stock_mutations (stock_item_id, item_name, type, qty_change, qty_before, qty_after, reference_id, reference_type, notes, created_by, created_at)
            VALUES (?, ?, 'sale', ?, ?, ?, ?, 'transaction', ?, ?, ?)
        `);
        const stmtUpdateCustomer = db.prepare("UPDATE customers SET visit_count = visit_count + 1, total_spend = total_spend + ? WHERE id = ?");

        for (const t of txns) {
            try {
                // Insert Tx
                const txResult = stmtTx.run(
                    t.order_no, t.table_no || "", t.subtotal, t.discount_pct || 0, t.discount_amt || 0, t.tax_amt || 0, t.total, t.pay_method || "cash", t.cash_received, t.change_amt, t.customer_id, t.customer_name, t.cashier_name || "", t.shift || "", t.timestamp || new Date().toISOString()
                );
                const txId = txResult.lastInsertRowid;

                // Insert Items
                if (Array.isArray(t.items)) {
                    for (const item of t.items) {
                        const productName = item.name || item.product_name;
                        stmtItem.run(txId, productName, item.qty, item.price, item.category || "");

                        // Potong stok
                        const stockItem = stmtFindStock.get(productName) as any;
                        if (stockItem) {
                            const qtyBefore = stockItem.stock_current;
                            const qtyAfter = qtyBefore - item.qty;
                            stmtUpdateStock.run(item.qty, stockItem.id);
                            stmtMutation.run(
                                stockItem.id, stockItem.name,
                                -item.qty, qtyBefore, qtyAfter,
                                txId, `Penjualan (Sync): ${t.order_no}`,
                                t.cashier_name || "",
                                t.timestamp || new Date().toISOString()
                            );
                        }
                    }
                }

                if (t.customer_id) {
                    stmtUpdateCustomer.run(t.total, t.customer_id);
                }

                results.push({ order_no: t.order_no, status: "success", id: txId });
            } catch (err: any) {
                errors.push({ order_no: t.order_no, error: err.message });
            }
        }
    });

    try {
        insertMany(transactions);
        res.status(200).json({ success: true, processed: results.length, errors });
    } catch (err: any) {
        res.status(500).json({ error: "Batch insert gagal", details: err.message });
    }
});

export default router;
