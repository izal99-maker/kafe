import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { getDB } from "../db/database.js";
import { signToken, protect, AuthRequest } from "../middleware/auth.js";

const router = Router();
const normalizeUsername = (value: unknown) =>
    String(value ?? "").trim().toLowerCase();

// POST /api/auth/login
router.post("/login", (req: Request, res: Response) => {
    const username = normalizeUsername(req.body?.username);
    const password = String(req.body?.password ?? "");

    if (!username || !password) {
        return res.status(400).json({ error: "Username dan password wajib diisi" });
    }

    const db = getDB();
    const user = db
        .prepare("SELECT * FROM users WHERE lower(trim(username)) = ? AND is_active = 1")
        .get(username) as any;
    if (!user) {
        return res.status(401).json({ error: "Username tidak ditemukan" });
    }

    if (!bcrypt.compareSync(password, user.password_hash)) {
        return res.status(401).json({ error: "Password salah" });
    }

    const token = signToken({ id: user.id, username: user.username, role: user.role, name: user.name });
    res.json({
        token,
        user: { id: user.id, username: user.username, role: user.role, name: user.name, permissions: JSON.parse(user.permissions || "{}") },
    });
});

// GET /api/auth/me — query dari database agar permissions selalu terbaru
router.get("/me", protect, (req: AuthRequest, res: Response) => {
    const db = getDB();
    const row = db.prepare("SELECT id, username, role, name, permissions FROM users WHERE id = ? AND is_active = 1").get(req.user!.id) as any;
    if (!row) return res.status(404).json({ error: "User tidak ditemukan" });
    res.json({ user: { ...row, permissions: JSON.parse(row.permissions || "{}") } });
});

export default router;
