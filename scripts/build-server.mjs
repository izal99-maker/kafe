// ===================================================
// Build Script — KafePro Server
// Compiles TypeScript server to JavaScript + copies assets
// ===================================================

import { execSync } from "child_process";
import { cpSync, existsSync, mkdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

console.log("🔨 Building KafePro Server...\n");

// Step 1: Compile TypeScript
console.log("1️⃣  Compiling TypeScript...");
try {
    execSync("node node_modules/typescript/bin/tsc --project tsconfig.server.json", { cwd: ROOT, stdio: "inherit" });
    console.log("   ✅ TypeScript compiled → dist-server/\n");
} catch (err) {
    console.error("   ❌ TypeScript compilation failed!");
    process.exit(1);
}

// Step 2: Copy non-TS assets (schema.sql, etc.)
console.log("2️⃣  Copying assets...");
const distDB = path.join(ROOT, "dist-server", "db");
if (!existsSync(distDB)) mkdirSync(distDB, { recursive: true });

// schema.sql
cpSync(
    path.join(ROOT, "server", "db", "schema.sql"),
    path.join(distDB, "schema.sql")
);
console.log("   ✅ schema.sql copied\n");

console.log("✅ Server build complete!\n");
console.log("To start production:");
console.log("  1. npm run build        (build frontend)");
console.log("  2. npm run build:server (build backend)");
console.log("  3. npm run start:prod   (start production server)");
console.log("");
