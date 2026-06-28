import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";

const router = Router();

// ─── GET /api/reports/daily-summary — ringkasan harian ───
router.get("/daily-summary", (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const db = getDB();

    const row = db.prepare(`
        SELECT
            COALESCE(SUM(total), 0) as omset,
            COUNT(*) as totalNota,
            COALESCE(AVG(total), 0) as avgNota,
            COALESCE(SUM(tax_amt), 0) as totalTax,
            COALESCE(SUM(discount_amt), 0) as totalDiscount
        FROM transactions WHERE date(created_at) = ?
    `).get(date) as any;

    // Data kemarin untuk perbandingan
    const yesterday = new Date(new Date(date).getTime() - 86400000).toISOString().split("T")[0];
    const yesterdayRow = db.prepare(
        "SELECT COALESCE(SUM(total), 0) as omset, COUNT(*) as totalNota FROM transactions WHERE date(created_at) = ?"
    ).get(yesterday) as any;

    const growth = yesterdayRow.omset > 0
        ? Math.round(((row.omset - yesterdayRow.omset) / yesterdayRow.omset) * 100)
        : 0;

    res.json({
        date,
        omset: row.omset,
        totalNota: row.totalNota,
        avgNota: Math.round(row.avgNota),
        totalTax: row.totalTax,
        totalDiscount: row.totalDiscount,
        growth,
        yesterdayOmset: yesterdayRow.omset,
    });
});

// ─── GET /api/reports/products — breakdown per produk ───
router.get("/products", (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const rows = getDB().prepare(`
        SELECT
            ti.product_name as name,
            ti.category,
            SUM(ti.qty) as totalQty,
            SUM(ti.qty * ti.price) as totalRevenue,
            ti.price as unitPrice
        FROM transaction_items ti
        JOIN transactions t ON ti.transaction_id = t.id
        WHERE date(t.created_at) = ?
        GROUP BY ti.product_name
        ORDER BY totalQty DESC
    `).all(date);
    res.json(rows);
});

// ─── GET /api/reports/categories — breakdown per kategori ───
router.get("/categories", (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const rows = getDB().prepare(`
        SELECT
            ti.category as name,
            SUM(ti.qty) as totalQty,
            SUM(ti.qty * ti.price) as totalRevenue,
            COUNT(DISTINCT t.id) as totalNota
        FROM transaction_items ti
        JOIN transactions t ON ti.transaction_id = t.id
        WHERE date(t.created_at) = ?
        GROUP BY ti.category
        ORDER BY totalRevenue DESC
    `).all(date);
    res.json(rows);
});

// ─── GET /api/reports/tax — breakdown pajak Majoo 1:4 ───
router.get("/tax", (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const db = getDB();

    // Ambil rate pajak dari settings
    const settingRow = db.prepare("SELECT value FROM settings WHERE key = 'tax_rate'").get() as any;
    const taxRate = settingRow ? JSON.parse(settingRow.value) : 11;

    const row = db.prepare(`
        SELECT
            COALESCE(SUM(subtotal), 0) as totalSubtotal,
            COALESCE(SUM(total), 0) as omset,
            COALESCE(SUM(tax_amt), 0) as ppnTotal,
            COUNT(*) as totalNota
        FROM transactions WHERE date(created_at) = ?
    `).get(date) as any;

    // Majoo 1:4 rule: dari PPN yang dikumpulkan, 1/5 → nota manual, 4/5 → pajak nasional
    const ppnTotal = row.ppnTotal;
    const notaManual = Math.round(ppnTotal / 5);
    const pajakNasional = ppnTotal - notaManual;

    res.json({
        date,
        taxRate,
        omset: row.omset,
        totalSubtotal: row.totalSubtotal,
        ppnTotal,
        notaManual,
        pajakNasional,
        totalNota: row.totalNota,
    });
});

// ─── GET /api/reports/payment-methods — breakdown per metode bayar ───
router.get("/payment-methods", (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const rows = getDB().prepare(`
        SELECT
            pay_method as method,
            COUNT(*) as totalNota,
            COALESCE(SUM(total), 0) as totalAmount
        FROM transactions
        WHERE date(created_at) = ?
        GROUP BY pay_method
    `).all(date);
    res.json(rows);
});

// ─── GET /api/reports/hourly — distribusi penjualan per jam ───
router.get("/hourly", (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const rows = getDB().prepare(`
        SELECT
            CAST(strftime('%H', created_at) AS INTEGER) as hour,
            COUNT(*) as totalNota,
            COALESCE(SUM(total), 0) as totalAmount
        FROM transactions
        WHERE date(created_at) = ?
        GROUP BY hour
        ORDER BY hour
    `).all(date);

    // Fill in missing hours (0-23)
    const hourMap: Record<number, any> = {};
    for (const r of rows as any[]) hourMap[r.hour] = r;
    const full = [];
    for (let h = 0; h < 24; h++) {
        full.push(hourMap[h] || { hour: h, totalNota: 0, totalAmount: 0 });
    }
    res.json(full);
});

// ─── GET /api/reports/weekly — data grafik 7 hari ───
router.get("/weekly", (req: Request, res: Response) => {
    const db = getDB();
    const days: { date: string; omset: number; nota: number }[] = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000).toISOString().split("T")[0];
        const row = db.prepare(
            "SELECT COALESCE(SUM(total), 0) as omset, COUNT(*) as nota FROM transactions WHERE date(created_at) = ?"
        ).get(d) as any;
        days.push({ date: d, omset: row.omset, nota: row.nota });
    }
    res.json(days);
});

export default router;
