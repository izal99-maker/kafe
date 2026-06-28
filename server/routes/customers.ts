import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";

const router = Router();

// GET /api/customers
router.get("/", (_req: Request, res: Response) => {
    const rows = getDB().prepare("SELECT * FROM customers ORDER BY name").all();
    res.json(rows);
});

// GET /api/customers/:id
router.get("/:id", (req: Request, res: Response) => {
    const row = getDB().prepare("SELECT * FROM customers WHERE id = ?").get(req.params.id);
    if (!row) return res.status(404).json({ error: "Customer tidak ditemukan" });
    res.json(row);
});

// POST /api/customers
router.post("/", (req: Request, res: Response) => {
    const { name, whatsapp, email, address, tier, points, referral } = req.body;
    if (!name) return res.status(400).json({ error: "Nama wajib diisi" });
    const result = getDB().prepare(
        "INSERT INTO customers (name, whatsapp, email, address, tier, points, referral) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(name, whatsapp || "", email || "", address || "", tier || "Bronze", points || 0, referral || "");
    const newCustomer = getDB().prepare("SELECT * FROM customers WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(newCustomer);
});

// PUT /api/customers/:id
router.put("/:id", (req: Request, res: Response) => {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM customers WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Customer tidak ditemukan" });
    const fields = ["name", "whatsapp", "email", "address", "tier", "points", "referral", "total_spend", "visit_count"];
    const updates: string[] = [];
    const values: any[] = [];
    for (const f of fields) {
        if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); }
    }
    if (updates.length > 0) {
        values.push(req.params.id);
        db.prepare(`UPDATE customers SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }
    const updated = db.prepare("SELECT * FROM customers WHERE id = ?").get(req.params.id);
    res.json(updated);
});

// DELETE /api/customers/:id
router.delete("/:id", (req: Request, res: Response) => {
    getDB().prepare("DELETE FROM customers WHERE id = ?").run(req.params.id);
    res.json({ success: true });
});

export default router;
