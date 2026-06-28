
# KafePro ☕

Sistem manajemen kafe profesional — POS, inventori, laporan, dan lainnya.

## Tech Stack

- **Frontend**: React + Vite + TailwindCSS
- **Backend**: Express.js + TypeScript
- **Database**: SQLite (better-sqlite3)

## Development

```bash
# Install dependencies
npm install

# Run frontend only
npm run dev

# Run backend only
npm run dev:server

# Run both (recommended)
npm run dev:full
```

Frontend: `http://localhost:5173`
Backend API: `http://localhost:3001`

## Production Build (Lokal)

```bash
# Build frontend + server
npm run build

# Start production server
npm run start:prod          # Windows
npm run start:prod:unix     # Linux/macOS
```

## 🚂 Deploy ke Railway

### Langkah-langkah:

1. **Push project ke GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/username/kafepro.git
   git push -u origin main
   ```

2. **Buat project di [Railway](https://railway.com)**
   - Login ke Railway → New Project → Deploy from GitHub repo
   - Pilih repository `kafepro`

3. **Set Environment Variables** di Railway Dashboard:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | *(random string 64+ karakter)* |
   | `CORS_ORIGIN` | `https://your-app.up.railway.app` |

   > **Note**: `PORT` otomatis di-set oleh Railway, tidak perlu diisi manual.
   >
   > Generate JWT_SECRET: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

4. **Deploy** — Railway otomatis build dan deploy setiap push ke `main`

5. **Akses aplikasi** — Railway memberikan URL publik:
   `https://your-app-name.up.railway.app`

### Railway Config

Project ini sudah dilengkapi:
- `railway.json` — konfigurasi build & start
- `Procfile` — fallback process declaration
- Server sudah bind ke `0.0.0.0` (accessible dari luar)

## Default Login

| Role | Username | Password |
|---|---|---|
| Owner | `owner` | `owner123` |
| Manager | `manager` | `manager123` |
| Kasir | `kasir1` | `kasir123` |

> ⚠️ **PENTING**: Ganti semua password default setelah deploy!

## API Endpoints

- Health Check: `GET /api/health`
- Auth: `POST /api/auth/login`
- Semua endpoint lain memerlukan JWT Bearer token

## License

Private — All rights reserved.