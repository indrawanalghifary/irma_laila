# IrmaLaila ERP — Sistem Manajemen Konveksi

## Deskripsi
Sistem ERP profesional untuk manajemen usaha konveksi (garment manufacturing). Fitur lengkap meliputi manajemen pelanggan, pesanan, produksi, pekerja, bahan baku, dan penggajian.

## Fitur Utama (10+ Fitur)
1. **Dashboard** — Ringkasan statistik real-time (pesanan, produksi, stok, pendapatan)
2. **Pelanggan (CRM)** — CRUD pelanggan dengan pencarian
3. **Bahan Baku** — Manajemen stok dengan log mutasi dan alert stok minimum
4. **Produk & BOM** — Produk dengan Bill of Materials dan langkah produksi
5. **Pesanan** — Manajemen pesanan multi-item dengan update status
6. **Produksi** — Penugasan dan tracking progress tugas produksi per langkah (SPK)
7. **Pekerja** — Data pekerja dengan keahlian dan status aktif/non-aktif
8. **Penggajian** — Rekap upah otomatis berdasarkan produksi borongan + riwayat pembayaran
9. **Laporan** — Analitik produksi, performa pekerja, QC/reject, dan produk terlaris
10. **Inventory Logs** — Log mutasi bahan baku masuk/keluar

## Teknologi
- **Frontend**: React + Vite + TanStack Query + Wouter + Shadcn UI
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL + Drizzle ORM
- **Styling**: Tailwind CSS (tema biru profesional)
- **Bahasa UI**: Bahasa Indonesia
- **Mata Uang**: IDR (Rupiah)

## Struktur Database
- `customers` — Data pelanggan
- `materials` — Bahan baku dengan stok
- `products` — Produk jahitan
- `production_steps` — Langkah produksi per produk dengan tarif borongan
- `product_materials` — Bill of Materials (BOM)
- `orders` — Pesanan dari pelanggan
- `order_items` — Item dalam pesanan
- `workers` — Data pekerja/penjahit
- `tasks` — Tugas produksi dengan progress & reject tracking
- `inventory_logs` — Log mutasi stok bahan baku
- `payments` — Pembayaran/penggajian pekerja

## Halaman Aplikasi
| Route | Halaman |
|-------|---------|
| `/` | Dashboard |
| `/pelanggan` | Manajemen Pelanggan |
| `/bahan-baku` | Bahan Baku & Inventori |
| `/produk` | Produk & BOM |
| `/pesanan` | Manajemen Pesanan |
| `/produksi` | Produksi & Tugas |
| `/pekerja` | Manajemen Pekerja |
| `/penggajian` | Penggajian & Pembayaran |
| `/laporan` | Laporan & Analitik |

## Menjalankan Aplikasi
```bash
npm run dev        # Jalankan aplikasi (frontend + backend)
npm run db:push    # Push schema ke database
```
