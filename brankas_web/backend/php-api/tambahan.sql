-- Jalankan SEKALI di phpMyAdmin: pilih database brankas_db > tab SQL > Go
-- Isinya hanya TAMBAHAN. Tabel yang sudah dibuat temanmu tidak dihapus atau diubah strukturnya, kecuali satu kolom baru.

-- 1) kolom "dibaca" untuk notifikasi (dipakai halaman Notifikasi)
ALTER TABLE security_alerts ADD COLUMN dibaca TINYINT(1) NOT NULL DEFAULT 0;

-- 2) tabel perintah dari website ke ESP32 (buka kunci jarak jauh)
CREATE TABLE device_commands (
  id_command INT AUTO_INCREMENT PRIMARY KEY,
  id_device INT NOT NULL,
  perintah ENUM('UNLOCK','SYNC_USERS') NOT NULL,
  status ENUM('pending','done') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_device) REFERENCES devices(id_device)
);

-- 3) data awal: 1 perangkat + 1 admin (login: admin@box.id / admin123)
INSERT INTO devices (nama_device, kode_device, lokasi, status) VALUES ('Kotak A01', 'BOX-A01', 'Lab IoT UPN Yogyakarta', 'online');
INSERT INTO device_status (id_device, status_pintu, status_kunci, status_getaran) VALUES (1, 'tertutup', 'terkunci', 0);
INSERT INTO users (nama, email, password, role, status) VALUES ('Admin', 'admin@box.id', '$2y$10$1ME6arvcUej1qFFjen4fueGiSqI9OA1OKo38edAXWsVa33JwFqQYm', 'admin', 1);
