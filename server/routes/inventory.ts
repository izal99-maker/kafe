import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";

const router = Router();

// ─── Stock Items ─────────────────────────────────────────────

// GET /api/stock
router.get("/", (_req: Request, res: Response) => {
    const rows = getDB().prepare("SELECT * FROM stock_items ORDER BY category, name").all();
    res.json(rows);
});

// GET /api/stock/critical — item di bawah minimum
router.get("/critical", (_req: Request, res: Response) => {
    const rows = getDB().prepare("SELECT * FROM stock_items WHERE stock_current <= stock_min ORDER BY (stock_current * 1.0 / CASE WHEN stock_max > 0 THEN stock_max ELSE 1 END) ASC LIMIT 5").all();
    res.json(rows);
});

// POST /api/stock — buat item stok baru
router.post("/", (req: Request, res: Response) => {
    const { name, category, unit, stock_current, stock_min, stock_max } = req.body;
    if (!name) return res.status(400).json({ error: "Nama item stok wajib diisi" });

    const result = getDB().prepare(
        "INSERT INTO stock_items (name, category, unit, stock_current, stock_min, stock_max) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(name, category || "", unit || "pcs", stock_current || 0, stock_min || 0, stock_max || 0);

    const created = getDB().prepare("SELECT * FROM stock_items WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(created);
});

// PUT /api/stock/:id
router.put("/:id", (req: Request, res: Response) => {
    const { stock_current, stock_min, stock_max, name, category, unit } = req.body;
    const db = getDB();
    const existing = db.prepare("SELECT * FROM stock_items WHERE id = ?").get(req.params.id) as any;
    if (!existing) return res.status(404).json({ error: "Stok tidak ditemukan" });

    // Jika stock_current berubah, catat mutasi
    if (stock_current !== undefined && stock_current !== existing.stock_current) {
        const qtyChange = stock_current - existing.stock_current;
        db.prepare(`
            INSERT INTO stock_mutations (stock_item_id, item_name, type, qty_change, qty_before, qty_after, reference_type, notes, created_by)
            VALUES (?, ?, 'adjustment', ?, ?, ?, 'manual', 'Penyesuaian stok manual', '')
        `).run(existing.id, existing.name, qtyChange, existing.stock_current, stock_current);
    }

    const updates: string[] = [];
    const values: any[] = [];
    if (stock_current !== undefined) { updates.push("stock_current = ?"); values.push(stock_current); }
    if (stock_min !== undefined) { updates.push("stock_min = ?"); values.push(stock_min); }
    if (stock_max !== undefined) { updates.push("stock_max = ?"); values.push(stock_max); }
    if (name !== undefined) { updates.push("name = ?"); values.push(name); }
    if (category !== undefined) { updates.push("category = ?"); values.push(category); }
    if (unit !== undefined) { updates.push("unit = ?"); values.push(unit); }
    if (updates.length > 0) {
        values.push(req.params.id);
        db.prepare(`UPDATE stock_items SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }
    const updated = db.prepare("SELECT * FROM stock_items WHERE id = ?").get(req.params.id);
    res.json(updated);
});

// DELETE /api/stock/:id
router.delete("/:id", (req: Request, res: Response) => {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM stock_items WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Item stok tidak ditemukan" });
    db.prepare("DELETE FROM stock_items WHERE id = ?").run(req.params.id);
    res.json({ success: true });
});

// ─── Goods Receipts ──────────────────────────────────────────

// GET /api/goods-receipts
router.get("/goods-receipts", (_req: Request, res: Response) => {
    const rows = getDB().prepare("SELECT * FROM goods_receipts ORDER BY request_date DESC").all();
    res.json(rows);
});

// POST /api/goods-receipts
router.post("/goods-receipts", (req: Request, res: Response) => {
    const { receipt_no, product_id, product_name, qty_requested, unit, from_warehouse, notes } = req.body;
    if (!receipt_no || !product_name || qty_requested == null) {
        return res.status(400).json({ error: "receipt_no, product_name, qty_requested wajib" });
    }
    const result = getDB().prepare(
        "INSERT INTO goods_receipts (receipt_no, product_id, product_name, qty_requested, unit, from_warehouse, notes) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(receipt_no, product_id, product_name, qty_requested, unit || "pcs", from_warehouse || "", notes || "");
    const created = getDB().prepare("SELECT * FROM goods_receipts WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(created);
});

// PUT /api/goods-receipts/:id — update + catat mutasi stok
router.put("/goods-receipts/:id", (req: Request, res: Response) => {
    const db = getDB();
    const existing = db.prepare("SELECT * FROM goods_receipts WHERE id = ?").get(req.params.id) as any;
    if (!existing) return res.status(404).json({ error: "Penerimaan tidak ditemukan" });

    const oldQtyReceived = existing.qty_received || 0;
    const fields = ["qty_received", "status", "receive_date", "notes", "qc_passed"];
    const updates: string[] = [];
    const values: any[] = [];
    for (const f of fields) {
        if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); }
    }
    if (updates.length > 0) {
        values.push(req.params.id);
        db.prepare(`UPDATE goods_receipts SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }

    // Catat mutasi stok saat status received/partial
    if ((req.body.status === "received" || req.body.status === "partial") && existing.product_id) {
        const newQtyReceived = req.body.qty_received !== undefined ? req.body.qty_received : oldQtyReceived;
        const qtyDiff = newQtyReceived - oldQtyReceived;

        if (qtyDiff > 0) {
            const stockItem = db.prepare("SELECT * FROM stock_items WHERE id = ?").get(existing.product_id) as any;
            if (stockItem) {
                const qtyBefore = stockItem.stock_current;
                const qtyAfter = qtyBefore + qtyDiff;

                db.prepare("UPDATE stock_items SET stock_current = ? WHERE id = ?").run(qtyAfter, existing.product_id);
                db.prepare(`
                    INSERT INTO stock_mutations (stock_item_id, item_name, type, qty_change, qty_before, qty_after, reference_id, reference_type, notes, created_by)
                    VALUES (?, ?, 'in_receipt', ?, ?, ?, ?, 'goods_receipt', ?, '')
                `).run(
                    existing.product_id, stockItem.name,
                    qtyDiff, qtyBefore, qtyAfter,
                    existing.id, `Penerimaan: ${existing.receipt_no}`
                );
            }
        }
    }

    const updated = db.prepare("SELECT * FROM goods_receipts WHERE id = ?").get(req.params.id);
    res.json(updated);
});

export default router;
