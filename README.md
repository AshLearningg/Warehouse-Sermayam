# Warehouse Management System Sermayam (versi konsep Workshop GPA)

Aplikasi web statis di **GitHub Pages**, login dan database di **Firebase** (Authentication + Firestore). Tanpa server sendiri dan tanpa proses build.

```
site/                  index.html, firebase-config.js, stok-awal.js (lokal saja)
firestore.rules        aturan keamanan database
firebase.json          untuk deploy rules lewat Firebase CLI (opsional)
.github/workflows/     deploy otomatis ke GitHub Pages
```

## Menu dan alur kerja

| Menu | Fungsi |
|---|---|
| Dashboard Gudang | barang perlu di-order, BPPB dan qty bulan ini, non inventory belum diambil, pengeluaran per divisi, fast/slow moving |
| **Barang Datang** | input penerimaan **per nomor DO**, satu DO berisi banyak material. Tampil dikelompokkan per DO |
| **Non Inventory** | pemantauan barang transit yang belum diambil user, dengan centang, follow up WhatsApp, dan tombol buat surat jalan |
| **Surat Jalan** | daftar dan cetak surat jalan pengambilan barang non inventory |
| Register BPPB, Cetak BPPB | pengeluaran barang inventory dari stok (Draft, Release, Disetujui/Ditolak) |
| Stok Material | stok awal + datang − keluar, status AMAN / REORDER / HABIS / MINUS |
| Master Data | divisi + manager + WhatsApp, PR creator + WhatsApp, petugas gudang, nama perusahaan |

### Barang datang per DO
Isi No. DO, tanggal, GR, penerima, lalu tambah baris material (kode, nama, satuan, jenis, qty, PO, divisi PR, PR creator). Baris baru menyalin PO, divisi, dan PR creator dari baris sebelumnya.

- **Inventory**: langsung menambah stok. Jika kodenya belum ada di Stok Material, barangnya otomatis ditambahkan (stok awal 0).
- **Non inventory (transit)**: tidak masuk stok, masuk halaman Non Inventory. Jenis terisi otomatis: kode berawalan **2** = non inventory, selain itu inventory. Bisa diubah per baris. Divisi wajib diisi untuk non inventory.
- Satu No. DO hanya boleh tercatat sekali. Untuk menambah barang pada DO yang sudah ada, pakai **Ubah**. DO yang barangnya sudah diambil tidak bisa diubah atau dihapus sebelum surat jalannya dibatalkan.

### Non Inventory dan surat jalan
Kolom: umur (hari belum diambil), tanggal datang, DO, kode, nama, qty, PO, divisi, PR creator, manager divisi, kontak, status.

- **Kontak** diambil dari Master Data: nomor PR creator, jika kosong nomor manager divisi.
- **Follow up** membuka pesan WhatsApp yang bisa diedit sebelum dikirim. Jika memilih satu divisi di filter, muncul tombol **Follow up divisi** yang mengirim daftar semua barang divisi itu yang belum diambil.
- **Centang** barang yang akan diambil (bisa dari DO berbeda), klik **Buat Surat Jalan**, isi tanggal, tujuan, dan pengambil. Nomor otomatis berurutan per bulan, contoh `SJ/202612/0001`. Barang berubah status menjadi Diambil dan tercatat nomor SJ-nya.
- Salah centang atau salah isi: **Batalkan** di menu Surat Jalan, barang kembali berstatus belum diambil.

### Aturan stok
Stok akhir = stok awal + barang datang (inventory) − barang keluar (BPPB). BPPB yang ditolak tidak dihitung. Jumlah di BPPB tidak boleh melebihi stok. Item BPPB terkunci setelah di-Release.

## 1. Proyek Firebase
1. **Build > Firestore Database > Create database** (`asia-southeast2`, mode production).
2. **Build > Authentication > Sign-in method > Email/Password > Enable**.
3. **Firestore Database > Rules**: ganti seluruh isi dengan `firestore.rules`, lalu **Publish**.

| Peran | Lihat | Stok Material & Master | Barang datang & SJK | Foto & lokasi bin | Setujui BPPB | Ganti password sendiri |
|---|---|---|---|---|---|---|
| admin | ya | ya | ya | ya | ya | ya |
| editor | ya | ya | ya | ya | ya | ya |
| fotobin | ya | tidak | tidak | ya (foto dan bin saja) | tidak | ya |
| transaksi | ya | tidak | ya (barang masuk dan SJK) | tidak | tidak | ya |
| viewer | ya | tidak | tidak | tidak | tidak | ya |

Peran diisi di Firestore, koleksi `users`, field `role`. Nilai yang dikenali: `admin`, `editor`, `fotobin`, `transaksi`, `viewer`. Akun yang tidak punya dokumen di `users` tidak bisa masuk. Aturan di `firestore.rules` memegang batas akses data. Batas di layar (tombol yang disembunyikan) menyesuaikan peran, tetapi keamanannya tetap ditentukan oleh rules.

## 2. Admin pertama
1. **Authentication > Users > Add user**, salin **User UID**.
2. **Firestore Database > Start collection**: ID `users`, Document ID = UID, field `role` (string) = `admin`.
3. Pengguna lain: ulangi dengan `role` = `editor` atau `viewer`.

## 3. GitHub Pages
1. Unggah isi folder ini ke repo. **Settings > Pages > Source: GitHub Actions**.
2. Push ke `main`. Alamat: `https://<username>.github.io/<nama-repo>/`.
3. Firebase: **Authentication > Settings > Authorized domains > Add domain** `<username>.github.io`.

## 4. Memuat stok awal (sekali saja)
`site/stok-awal.js` berisi data stok perusahaan dan sudah ada di `.gitignore` agar tidak ikut ke repo publik. Cara memuatnya:

1. Di komputer, buka terminal di folder `site/`, jalankan `python -m http.server 8000`.
2. Buka `http://localhost:8000`, login sebagai admin, lalu **Stok Material > Muat stok awal** (994 baris).
3. Data tersimpan di Firestore, file tidak dipakai lagi.

Lalu isi **Master Data**: divisi dan manager (beserta WhatsApp), PR creator, petugas gudang, nama perusahaan.

## Catatan
- Setiap tabel adalah satu dokumen Firestore (batas 1 MiB). Tabel barang datang bisa sampai kira-kira 3.000 baris barang; bila mendekati, arsipkan data tahun lalu.
- Fitur lama yang tidak dibawa: tab PR/PO dengan pelacakan PO parsial, GRRN/batch PDF, serta unggah Excel ke grid.

## Pembaruan terbaru
- **Stok Material**: klik tanda ▸ pada baris untuk melihat rincian transaksi (stok awal, barang datang, keluar BPPB, saldo berjalan).
- **Foto material**: tombol Foto di Stok Material (gambar dikompres otomatis, disimpan di Firestore koleksi `foto` dan `fth`, tanpa Firebase Storage). Thumbnail muncul saat memilih barang di Item BPPB dan bisa di-zoom. **Publish ulang `firestore.rules`** agar unggah foto berjalan.
- **Surat Jalan Keluar (SJK)**: judul dokumen baru, nomor digeser dari tepi cetak, kolom TTD: Dibuat oleh = Admin Warehouse, Menyerahkan (petugas gudang), Mengetahui, Sopir, Diterima. Tombol Ubah untuk melengkapi SJK lama.
- **Approve BPPB**: tombol Approve/Reject untuk admin dan email yang diisi di Master Data > "Email yang boleh Approve BPPB".
- **Barang Datang**: paste dari Excel beberapa kolom (kode, nama, satuan, jenis, qty, PO, divisi, PR) mulai dari sel yang dipilih.
- **Dashboard**: kartu stok, transit, tren 30 hari, komposisi stok per kategori, saran pengelolaan, aksi cepat.

## Pembaruan 10 Des
- Register BPPB dan Cetak BPPB menjadi **Register/Cetak SJK Inventory** dengan format sama seperti SJK non inventory (nomor SJK, Admin Warehouse, Menyerahkan, Mengetahui, Sopir, Diterima). Nomor BPPB tetap tersimpan sebagai Ref. BPPB.
- Tombol Approve/Reject: semua akun editor bisa approve; batasi lewat Master Data > "Batasi approve ke email tertentu" bila perlu. Juga ada di halaman Cetak.
- Barang Datang: kolom No. GR bisa diisi langsung per baris atau sekaligus per DO; filter Belum GR.
- Dashboard: tabel "Material belum di-GR".

## 11 Des
- Tombol "Muat stok awal" disembunyikan (hanya muncul jika Stok Material kosong) karena klik berulang menggandakan stok.
- Tombol merah "Bersihkan N baris dobel" muncul otomatis di Stok Material bila ada baris dobel (nama, store, bin sama; belum ada transaksi). Baris asli dipertahankan.

## Pembaruan peran & lokasi bin
- Peran **fotobin**: hanya bisa mengunggah foto dan mengubah Store/Bin di Stok Material. Stok, kode, dan min stok tidak bisa diubah. Lokasi bin disimpan di koleksi `tbl/loc` dan digabung saat ditampilkan.
- Peran **transaksi**: bisa menambah dan mengubah Barang Datang, Non Inventory, dan SJK Inventory. Tidak bisa mengubah Stok Material atau Master Data. Barang baru yang kodenya belum ada di Stok Material harus ditambahkan admin atau editor dulu.
- **Ganti kata sandi**: tombol di menu Akun. Masukkan kata sandi lama, lalu kata sandi baru.
- **Publish ulang `firestore.rules`** agar peran baru berlaku.
