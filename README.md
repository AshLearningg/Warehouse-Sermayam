# Warehouse Management System Sermayam

Paket file aplikasi web siap upload ke repository / hosting:
- `index.html`: struktur halaman, styling, dan urutan pemuatan script SDK Firebase, `firebase-config.js`, `stok-awal.js`, dan `app.js`.
- `firebase-config.js`: konfigurasi proyek `warehouse-sermayam` termasuk `databaseURL` Realtime Database (`asia-southeast1`) dan `dbPath`.
- `stok-awal.js`: placeholder data stok awal (`window.STOK_AWAL`).
- `app.js`: logika aplikasi, validasi sintaks bersih, penyimpanan `localStorage`, dan sinkronisasi Firebase Realtime Database.
