# Kontrak API (frontend <-> backend)

Base URL (default): http://localhost/sss-api
Semua respons JSON. Aktifkan CORS di Laravel agar frontend (Live Server, port 5500) boleh memanggil.

## GET (dibaca dashboard)
| Endpoint | Isi respons |
|---|---|
| GET /users | [{id_user, nama, email, role:"admin"|"user", status:1|0, punya_pin:true|false}] |
| GET /rfid-cards | [{id_card, id_user, rfid_uid, status:"active"|"revoked"}] |
| GET /access-logs | [{id_log, id_user, nama, metode_akses:"RFID"|"PIN"|"REMOTE", status_akses:"berhasil"|"ditolak", waktu_akses:"2026-06-14T14:32:00Z"}] urut terbaru dulu |
| GET /device/status | {nama_device, kode_device, lokasi, status:"online"|"offline", status_pintu:"terbuka"|"tertutup", status_kunci:"terkunci"|"terbuka", status_getaran:0|1} |
| GET /device/history | [{waktu, teks, tipe:"ok"|"info"|"bad"|"warn"}] (opsional) |
| GET /security/alerts | [{id_alert, jenis_alert:"TAMPER"|"AKSES_DITOLAK"|"PINTU_LAMA"|"INFO", deskripsi, waktu_alert, dibaca:0|1}] |

Catatan: "nama" di access-logs diambil dari join ke tabel users ("Tidak Dikenal" jika id_user kosong).

## Aksi dari dashboard
| Endpoint | Body |
|---|---|
| POST /users | {nama, email, role, status} |
| PUT /users/{id} | {nama, email, role, status} |
| DELETE /users/{id} | - |
| PUT /users/{id}/pin | {pin} (backend menyimpan hash) |
| POST /rfid-cards | {rfid_uid, id_user} |
| PUT /rfid-cards/{id} | {status:"active"|"revoked"} |
| POST /device/commands | {perintah:"UNLOCK"} |
| PUT /security/alerts/{id} | {dibaca:1} |
| PUT /security/alerts/read-all | - |

## Dipakai ESP32 (bukan dashboard)
POST /access/verify, POST /device/status, POST /security/alerts, GET /device/commands/pending
