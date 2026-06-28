import { Request, Response, NextFunction } from "express";

/**
 * Middleware: cek field wajib di request body
 * Contoh: requireFields("name", "price", "category")
 */
export function requireFields(...fields: string[]) {
    return (req: Request, res: Response, next: NextFunction) => {
        const missing = fields.filter(f => req.body[f] === undefined || req.body[f] === null);
        if (missing.length > 0) {
            return res.status(400).json({ error: `Field wajib: ${missing.join(", ")}` });
        }
        next();
    };
}
