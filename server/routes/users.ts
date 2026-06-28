import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import { getDB } from "../db/database.js";
import { AuthRequest, requireRole } from "../middleware/auth.js";

const router = Router();
const normalizeUsername = (value: unknown) =>
    String(value ?? "").trim().toLowerCase();
const normalizeName = (value: unknown) =>
    String(value ?? "").trim();

// ─── GET /api/users — daftar semua user (owner/manager) ───
router.get("/", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const rows = getDB().prepare("SELECT id, username, role, name, is_active, permissions, created_at FROM users ORDER BY created_at DESC").all() as any[];
    res.json(rows.map(r => ({ ...r, permissions: JSON.parse(r.permissions || "{}") })));
});

// ─── GET /api/users/:id ───
router.get("/:id", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const row = getDB().prepare("SELECT id, username, role, name, is_active, permissions, created_at FROM users WHERE id = ?").get(req.params.id) as any;
    if (!row) return res.status(404).json({ error: "User tidak ditemukan" });
    res.json({ ...row, permissions: JSON.parse(row.permissions || "{}") });
});

// ─── POST /api/users — buat user baru (owner & manager) ───
router.post("/", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const username = normalizeUsername(req.body?.username);
    const password = String(req.body?.password ?? "");
    const role = req.body?.role;
    const name = normalizeName(req.body?.name);
    const permissions = req.body?.permissions;

    if (!username || !password || !name) {
        return res.status(400).json({ error: "Username, password, dan nama wajib diisi" });
    }

    const db = getDB();
    const existing = db
        .prepare("SELECT id FROM users WHERE lower(trim(username)) = ?")
        .get(username);
    if (existing) {
        return res.status(409).json({ error: "Username sudah dipakai" });
    }

    const hash = bcrypt.hashSync(password, 10);
    const validRoles = ["owner", "manager", "kasir"];
    
    // Safety check: managers shouldn't be able to create owners
    let userRole = validRoles.includes(role) ? role : "kasir";
    if (req.user?.role === "manager" && userRole === "owner") {
        userRole = "kasir";
    }

    // Default permissions logic if not provided
    let perms = permissions || {};
    if (Object.keys(perms).length === 0) {
        if (userRole === "owner") perms = { dashboard:["buka","baru","ubah","hapus"], pos:["buka","baru","ubah","hapus"], master_data:["buka","baru","ubah","hapus"], produk:["buka","baru","ubah","hapus"], inventori:["buka","baru","ubah","hapus"], laporan:["buka","baru","ubah","hapus"], promosi:["buka","baru","ubah","hapus"], marketing:["buka","baru","ubah","hapus"], pengaturan:["buka","baru","ubah","hapus"] };
        else if (userRole === "manager") perms = { dashboard:["buka"], pos:["buka","baru","ubah","hapus"], master_data:["buka","baru","ubah","hapus"], produk:["buka","baru","ubah","hapus"], inventori:["buka","baru","ubah","hapus"], laporan:["buka","baru","ubah","hapus"], promosi:["buka","baru","ubah","hapus"], marketing:["buka","baru","ubah","hapus"] };
        else perms = { pos:["buka","baru"], laporan:["buka"] };
    }

    const result = db.prepare(
        "INSERT INTO users (username, password_hash, role, name, permissions) VALUES (?, ?, ?, ?, ?)"
    ).run(username, hash, userRole, name, JSON.stringify(perms));

    const created = db.prepare("SELECT id, username, role, name, is_active, permissions, created_at FROM users WHERE id = ?").get(result.lastInsertRowid) as any;
    res.status(201).json({ ...created, permissions: JSON.parse(created.permissions || "{}") });
});

// ─── PUT /api/users/:id — update user (owner & manager) ───
router.put("/:id", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const db = getDB();
    const existing = db.prepare("SELECT id, username, role, name, is_active FROM users WHERE id = ?").get(req.params.id) as any;
    if (!existing) return res.status(404).json({ error: "User tidak ditemukan" });

    // Safety: Manager cannot edit admin/owner or change role to owner
    if (req.user?.role === "manager" && (existing.role === "owner" || existing.role === "manager") && parseInt(req.params.id as string) !== req.user.id) {
        return res.status(403).json({ error: "Manager tidak bisa mengubah akun owner/manager lain" });
    }

    if (req.body?.username !== undefined) {
        const normalizedUsername = normalizeUsername(req.body.username);
        if (!normalizedUsername) {
            return res.status(400).json({ error: "Username tidak boleh kosong" });
        }
        const usernameTaken = db
            .prepare("SELECT id FROM users WHERE lower(trim(username)) = ? AND id != ?")
            .get(normalizedUsername, req.params.id);
        if (usernameTaken) {
            return res.status(409).json({ error: "Username sudah dipakai" });
        }
        req.body.username = normalizedUsername;
    }

    if (req.body?.name !== undefined) {
        req.body.name = normalizeName(req.body.name);
        if (!req.body.name) {
            return res.status(400).json({ error: "Nama tidak boleh kosong" });
        }
    }

    const fields = ["username", "role", "name", "is_active", "permissions"];
    const updates: string[] = [];
    const values: any[] = [];
    for (const f of fields) {
        if (req.body[f] !== undefined) { 
            let val = req.body[f];
            if (f === "role" && req.user?.role === "manager" && val === "owner") val = "kasir";
            if (f === "permissions") val = JSON.stringify(val);
            updates.push(`${f} = ?`); 
            values.push(val); 
        }
    }
    if (updates.length > 0) {
        values.push(req.params.id);
        db.prepare(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }
    const updated = db.prepare("SELECT id, username, role, name, is_active, permissions, created_at FROM users WHERE id = ?").get(req.params.id) as any;
    res.json({ ...updated, permissions: JSON.parse(updated.permissions || "{}") });
});

// ─── PUT /api/users/:id/password — reset password (owner & manager) ───
router.put("/:id/password", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const { password } = req.body;
    if (!password || password.length < 4) {
        return res.status(400).json({ error: "Password wajib minimal 4 karakter" });
    }
    const db = getDB();
    const existing = db.prepare("SELECT id, role FROM users WHERE id = ?").get(req.params.id) as any;
    if (!existing) return res.status(404).json({ error: "User tidak ditemukan" });

    // Safety: Manager cannot reset owner/manager password
    if (req.user?.role === "manager" && (existing.role === "owner" || existing.role === "manager") && parseInt(req.params.id as string) !== req.user.id) {
        return res.status(403).json({ error: "Manager tidak punya otoritas mereset akun ini" });
    }

    const hash = bcrypt.hashSync(password, 10);
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, req.params.id);
    res.json({ success: true, message: "Password berhasil direset" });
});

// ─── DELETE /api/users/:id — soft delete (owner & manager) ───
router.delete("/:id", requireRole("owner", "manager"), (req: AuthRequest, res: Response) => {
    const db = getDB();
    const existing = db.prepare("SELECT id, role FROM users WHERE id = ?").get(req.params.id) as any;
    if (!existing) return res.status(404).json({ error: "User tidak ditemukan" });

    // Jangan bisa hapus diri sendiri
    if (req.user && req.user.id === parseInt(req.params.id as string)) {
        return res.status(400).json({ error: "Tidak bisa menghapus akun sendiri" });
    }

    // Safety: Manager cannot delete owner/manager
    if (req.user?.role === "manager" && (existing.role === "owner" || existing.role === "manager")) {
        return res.status(403).json({ error: "Manager tidak punya otoritas menghapus akun ini" });
    }

    db.prepare("UPDATE users SET is_active = 0 WHERE id = ?").run(req.params.id);
    res.json({ success: true });
});

export default router;
