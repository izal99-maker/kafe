import { Router, Request, Response } from "express";
import { getDB } from "../db/database.js";

const router = Router();

// GET /api/settings — all settings
router.get("/", (_req: Request, res: Response) => {
    const rows = getDB().prepare("SELECT * FROM settings").all() as { key: string; value: string }[];
    const result: Record<string, any> = {};
    for (const row of rows) {
        try { result[row.key] = JSON.parse(row.value); } catch { result[row.key] = row.value; }
    }
    res.json(result);
});

// GET /api/settings/:key
router.get("/:key", (req: Request, res: Response) => {
    const row = getDB().prepare("SELECT * FROM settings WHERE key = ?").get(req.params.key) as { key: string; value: string } | undefined;
    if (!row) return res.status(404).json({ error: "Setting tidak ditemukan" });
    try { res.json({ key: row.key, value: JSON.parse(row.value) }); }
    catch { res.json({ key: row.key, value: row.value }); }
});

// PUT /api/settings/:key
router.put("/:key", (req: Request, res: Response) => {
    const { value } = req.body;
    const db = getDB();
    const valueStr = typeof value === "string" ? value : JSON.stringify(value);
    const existing = db.prepare("SELECT key FROM settings WHERE key = ?").get(req.params.key);
    if (existing) {
        db.prepare("UPDATE settings SET value = ?, updated_at = datetime('now','localtime') WHERE key = ?").run(valueStr, req.params.key);
    } else {
        db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(req.params.key, valueStr);
    }
    res.json({ success: true, key: req.params.key });
});

export default router;
