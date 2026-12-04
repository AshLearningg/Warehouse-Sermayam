# Warehouse Management System Sermayam (v6.5)

Struktur project multi-file untuk di-upload ke GitHub dan disinkronkan dengan **Firebase Realtime Database**:

- `index.html` — Halaman utama aplikasi WMS Sermayam (termasuk kolom dan filter berdasarkan **PT** di tab **PR & PO**).
- `app.js` — Logika aplikasi, import/paste Excel, cetak GRRN/BPPB/SJK, reminder WhatsApp, serta sinkronisasi otomatis ke Firebase Realtime Database (`localStorage` tetap aktif sebagai cache lokal).
- `firebase-config.js` — Template konfigurasi Firebase (`window.FIREBASE_CONFIG`).

## Langkah Setup GitHub + Firebase
1. Buat project di **Firebase Console**, lalu aktifkan **Realtime Database** (pastikan `databaseURL` terisi).
2. Edit `firebase-config.js` dengan kredensial project Firebase Anda.
3. Upload semua file (`index.html`, `app.js`, `firebase-config.js`, `README.md`) ke repository GitHub, lalu aktifkan **GitHub Pages** bila ingin diakses langsung via URL GitHub.
