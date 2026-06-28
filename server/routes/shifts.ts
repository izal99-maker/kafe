import { Router, Response } from "express";
import { getDB } from "../db/database.js";
import { AuthRequest } from "../middleware/auth.js";

const router = Router();

// ─── POST /api/shifts/open — buka shift baru ───
router.post("/open", (req: AuthRequest, res: Response) => {
    const { start_cash, outlet_name } = req.body;
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });

    const db = getDB();

    // Cek apakah kasir sudah punya shift terbuka
    const openShift = db.prepare(
        "SELECT id FROM shifts WHERE cashier_id = ? AND status = 'open'"
    ).get(req.user.id);
    if (openShift) {
        return res.status(409).json({ error: "Masih ada shift terbuka. Tutup shift dulu sebelum buka yang baru." });
    }

    const result = db.prepare(`
        INSERT INTO shifts (cashier_id, cashier_name, outlet_name, start_cash)
        VALUES (?, ?, ?, ?)
    `).run(req.user.id, req.user.name, outlet_name || "", start_cash || 0);

    const created = db.prepare("SELECT * FROM shifts WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(created);
});

// ─── GET /api/shifts/current — shift aktif kasir yang login ───
router.get("/current", (req: AuthRequest, res: Response) => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });

    const shift = getDB().prepare(
        "SELECT * FROM shifts WHERE cashier_id = ? AND status = 'open' ORDER BY start_time DESC LIMIT 1"
    ).get(req.user.id);

    if (!shift) return res.json(null);
    res.json(shift);
});

// ─── GET /api/shifts — daftar shift (filter tanggal) ───
router.get("/", (req: AuthRequest, res: Response) => {
    const { date, cashier_id } = req.query;
    let query = "SELECT * FROM shifts WHERE 1=1";
    const params: any[] = [];

    if (date) { query += " AND date(start_time) = ?"; params.push(date); }
    if (cashier_id) { query += " AND cashier_id = ?"; params.push(cashier_id); }

    query += " ORDER BY start_time DESC";
    const rows = getDB().prepare(query).all(...params);
    res.json(rows);
});

// ─── GET /api/shifts/:id — detail shift ───
router.get("/:id", (req: AuthRequest, res: Response) => {
    const shift = getDB().prepare("SELECT * FROM shifts WHERE id = ?").get(req.params.id);
    if (!shift) return res.status(404).json({ error: "Shift tidak ditemukan" });
    res.json(shift);
});

// ─── PUT /api/shifts/:id/close — tutup shift + rekonsiliasi ───
router.put("/:id/close", (req: AuthRequest, res: Response) => {
    const db = getDB();
    const shift = db.prepare("SELECT * FROM shifts WHERE id = ?").get(req.params.id) as any;
    if (!shift) return res.status(404).json({ error: "Shift tidak ditemukan" });
    if (shift.status === "closed") return res.status(400).json({ error: "Shift sudah ditutup" });

    const { end_cash_counted, denomination_detail } = req.body;

    // Hitung ringkasan transaksi selama shift
    const summary = db.prepare(`
        SELECT
            COUNT(*) as total_transactions,
            COALESCE(SUM(total), 0) as total_omset,
            COALESCE(SUM(tax_amt), 0) as total_tax,
            COALESCE(SUM(CASE WHEN pay_method = 'cash' THEN total ELSE 0 END), 0) as total_cash_sales,
            COALESCE(SUM(CASE WHEN pay_method = 'transfer' THEN total ELSE 0 END), 0) as total_transfer_sales,
            COALESCE(SUM(CASE WHEN pay_method = 'qris' THEN total ELSE 0 END), 0) as total_qris_sales
        FROM transactions
        WHERE created_at >= ? AND created_at <= datetime('now','localtime')
          AND cashier_name = ?
    `).get(shift.start_time, shift.cashier_name) as any;

    const expectedCash = (shift.start_cash || 0) + (summary.total_cash_sales || 0);
    const cashCounted = end_cash_counted || 0;
    const cashDifference = cashCounted - expectedCash;

    db.prepare(`
        UPDATE shifts SET
            status = 'closed',
            end_time = datetime('now','localtime'),
            end_cash_counted = ?,
            total_transactions = ?,
            total_omset = ?,
            total_tax = ?,
            total_cash_sales = ?,
            total_transfer_sales = ?,
            total_qris_sales = ?,
            cash_difference = ?,
            denomination_detail = ?
        WHERE id = ?
    `).run(
        cashCounted,
        summary.total_transactions,
        summary.total_omset,
        summary.total_tax,
        summary.total_cash_sales,
        summary.total_transfer_sales,
        summary.total_qris_sales,
        cashDifference,
        JSON.stringify(denomination_detail || {}),
        req.params.id
    );

    const updated = db.prepare("SELECT * FROM shifts WHERE id = ?").get(req.params.id);
    res.json(updated);
});

export default router;
