import { Request, Response, NextFunction } from "express";

/**
 * Global error handler — tangkap semua error yang tidak ter-handle
 * Harus didaftarkan TERAKHIR di app.use()
 */
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
    console.error("❌ Server error:", err.message);
    console.error(err.stack);
    res.status(500).json({ error: "Terjadi kesalahan server" });
}
