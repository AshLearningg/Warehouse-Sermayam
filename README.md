# Warehouse Management System Sermayam

Paket file aplikasi web siap upload ke repository / hosting:
- `index.html`: struktur halaman, styling, dan urutan pemuatan script SDK Firebase, `firebase-config.js`, `stok-awal.js`, dan `app.js`.
- `firebase-config.js`: konfigurasi proyek `warehouse-sermayam` termasuk `databaseURL` Realtime Database (`asia-southeast1`) dan `dbPath`.
- `stok-awal.js`: placeholder data stok awal (`window.STOK_AWAL`).
- `app.js`: logika aplikasi, validasi sintaks bersih, penyimpanan `localStorage`, dan sinkronisasi Firebase Realtime Database.

## Login dan hak akses editor
- Login memakai Firebase Authentication (Email/Password). Semua orang yang punya akun bisa melihat data; hanya email yang ada di daftar `editors` yang bisa mengubah data.
- Aturan keamanan ada di `database.rules.json` (tempel di Realtime Database > Rules > Publish). Aturan ini yang menjaga data, bukan hanya tampilan app.
- Editor pertama dimasukkan lewat konsol: Realtime Database > Data > tambah `editors` > `emailanda@gmail,com` = `true` (titik di email diganti koma). Setelah itu editor lain ditambah dari tab **Akses Editor** di app.
- Akun baru wajib memverifikasi email (link dikirim Firebase) sebelum bisa menjadi editor.
