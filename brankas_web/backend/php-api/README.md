# API PHP sementara untuk brankas_db

1. Salin folder ini ke C:\xampp\htdocs\sss-api  (jadi ada C:\xampp\htdocs\sss-api\index.php)
2. XAMPP: nyalakan Apache dan MySQL.
3. phpMyAdmin > brankas_db > tab SQL > tempel isi tambahan.sql > Go (cukup sekali).
4. Tes di browser: http://localhost/sss-api/device/status  (harus keluar JSON)
5. Website: Pengaturan > Sumber Data > REST API > alamat http://localhost/sss-api > Simpan.

Jika password MySQL kamu bukan kosong, ubah config.php.
Catatan: API ini belum memakai token, hanya untuk pengembangan lokal.
