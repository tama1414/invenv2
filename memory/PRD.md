# PRD.md - Sistem Informasi Inventory Berbasis Website

## Informasi Proyek
- **Judul**: Implementasi Sistem Informasi Inventory Berbasis Website
- **Tipe**: Skripsi/Thesis Project
- **Stack**: React.js + FastAPI + MongoDB

---

## Deskripsi Aplikasi
Sistem informasi manajemen inventory berbasis web yang memungkinkan pengelolaan barang, peminjaman, pengembalian, dan pelaporan secara digital.

## Target Pengguna
- Administrator: pengelola sistem penuh
- Petugas: staf operasional inventory
- Peminjam: pengguna yang meminjam barang

---

## Role & Hak Akses
| Fitur | Admin | Petugas | Peminjam |
|-------|-------|---------|---------|
| Dashboard | ✅ (full stats) | ✅ (full stats) | ✅ (own stats) |
| Manajemen Barang | ✅ | ✅ | ❌ |
| Peminjaman | ✅ (semua) | ✅ (semua) | ✅ (milik sendiri) |
| Laporan PDF | ✅ | ✅ | ❌ |
| Manajemen User | ✅ | ❌ | ❌ |

---

## Arsitektur & Implementasi

### Backend (FastAPI + MongoDB)
- **server.py**: Complete API server dengan JWT auth
- **Collections**: users, barang, peminjaman
- **Auth**: httpOnly cookies JWT (access 8h, refresh 7d)
- **Endpoints**:
  - `POST /api/auth/login` - login
  - `GET /api/auth/me` - check auth
  - `GET/POST/PUT/DELETE /api/users` - CRUD users (admin only)
  - `GET/POST/PUT/DELETE /api/barang` - CRUD inventory
  - `GET/POST /api/peminjaman` - peminjaman
  - `PUT /api/peminjaman/{id}/status` - update status
  - `GET /api/dashboard/stats` - statistik
  - `GET /api/laporan` - laporan dengan filter

### Frontend (React + Tailwind + shadcn)
- **Halaman**:
  - Login (split layout, warehouse background)
  - Dashboard (stats cards, recent peminjaman)
  - Manajemen Barang (CRUD table + modal)
  - Manajemen Peminjaman (CRUD + status update)
  - Manajemen User (admin only, CRUD)
  - Laporan (filter + print PDF dengan window.print())

---

## Yang Sudah Diimplementasi
- [x] JWT Authentication dengan 3 role (admin, petugas, peminjam) - 17 Juni 2026
- [x] Role-based route protection (frontend + backend) - 17 Juni 2026
- [x] Manajemen Barang CRUD dengan modal - 17 Juni 2026
- [x] Manajemen Peminjaman dengan status workflow - 17 Juni 2026
- [x] Manajemen User (admin only) - 17 Juni 2026
- [x] Laporan dengan cetak PDF (window.print() + print CSS) - 17 Juni 2026
- [x] Dashboard dengan role-specific stats - 17 Juni 2026
- [x] Seed data: 3 users, 7 barang sample - 17 Juni 2026
- [x] Sidebar navigasi responsif dengan role-based menu - 17 Juni 2026

---

## Data Seed
- **Users**: Administrator (admin), Petugas Demo (petugas), Budi Santoso (peminjam)
- **Barang**: 7 item (elektronik, furnitur, alat kantor)

---

## Backlog / P1 Features
- [ ] Export laporan ke Excel
- [ ] Notifikasi jatuh tempo peminjaman
- [ ] Riwayat activity log
- [ ] Upload foto barang
- [ ] Barcode/QR code untuk barang

## P2 Features
- [ ] Kategori barang management
- [ ] Multi-lokasi inventory
- [ ] Email notification untuk peminjaman
- [ ] Mobile responsive improvements

---

## Test Credentials
Lihat: /app/memory/test_credentials.md
