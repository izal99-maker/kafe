import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";
import { AuthRequest, requireRole } from "../middleware/auth.js";

const router = Router();

// ─── GET /api/promotions — daftar promo ───
router.get("/", (req: Request, res: Response) => {
    const { active } = req.query;
    let query = "SELECT * FROM promotions";
    const params: any[] = [];

    if (active === "true") {
        query += " WHERE is_active = 1 AND (end_date IS NULL OR end_date >= date('now','localtime'))";
    }

    query += " ORDER BY created_at DESC";
    const rows = getDB().prepare(query).all(...params);

    // Parse JSON fields
    const parsed = (rows as any[]).map(r => ({
        ...r,
        applicable_products: JSON.parse(r.applicable_products || "[]"),
        applicable_categories: JSON.parse(r.applicable_categories || "[]"),
    }));

    res.json(parsed);
});

// ─── GET /api/promotions/:id ───
router.get("/:id", (req: Request, res: Response) => {
    const row = getDB().prepare("SELECT * FROM promotions WHERE id = ?").get(req.params.id) as any;
    if (!row) return res.status(404).json({ error: "Promo tidak ditemukan" });

    row.applicable_products = JSON.parse(row.applicable_products || "[]");
    row.applicable_categories = JSON.parse(row.applicable_categories || "[]");
    res.json(row);
});

// ─── POST /api/promotions — buat promo (owner/manager) ───
router.post("/", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const { name, type, value, min_purchase, start_date, end_date, max_usage, applicable_products, applicable_categories } = req.body;
    if (!name || !type) {
        return res.status(400).json({ error: "Nama dan tipe promo wajib diisi" });
    }

    const validTypes = ["discount_pct", "discount_amt", "voucher", "buy_x_get_y"];
    if (!validTypes.includes(type)) {
        return res.status(400).json({ error: `Tipe harus salah satu: ${validTypes.join(", ")}` });
    }

    const result = getDB().prepare(`
        INSERT INTO promotions (name, type, value, min_purchase, start_date, end_date, max_usage, applicable_products, applicable_categories)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        name, type, value || 0, min_purchase || 0,
        start_date || null, end_date || null, max_usage || null,
        JSON.stringify(applicable_products || []),
        JSON.stringify(applicable_categories || [])
    );

    const created = getDB().prepare("SELECT * FROM promotions WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(created);
});

// ─── PUT /api/promotions/:id — update promo (owner/manager) ───
router.put("/:id", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM promotions WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Promo tidak ditemukan" });

    const fields = ["name", "type", "value", "min_purchase", "start_date", "end_date", "is_active", "max_usage", "usage_count"];
    const updates: string[] = [];
    const values: any[] = [];

    for (const f of fields) {
        if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); }
    }

    // Handle JSON array fields
    if (req.body.applicable_products !== undefined) {
        updates.push("applicable_products = ?");
        values.push(JSON.stringify(req.body.applicable_products));
    }
    if (req.body.applicable_categories !== undefined) {
        updates.push("applicable_categories = ?");
        values.push(JSON.stringify(req.body.applicable_categories));
    }

    if (updates.length > 0) {
        values.push(req.params.id);
        db.prepare(`UPDATE promotions SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }

    const updated = db.prepare("SELECT * FROM promotions WHERE id = ?").get(req.params.id);
    res.json(updated);
});

// ─── DELETE /api/promotions/:id — soft delete (owner/manager) ───
router.delete("/:id", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    getDB().prepare("UPDATE promotions SET is_active = 0 WHERE id = ?").run(req.params.id);
    res.json({ success: true });
});

export default router;
