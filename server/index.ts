import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { seedDatabase } from "./seed.js";

// Routes
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import productRoutes from "./routes/products.js";
import customerRoutes from "./routes/customers.js";
import transactionRoutes from "./routes/transactions.js";
import inventoryRoutes from "./routes/inventory.js";
import stockMutationRoutes from "./routes/stockMutations.js";
import shiftRoutes from "./routes/shifts.js";
import reportRoutes from "./routes/reports.js";
import promotionRoutes from "./routes/promotions.js";
import settingsRoutes from "./routes/settings.js";

// Middleware
import { protect } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = parseInt(process.env.PORT || "3001");
const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PROD = NODE_ENV === "production";

// ─── Security middleware ───
if (IS_PROD) {
    app.use(helmet({
        contentSecurityPolicy: false, // Disable CSP agar SPA tidak bermasalah
    }));
}

// ─── Rate limiting ───
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 menit
    max: parseInt(process.env.RATE_LIMIT_MAX || "100"),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Terlalu banyak request. Coba lagi nanti." },
});
app.use("/api/", limiter);

// Auth endpoint lebih ketat (anti brute-force)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 menit
    max: 10, // max 10 login attempts per 15 min
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." },
});

// ─── CORS ───
const corsOrigins: string[] = (() => {
    if (process.env.CORS_ORIGIN) {
        return process.env.CORS_ORIGIN.split(",").map(s => s.trim());
    }
    // In production on Railway, auto-allow the Railway public domain
    if (IS_PROD && process.env.RAILWAY_PUBLIC_DOMAIN) {
        return [`https://${process.env.RAILWAY_PUBLIC_DOMAIN}`];
    }
    // Development fallback
    return ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:3000"];
})();

app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: "10mb" }));

// ─── Public routes ───
app.use("/api/auth", authLimiter, authRoutes);

// ─── Protected routes ───
app.use("/api/users", protect, userRoutes);
app.use("/api/products", protect, productRoutes);
app.use("/api/customers", protect, customerRoutes);
app.use("/api/transactions", protect, transactionRoutes);
app.use("/api/stock", protect, inventoryRoutes);
app.use("/api/goods-receipts", protect, inventoryRoutes);
app.use("/api/stock-mutations", protect, stockMutationRoutes);
app.use("/api/shifts", protect, shiftRoutes);
app.use("/api/reports", protect, reportRoutes);
app.use("/api/promotions", protect, promotionRoutes);
app.use("/api/settings", protect, settingsRoutes);

// ─── Health check ───
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString(), version: "2.0.0", env: NODE_ENV });
});

// ─── Serve frontend static files (production) ───
if (IS_PROD) {
    // Frontend build output: dist/ (from Vite)
    const distPath = path.resolve(__dirname, "..", "dist");
    app.use(express.static(distPath, {
        maxAge: "1d", // Cache static assets for 1 day
    }));

    // SPA fallback — root and all non-API routes serve index.html
    const sendIndex = (_req: any, res: any) => {
        res.sendFile(path.join(distPath, "index.html"));
    };
    app.get("/", sendIndex);
    app.get("/{*path}", sendIndex);

    console.log(`📦 Serving frontend from: ${distPath}`);
}

// ─── Global error handler (harus terakhir) ───
app.use(errorHandler);

// ─── Seed + Start ───
seedDatabase();

const HOST = "0.0.0.0"; // Bind to all interfaces (required for Railway/cloud deployment)
app.listen(PORT, HOST, () => {
    const RAILWAY_URL = process.env.RAILWAY_PUBLIC_DOMAIN
        ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
        : null;

    console.log(`\n☕ KafePro API Server v2.0 [${NODE_ENV}]`);
    console.log(`   → http://${HOST}:${PORT}`);
    if (RAILWAY_URL) {
        console.log(`   → Public: ${RAILWAY_URL}`);
    }
    console.log(`   → Health: http://${HOST}:${PORT}/api/health`);
    if (IS_PROD) {
        console.log(`   → Frontend: http://${HOST}:${PORT}/`);
        console.log(`   → CORS: ${corsOrigins.join(", ")}`);
    }
    console.log("");
});

