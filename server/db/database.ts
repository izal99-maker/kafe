import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// ─── Resolve paths ───
// In dev: server/db/  |  In prod (compiled): dist-server/db/
// We always want schema.sql + data next to this file
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// DB file: use DB_PATH env or default next to this file
const DB_PATH = process.env.DB_PATH
    ? path.resolve(process.env.DB_PATH)
    : path.join(__dirname, "kafepro.db");

// Schema: always sits next to database.ts/js
const SCHEMA_PATH = path.join(__dirname, "schema.sql");

let db: Database.Database;

export function getDB(): Database.Database {
    if (!db) {
        // Ensure the directory exists
        const dir = path.dirname(DB_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

        db = new Database(DB_PATH);
        db.pragma("journal_mode = WAL");
        db.pragma("foreign_keys = ON");

        // Run schema
        const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
        db.exec(schema);

        // Migration: Add permissions column to users if not exists
        const tableInfo = db.prepare("PRAGMA table_info(users)").all() as any[];
        const hasPermissions = tableInfo.some(col => col.name === "permissions");
        
        if (!hasPermissions) {
            console.log("🛠️ Migrating database: Adding 'permissions' column to users table...");
            db.prepare("ALTER TABLE users ADD COLUMN permissions TEXT DEFAULT '{}'").run();
            
            // Set default permissions based on current roles for existing users
            const existingUsers = db.prepare("SELECT id, role FROM users").all() as any[];
            for (const u of existingUsers) {
                let perms = {};
                if (u.role === "owner") {
                    perms = { 
                        dashboard: ["buka", "baru", "ubah", "hapus"],
                        pos: ["buka", "baru", "ubah", "hapus"],
                        master_data: ["buka", "baru", "ubah", "hapus"],
                        produk: ["buka", "baru", "ubah", "hapus"],
                        inventori: ["buka", "baru", "ubah", "hapus"],
                        laporan: ["buka", "baru", "ubah", "hapus"],
                        promosi: ["buka", "baru", "ubah", "hapus"],
                        marketing: ["buka", "baru", "ubah", "hapus"],
                        pengaturan: ["buka", "baru", "ubah", "hapus"],
                    };
                } else if (u.role === "manager") {
                    perms = { 
                        dashboard: ["buka"],
                        pos: ["buka", "baru", "ubah", "hapus"],
                        master_data: ["buka", "baru", "ubah", "hapus"],
                        produk: ["buka", "baru", "ubah", "hapus"],
                        inventori: ["buka", "baru", "ubah", "hapus"],
                        laporan: ["buka", "baru", "ubah", "hapus"],
                        promosi: ["buka", "baru", "ubah", "hapus"],
                        marketing: ["buka", "baru", "ubah", "hapus"]
                    };
                } else {
                    perms = { 
                        pos: ["buka", "baru"],
                        laporan: ["buka"]
                    };
                }
                db.prepare("UPDATE users SET permissions = ? WHERE id = ?").run(JSON.stringify(perms), u.id);
            }
        }
        console.log(`✅ Database ready: ${DB_PATH}`);
    }
    return db;
}

export function closeDB() {
    if (db) {
        db.close();
        console.log("🔒 Database closed");
    }
}
