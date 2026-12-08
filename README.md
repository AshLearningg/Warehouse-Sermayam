# Warehouse Management System Sermayam (versi konsep Workshop GPA)

Aplikasi web statis di **GitHub Pages**, login dan database di **Firebase** (Authentication + Firestore). Tidak ada server sendiri dan tidak ada proses build. Struktur, tampilan, dan alur kerjanya disamakan dengan sistem gudang di Workshop GPA.

```
site/                  index.html, firebase-config.js, stok-awal.js
firestore.rules        aturan keamanan database
firebase.json          untuk deploy rules lewat Firebase CLI (opsional)
.github/workflows/     deploy otomatis ke GitHub Pages
```

## Menu

| Menu | Isi |
|---|---|
| Dashboard Gudang | barang perlu di-order (dengan saran jumlah), BPPB dan qty bulan ini, pengeluaran per divisi, fast/slow/tidak bergerak |
| Barang Datang | penerimaan barang (No. PO, DO, GR, divisi PR, penerima). Menambah stok otomatis |
| Register BPPB | daftar bukti pengeluaran barang, status Draft, Release, Disetujui, Ditolak |
| Cetak BPPB | isi item dan cetak (setengah kertas 3-ply, continuous, A4) |
| Stok Material | stok awal + datang − keluar, status AMAN / REORDER / HABIS / MINUS, filter kategori |
| Master Data | divisi, petugas gudang, nama perusahaan, WhatsApp |

Aturan stok: stok akhir = stok awal + barang datang − barang keluar (BPPB). BPPB yang **ditolak** tidak dihitung, jadi stoknya kembali. Jumlah pada BPPB tidak boleh melebihi stok. Item BPPB terkunci setelah di-Release. Nomor BPPB berurutan per bulan, contoh `BPPB/202612/0001` dan `SJK/202612/0001`.

## 1. Proyek Firebase

Pakai proyek `warehouse-sermayam` yang sudah ada, atau buat baru dan tempel konfigurasinya ke `site/firebase-config.js`.

1. **Build > Firestore Database > Create database** (lokasi `asia-southeast2`, mode production). Realtime Database lama tidak dipakai lagi.
2. **Build > Authentication > Sign-in method > Email/Password > Enable**.
3. Di **Firestore Database > Rules**, ganti seluruh isi dengan isi `firestore.rules`, lalu **Publish**.

Peran pengguna:

| Peran | Bisa lihat | Bisa ubah data | Setujui / tolak BPPB |
|---|---|---|---|
| viewer | ya | tidak | tidak |
| editor | ya | ya | tidak |
| admin | ya | ya | ya |

## 2. Admin pertama

1. **Authentication > Users > Add user** (email + kata sandi). Salin **User UID**.
2. **Firestore Database > Start collection**: Collection ID `users`, Document ID = UID tadi, field `role` (string) = `admin`.
3. Pengguna lain: ulangi dengan `role` = `editor` atau `viewer`. Ini menggantikan daftar `ADMINS` di kode dan menu Akses Editor pada versi lama.

## 3. GitHub Pages

1. Unggah isi folder ini ke repo GitHub. **Settings > Pages > Source: GitHub Actions**.
2. Push ke `main`. Alamatnya `https://<username>.github.io/<nama-repo>/`.
3. Firebase: **Authentication > Settings > Authorized domains > Add domain** `<username>.github.io`.

## 4. Muat data

Login sebagai admin lalu:

1. **Stok Material > Muat stok awal**: memasukkan 994 baris dari `stok-awal.js` (kode, kategori, group, kegunaan, store, bin, stok awal, minimum). Kode barang memakai Kode Yonyou; jika kosong dipakai `ACC-<kode Accurate>`; jika bentrok diberi akhiran bin. Tombol ini aman diulang, kode yang sudah ada tidak ditimpa.
2. **Master Data**: isi nama perusahaan, divisi, petugas gudang, WhatsApp.
3. Data dari versi lama (opsional): di Firebase Console buka Realtime Database, node `wms_sermayam_v6_5`, menu **Export JSON**. Di aplikasi pilih **Impor data lama Sermayam**. Yang diimpor: material, kedatangan yang sudah GR (kode berawalan 1 atau 3), dan pengeluaran berstatus Dikeluarkan (otomatis berstatus Disetujui). Dijalankan sekali; data ganda dilewati.

**Ekspor data (JSON)** membuat cadangan seluruh tabel, **Impor data (JSON)** memulihkannya (menimpa). Lakukan ekspor rutin. Setiap tabel adalah satu dokumen Firestore (batas 1 MiB), jadi tabel barang datang atau det perlu dipecah per tahun jika sudah sangat besar.

## Yang tidak dibawa dari versi lama

Tab PR/PO dan pelacakan PO parsial, kedatangan tipe servis (kode berawalan 2) beserta status "sudah diambil", GRRN/batch PDF, info dan reminder WhatsApp per divisi, serta unggah/tempel Excel ke grid. Bila masih dibutuhkan, bisa ditambahkan sebagai menu baru di atas struktur ini.
