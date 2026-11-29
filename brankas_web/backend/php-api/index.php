<?php
/* API sementara (PHP + PDO) untuk database brankas_db.
   Mengikuti kontrak di docs/API.md sehingga website bisa langsung tersambung. */
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function out($d, $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function body() { return json_decode(file_get_contents('php://input'), true) ?: []; }
function q($sql, $p = []) { global $pdo; $s = $pdo->prepare($sql); $s->execute($p); return $s; }
function iso($col) { return "DATE_FORMAT($col,'%Y-%m-%dT%H:%i:%sZ')"; }
function device() {
  $d = q("SELECT * FROM devices ORDER BY id_device LIMIT 1")->fetch();
  if (!$d) out(['error' => 'Tabel devices masih kosong. Jalankan tambahan.sql'], 500);
  return $d;
}
function route($method, $re, $fn) {
  global $m, $path;
  if ($m === $method && preg_match('#^' . $re . '$#', $path, $x)) { $fn($x); exit; }
}

$c = require __DIR__ . '/config.php';
try {
  $pdo = new PDO("mysql:host={$c['host']};dbname={$c['db']};charset=utf8mb4", $c['user'], $c['pass'], [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false]);
  $pdo->exec("SET time_zone = '+00:00'");
} catch (Throwable $e) { out(['error' => 'Koneksi database gagal: ' . $e->getMessage()], 500); }

$base = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/\\');
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = substr($path, strlen($base));
$path = preg_replace('#^/index\.php#', '', $path);
$path = '/' . trim($path, '/');
$m = $_SERVER['REQUEST_METHOD'];

try {
  /* ---------- login admin ---------- */
  route('POST', '/login', function () {
    $b = body();
    $u = q("SELECT * FROM users WHERE email=? AND role='admin' AND status=1", [$b['email'] ?? ''])->fetch();
    if (!$u || !password_verify($b['password'] ?? '', $u['password'])) out(['error' => 'Email atau password salah'], 401);
    out(['token' => bin2hex(random_bytes(16)), 'nama' => $u['nama'], 'email' => $u['email']]);
  });

  /* ---------- users ---------- */
  route('GET', '/users', function () {
    out(q("SELECT id_user,nama,email,role,status,(pin_hash IS NOT NULL) AS punya_pin FROM users ORDER BY id_user")->fetchAll());
  });
  route('POST', '/users', function () {
    $b = body();
    q("INSERT INTO users(nama,email,password,role,status) VALUES(?,?,?,?,?)",
      [$b['nama'], $b['email'], password_hash('user12345', PASSWORD_DEFAULT), $b['role'] ?? 'user', (int)($b['status'] ?? 1)]);
    out(['ok' => true], 201);
  });
  route('PUT', '/users/(\d+)/pin', function ($x) {
    $b = body();
    q("UPDATE users SET pin_hash=? WHERE id_user=?", [password_hash((string)$b['pin'], PASSWORD_DEFAULT), $x[1]]);
    out(['ok' => true]);
  });
  route('PUT', '/users/(\d+)', function ($x) {
    $b = body();
    q("UPDATE users SET nama=?,email=?,role=?,status=? WHERE id_user=?", [$b['nama'], $b['email'], $b['role'], (int)$b['status'], $x[1]]);
    out(['ok' => true]);
  });
  route('DELETE', '/users/(\d+)', function ($x) {
    q("DELETE FROM rfid_cards WHERE id_user=?", [$x[1]]);
    q("DELETE FROM access_schedules WHERE id_user=?", [$x[1]]);
    q("DELETE FROM users WHERE id_user=?", [$x[1]]);   // access_logs.id_user otomatis jadi NULL
    out(['ok' => true]);
  });

  /* ---------- kartu RFID ---------- */
  route('GET', '/rfid-cards', function () { out(q("SELECT id_card,id_user,rfid_uid,status FROM rfid_cards ORDER BY id_card")->fetchAll()); });
  route('POST', '/rfid-cards', function () {
    $b = body();
    q("INSERT INTO rfid_cards(id_user,rfid_uid) VALUES(?,?)", [(int)$b['id_user'], strtoupper($b['rfid_uid'])]);
    out(['ok' => true], 201);
  });
  route('PUT', '/rfid-cards/(\d+)', function ($x) {
    $b = body();
    q("UPDATE rfid_cards SET status=? WHERE id_card=?", [$b['status'], $x[1]]);
    out(['ok' => true]);
  });

  /* ---------- riwayat akses ---------- */
  route('GET', '/access-logs', function () {
    out(q("SELECT l.id_log,l.id_user,COALESCE(u.nama,'Tidak Dikenal') AS nama,l.metode_akses,l.status_akses," . iso('l.waktu_akses') . " AS waktu_akses
           FROM access_logs l LEFT JOIN users u ON u.id_user=l.id_user ORDER BY l.waktu_akses DESC, l.id_log DESC LIMIT 500")->fetchAll());
  });

  /* ---------- perangkat ---------- */
  route('GET', '/device/status', function () {
    $d = device();
    $s = q("SELECT status_pintu,status_kunci,status_getaran FROM device_status WHERE id_device=? ORDER BY id_status DESC LIMIT 1", [$d['id_device']])->fetch()
      ?: ['status_pintu' => 'tertutup', 'status_kunci' => 'terkunci', 'status_getaran' => 0];
    $s['status_getaran'] = (int)$s['status_getaran'];
    out(array_merge(['nama_device' => $d['nama_device'], 'kode_device' => $d['kode_device'], 'lokasi' => $d['lokasi'], 'status' => $d['status']], $s));
  });
  route('POST', '/device/status', function () {          // dipanggil ESP32
    $b = body(); $d = device();
    q("INSERT INTO device_status(id_device,status_pintu,status_kunci,status_getaran) VALUES(?,?,?,?)",
      [$d['id_device'], $b['status_pintu'], $b['status_kunci'], (int)($b['status_getaran'] ?? 0)]);
    q("UPDATE devices SET status='online' WHERE id_device=?", [$d['id_device']]);
    out(['ok' => true], 201);
  });
  route('GET', '/device/history', function () {
    $r = q("SELECT status_pintu,status_kunci,status_getaran," . iso('waktu_update') . " AS waktu FROM device_status ORDER BY id_status DESC LIMIT 10")->fetchAll();
    out(array_map(fn($x) => ['waktu' => $x['waktu'],
      'teks' => $x['status_getaran'] ? 'Getaran terdeteksi' : 'Pintu ' . $x['status_pintu'] . ', kunci ' . $x['status_kunci'],
      'tipe' => $x['status_getaran'] ? 'bad' : 'ok'], $r));
  });
  route('POST', '/device/commands', function () {         // dari dashboard
    $b = body(); $d = device();
    q("INSERT INTO device_commands(id_device,perintah) VALUES(?,?)", [$d['id_device'], $b['perintah'] ?? 'UNLOCK']);
    $adm = q("SELECT id_user FROM users WHERE role='admin' ORDER BY id_user LIMIT 1")->fetch();
    q("INSERT INTO access_logs(id_user,id_device,metode_akses,status_akses) VALUES(?,?,'REMOTE','berhasil')", [$adm['id_user'] ?? null, $d['id_device']]);
    out(['ok' => true], 201);
  });
  route('GET', '/device/commands/pending', function () {   // diambil ESP32
    $r = q("SELECT id_command,perintah FROM device_commands WHERE status='pending' ORDER BY id_command")->fetchAll();
    if ($r) q("UPDATE device_commands SET status='done' WHERE status='pending'");
    out($r);
  });

  /* ---------- peringatan ---------- */
  route('GET', '/security/alerts', function () {
    out(q("SELECT id_alert,jenis_alert,deskripsi," . iso('waktu_alert') . " AS waktu_alert,dibaca FROM security_alerts ORDER BY waktu_alert DESC, id_alert DESC LIMIT 200")->fetchAll());
  });
  route('POST', '/security/alerts', function () {          // dari ESP32
    $b = body(); $d = device();
    q("INSERT INTO security_alerts(id_device,jenis_alert,deskripsi) VALUES(?,?,?)", [$d['id_device'], $b['jenis_alert'], $b['deskripsi'] ?? '']);
    out(['ok' => true], 201);
  });
  route('PUT', '/security/alerts/read-all', function () { q("UPDATE security_alerts SET dibaca=1"); out(['ok' => true]); });
  route('PUT', '/security/alerts/(\d+)', function ($x) { q("UPDATE security_alerts SET dibaca=1 WHERE id_alert=?", [$x[1]]); out(['ok' => true]); });

  /* ---------- verifikasi akses (dipakai ESP32) ---------- */
  route('POST', '/access/verify', function () {
    $b = body(); $d = device(); $u = null; $metode = 'RFID';
    if (!empty($b['rfid_uid'])) {
      $u = q("SELECT u.* FROM rfid_cards c JOIN users u ON u.id_user=c.id_user WHERE c.rfid_uid=? AND c.status='active' AND u.status=1", [strtoupper($b['rfid_uid'])])->fetch();
    } elseif (!empty($b['pin'])) {
      $metode = 'PIN';
      foreach (q("SELECT * FROM users WHERE status=1 AND pin_hash IS NOT NULL")->fetchAll() as $x)
        if (password_verify((string)$b['pin'], $x['pin_hash'])) { $u = $x; break; }
    }
    q("INSERT INTO access_logs(id_user,id_device,metode_akses,status_akses) VALUES(?,?,?,?)",
      [$u['id_user'] ?? null, $d['id_device'], $metode, $u ? 'berhasil' : 'ditolak']);
    out(['akses' => (bool)$u, 'nama' => $u['nama'] ?? null]);
  });

  out(['error' => 'Endpoint tidak ditemukan: ' . $m . ' ' . $path], 404);
} catch (Throwable $e) { out(['error' => $e->getMessage()], 500); }
