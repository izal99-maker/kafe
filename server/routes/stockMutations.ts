import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";

const router = Router();

// ─── GET /api/stock-mutations — daftar mutasi stok ───
router.get("/", (req: Request, res: Response) => {
    const { date, stock_item_id, type, limit } = req.query;
    let query = "SELECT * FROM stock_mutations WHERE 1=1";
    const params: any[] = [];

    if (date) { query += " AND date(created_at) = ?"; params.push(date); }
    if (stock_item_id) { query += " AND stock_item_id = ?"; params.push(stock_item_id); }
    if (type) { query += " AND type = ?"; params.push(type); }

    query += " ORDER BY created_at DESC";

    const maxLimit = Math.min(parseInt(limit as string) || 200, 500);
    query += ` LIMIT ${maxLimit}`;

    const rows = getDB().prepare(query).all(...params);
    res.json(rows);
});

// ─── POST /api/stock-mutations — penyesuaian manual ───
router.post("/", (req: Request, res: Response) => {
    const { stock_item_id, type, qty_change, notes, created_by } = req.body;

    if (!stock_item_id || qty_change === undefined) {
        return res.status(400).json({ error: "stock_item_id dan qty_change wajib diisi" });
    }

    const validTypes = ["in_receipt", "sale", "adjustment", "retur", "transfer"];
    if (type && !validTypes.includes(type)) {
        return res.status(400).json({ error: `Tipe harus salah satu: ${validTypes.join(", ")}` });
    }

    const db = getDB();
    const stockItem = db.prepare("SELECT * FROM stock_items WHERE id = ?").get(stock_item_id) as any;
    if (!stockItem) return res.status(404).json({ error: "Item stok tidak ditemukan" });

    const qtyBefore = stockItem.stock_current;
    const qtyAfter = qtyBefore + qty_change;

    // Update stok
    db.prepare("UPDATE stock_items SET stock_current = ? WHERE id = ?").run(qtyAfter, stock_item_id);

    // Catat mutasi
    const result = db.prepare(`
        INSERT INTO stock_mutations (stock_item_id, item_name, type, qty_change, qty_before, qty_after, reference_type, notes, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        stock_item_id, stockItem.name, type || "adjustment",
        qty_change, qtyBefore, qtyAfter,
        "manual", notes || "", created_by || ""
    );

    const created = db.prepare("SELECT * FROM stock_mutations WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(created);
});

export default router;
