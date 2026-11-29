const f = {r:'all', s:'', m:''};
let pg = 1;
const PER = 8;

function inRange(d) {
  if (f.r === 'all') return true;
  const age = Date.now() - new Date(d).getTime();
  return f.r === 'today' ? new Date(d).toDateString() === new Date().toDateString() : age <= f.r * 86400000;
}

function render() {
  $('#view').innerHTML = head('Riwayat Akses', 'Lihat semua aktivitas akses pada sistem', `
    <div class="tools" style="margin:0">
      <select id="fM"><option value="">Semua metode</option><option>RFID</option><option>PIN</option><option>REMOTE</option></select>
      <select id="fS"><option value="">Semua status</option><option value="berhasil">Berhasil</option><option value="ditolak">Ditolak</option></select>
      <select id="fR"><option value="all">Rentang Tanggal</option><option value="today">Hari ini</option><option value="7">7 hari terakhir</option><option value="30">30 hari terakhir</option></select>
    </div>`) + '<div class="card"><div id="tbl"></div></div>';
  $('#fM').value = f.m; $('#fS').value = f.s; $('#fR').value = f.r;
  $('#fM').onchange = e => { f.m = e.target.value; pg = 1; draw(); };
  $('#fS').onchange = e => { f.s = e.target.value; pg = 1; draw(); };
  $('#fR').onchange = e => { f.r = e.target.value; pg = 1; draw(); };
  draw();
}

function draw() {
  const rows = S.logs.filter(l => (!f.s || l.status_akses === f.s) && (!f.m || l.metode_akses === f.m) && inRange(l.waktu_akses));
  const pages = Math.max(1, Math.ceil(rows.length / PER)); if (pg > pages) pg = pages;
  const off = (pg - 1) * PER;
  $('#tbl').innerHTML = rows.length ? `<div class="wrap"><table class="tbl"><tr><th>No</th><th>Nama Pengguna</th><th>Metode</th><th>Status</th><th>Waktu</th><th>Aksi</th></tr>
    ${rows.slice(off, off + PER).map((l, i) => `<tr><td>${off + i + 1}</td><td>${esc(l.nama)}</td><td><b style="color:var(--blue2)">${l.metode_akses}</b></td>
      <td>${l.status_akses === 'berhasil' ? chip(ic('check') + ' Berhasil', 'ok') : chip(ic('x') + ' Ditolak', 'bad')}</td>
      <td>${fmt(l.waktu_akses)}</td><td><button class="icon-btn" data-i="${off + i}" aria-label="Lihat detail">${ic('eye')}</button></td></tr>`).join('')}</table></div>${pager(rows.length, pg, PER)}`
    : '<div class="empty">Tidak ada catatan yang cocok dengan filter.</div>';
  bindPager(p => { pg = p; draw(); });
  document.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const l = rows[b.dataset.i];
    ask('Detail Akses', `<dl class="kv"><dt>Pengguna</dt><dd>${esc(l.nama)}</dd><dt>Metode</dt><dd>${l.metode_akses}</dd>
      <dt>Hasil</dt><dd>${l.status_akses === 'berhasil' ? chip('Berhasil', 'ok') : chip('Ditolak', 'bad')}</dd>
      <dt>Waktu</dt><dd>${fmt(l.waktu_akses)}</dd><dt>Perangkat</dt><dd>${esc(S.device.nama_device)}</dd></dl>`, null);
  });
}
ready(render);
