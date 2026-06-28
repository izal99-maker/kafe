import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";

const router = Router();

// GET /api/products
router.get("/", (_req: Request, res: Response) => {
    const rows = getDB().prepare("SELECT * FROM products WHERE is_active = 1 ORDER BY category, name").all();
    res.json(rows);
});

// GET /api/products/:id
router.get("/:id", (req: Request, res: Response) => {
    const row = getDB().prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
    if (!row) return res.status(404).json({ error: "Produk tidak ditemukan" });
    res.json(row);
});

// POST /api/products
router.post("/", (req: Request, res: Response) => {
    const { name, price, category, image } = req.body;
    if (!name || price == null || !category) return res.status(400).json({ error: "Nama, harga, kategori wajib diisi" });
    const result = getDB().prepare("INSERT INTO products (name, price, category, image) VALUES (?, ?, ?, ?)").run(name, price, category, image || "");
    res.status(201).json({ id: result.lastInsertRowid, name, price, category });
});

// PUT /api/products/:id
router.put("/:id", (req: Request, res: Response) => {
    const { name, price, category, image } = req.body;
    const db = getDB();
    const existing = db.prepare("SELECT id FROM products WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "Produk tidak ditemukan" });
    db.prepare("UPDATE products SET name = COALESCE(?, name), price = COALESCE(?, price), category = COALESCE(?, category), image = COALESCE(?, image) WHERE id = ?")
        .run(name, price, category, image, req.params.id);
    res.json({ success: true });
});

// DELETE /api/products/:id (soft)
router.delete("/:id", (req: Request, res: Response) => {
    getDB().prepare("UPDATE products SET is_active = 0 WHERE id = ?").run(req.params.id);
    res.json({ success: true });
});

export default router;
