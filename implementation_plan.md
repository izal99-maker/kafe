# KafePro — Major Feature Implementation Plan

Menambahkan 5 fitur besar ke aplikasi KafePro yang sudah ada. Semua implementasi menggunakan React state lokal (tidak butuh backend/database — data hidup di memory sesi) karena ini adalah aplikasi desktop kasir berbasis browser.

## User Review Required

> [!IMPORTANT]
> **Tidak ada backend/database** — Semua data bersifat session-only (hilang saat refresh). Jika kamu butuh data persisten (tersimpan), kita perlu diskusi apakah menggunakan localStorage, atau menghubungkan ke backend (Node.js/Supabase). Saat ini implementasi akan menggunakan **localStorage** untuk menyimpan data konfigurasi (printer, pajak, WA setting) dan simulasi data transaksi.

> [!IMPORTANT]
> **Print ke 4 printer** — Ini menggunakan `window.print()` dengan CSS `@media print` yang dikonfigurasi per-receipt-type. Di browser, print dialog akan muncul dan user bisa pilih printer mana. Untuk **print otomatis tanpa dialog** ke printer tertentu butuh integrasi dengan Electron atau native app — apakah versi ini (dengan dialog browser) sudah cukup? Atau butuh native print?

> [!CAUTION]
> **WhatsApp Integration** — Implementasi yang realistis menggunakan **WhatsApp Business API (Twilio / Fonnte / Wablas)** yang butuh API key berbayar. Saya akan membuat **form konfigurasi** dan **tombol "Kirim via WA Web"** (`wa.me` link) sebagai alternatif gratis tanpa API. Apakah kamu sudah punya API WA, atau pakai wa.me link dulu?

---

## Proposed Changes

### Phase 1 — Shared Infrastructure

#### [NEW] `src/app/lib/taxUtils.ts`
Logika pajak Majoo 1:4:
- `TAX_RATE` diambil dari localStorage setting
- **Aturan 1:4**: Dari setiap Rp 5 pajak yang dikumpulkan → Rp 1 masuk nota manual, Rp 4 ke pajak nasional
- Fungsi `calcTax(subtotal, discountPct)` → `{ taxAmount, manualNota, nationalTax }`
- Fungsi `calcDailyTaxReport(omset)` → breakdown pajak harian

#### [NEW] `src/app/lib/printService.ts`
- `printReceipt(type, data)` → type: `"kasir" | "checker" | "bar" | "kitchen"`
- Membuat HTML receipt sesuai tipe, lalu `window.print()`
- Kasir: full receipt + kembalian
- Bar/Kitchen: hanya item sesuai kategori (Kopi/Makanan)
- Checker: semua item + nomor meja

#### [NEW] `src/app/store/appStore.ts`
Global state via React Context:
- `taxRate` (default 11%, bisa diganti di Pengaturan)
- `printerConfig` (nama printer kasir/checker/bar/kitchen)
- `waConfig` (API key / nomor WA bisnis)
- `customers[]` (shared across POS & Marketing)
- `transactions[]` (riwayat transaksi sesi)
- `stockMovements[]` (penerimaan barang gudang→outlet)

---

### Phase 2 — POSPage Enhancements

#### [MODIFY] [src/app/components/pos/POSPage.tsx](file:///e:/2.%20PROGRAMING/kafe-pro/src/app/components/pos/POSPage.tsx)
- **Shortcut F2** → buka modal customer input (via `useEffect` + `keydown` listener)
- **Customer form diperluas**: WhatsApp (wajib), Nama, Email, Alamat, Tier (Bronze/Silver/Gold/Platinum), No. Referral — dalam array field sehingga mudah dikembangkan
- **Pajak dinamis** dari `appStore.taxRate` (bukan hardcoded 10%)
- **Setelah bayar**: otomatis trigger `printService.printReceipt()` untuk semua 4 printer
- **Total formula diupdate**: `tax = calcTax(subtotal - discountAmt).taxAmount`
- Tambah badge "F2: Input Pelanggan" di header bar

---

### Phase 3 — Laporan & Tutup Kasir

#### [MODIFY] [src/app/components/pos/LaporanPage.tsx](file:///e:/2.%20PROGRAMING/kafe-pro/src/app/components/pos/LaporanPage.tsx)
- **Dashboard stats realtime**: Total Omset Hari Ini, Jumlah Transaksi, Rata-rata Nilai Order, Produk Terlaris
- **Tab: Penjualan Produk** — tabel produk + qty terjual + pendapatan
- **Tab: Laporan Pajak** — breakdown Majoo 1:4: Omset, PPN 11%, Porsi Nota Manual (1/5 PPN), Porsi Pajak Nasional (4/5 PPN), simulasi omset Rp 3jt/hari
- **Tab: Riwayat Transaksi** — daftar transaksi sesi
- **Tombol "Tutup Kasir"** → modal dengan:
  - Rekap shift: total transaksi, total omset, total pajak
  - Tabel hitung uang fisik (pecahan × jumlah lembar)
  - Selisih kas (modal awal + omset cash − uang fisik)
  - Tombol "Cetak Laporan Kasir" → `printService`
  - **Laporan Pajak**: Break-even 1:4 sesuai rule Majoo

---

### Phase 4 — Inventori & Stock Management

#### [MODIFY] [src/app/components/pos/InventoriPage.tsx](file:///e:/2.%20PROGRAMING/kafe-pro/src/app/components/pos/InventoriPage.tsx)
Redesign total dengan 3 tab:

**Tab: Stok Produk** (existing, diperbaiki)
- Grid produk + stok saat ini + status (Aman / Menipis / Habis)

**Tab: Penerimaan Barang** (BARU)
- Form request stok: pilih produk, qty diminta, dari gudang mana
- Tabel daftar penerimaan dengan status: `Menunggu | Diterima Sebagian | Diterima Semua | Ditolak`
- Setiap row bisa di-klik untuk update qty diterima (QC)
- Badge notifikasi jumlah pending

**Tab: Mutasi Stok** (BARU)
- Log semua pergerakan stok: gudang→outlet, penjualan, retur
- Filter by date, produk, tipe mutasi
- Export/cetak audit log

---

### Phase 5 — Marketing Self-Service & Member

#### [MODIFY] [src/app/components/pos/MarketingPage.tsx](file:///e:/2.%20PROGRAMING/kafe-pro/src/app/components/pos/MarketingPage.tsx)
- **Tab Member**: Form tambah member diperluas (WA wajib, nama, email, alamat, tier, poin awal, referral)
- **Self-service flow**: Setelah kasir input customer WA → sistem kirim pesan selamat datang otomatis (via wa.me atau API)
- **Template pesan**: builder template untuk promo, ulang tahun, voucher dengan variable `{{nama}}`, `{{poin}}`, `{{expired}}`

#### [MODIFY] [src/app/components/pos/PengaturanPage.tsx](file:///e:/2.%20PROGRAMING/kafe-pro/src/app/components/pos/PengaturanPage.tsx)
Tambah 3 section baru:

**Pengaturan Pajak**
- Input `% PPN` (default 11%)
- Toggle "Gunakan mode Majoo 1:4"
- Simulasi: input omset → lihat breakdown pajak

**Konfigurasi Printer**
- 4 input: nama printer Kasir, Checker, Bar, Kitchen
- Test print button per printer
- Toggle: aktif/nonaktif per printer

**WhatsApp Business**
- Toggle: via WA Web (gratis) atau via API (berbayar)
- Input API endpoint, API Key, Nomor Pengirim (jika API)
- Test kirim pesan

---

## Verification Plan

### Browser Testing
Jalankan dev server (`npm run dev`) lalu buka `http://localhost:5173`:

1. **POSPage** — Tekan F2 → modal customer muncul. Tambah item → bayar → cek print dialog muncul.
2. **LaporanPage** → klik "Tutup Kasir" → isi hitung uang → cek rekap pajak 1:4 benar.
3. **InventoriPage** → Tab "Penerimaan Barang" → buat request → update status QC.
4. **MarketingPage** → Tab Member → tambah member dengan WA → klik "Kirim Pesan".
5. **PengaturanPage** → ubah % pajak → kembali ke POS → cek pajak berubah.

### Manual Verification
- Verifikasi rumus pajak: Omset Rp 3.000.000 → PPN 11% = Rp 330.000 → Nota Manual 1:4 = Rp 66.000, Pajak Nasional = Rp 264.000
- Verifikasi shortcut F2 membuka modal di POS
