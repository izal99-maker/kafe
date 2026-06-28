import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "kafepro-secret-key-2026";
const JWT_EXPIRES = "24h";

export interface AuthUser {
    id: number;
    username: string;
    role: string;
    name: string;
}

export interface AuthRequest extends Request {
    user?: AuthUser;
}

export function signToken(user: AuthUser): string {
    return jwt.sign(user, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

export function protect(req: AuthRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Token tidak ditemukan" });
    }
    try {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
        req.user = decoded;
        next();
    } catch {
        return res.status(401).json({ error: "Token tidak valid atau kedaluwarsa" });
    }
}

export function requireRole(...roles: string[]) {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) return res.status(401).json({ error: "Unauthorized" });
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: "Akses ditolak: role tidak sesuai" });
        }
        next();
    };
}
