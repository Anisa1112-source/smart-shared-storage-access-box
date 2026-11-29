function render() {
  const d = S.device, ok = S.logs.filter(l => l.status_akses === 'berhasil').length, no = S.logs.length - ok;
  const open = d.status_kunci === 'terbuka';
  const items = [
    ...S.logs.slice(0, 6).map(l => l.metode_akses === 'REMOTE'
      ? {t:l.waktu_akses, k:'info', a:'Pintu dibuka dari dashboard', b:'oleh ' + l.nama}
      : {t:l.waktu_akses, k:l.status_akses === 'berhasil' ? 'ok' : 'bad',
         a:(l.status_akses === 'berhasil' ? 'Akses berhasil via ' : 'Akses ditolak via ') + l.metode_akses, b:'oleh ' + l.nama}),
    ...S.alerts.slice(0, 3).map(a => ({t:a.waktu_alert, k:'warn', a:a.jenis_alert === 'TAMPER' ? 'Getaran terdeteksi' : a.deskripsi, b:'pada perangkat ' + S.device.nama_device}))
  ].sort((x, y) => new Date(y.t) - new Date(x.t)).slice(0, 5);

  $('#view').innerHTML = head('Dashboard', 'Selamat datang, ' + esc((S.admin || {}).nama || 'Admin') + '!') + `
  <div class="stats">
    <div class="stat blue"><div class="bub">${ic('users')}</div><div><span>Total Pengguna</span><strong>${S.users.length}</strong></div></div>
    <div class="stat green"><div class="bub">${ic('check')}</div><div><span>Akses Berhasil</span><strong>${ok}</strong></div></div>
    <div class="stat red"><div class="bub">${ic('x')}</div><div><span>Akses Ditolak</span><strong>${no}</strong></div></div>
    <div class="stat vio"><div class="bub">${ic('monitor')}</div><div><span>Perangkat Online</span><strong>${d.status === 'online' ? 1 : 0} / 1</strong></div></div>
  </div>
  <div class="grid dash">
    <div class="card"><h3>Status Perangkat ${d.status === 'online' ? chip('Online', 'ok') : chip('Offline', 'bad')}</h3>
      <div class="dev">
        <div class="dev-img"><img src="assets/images/box.svg" alt="Kotak penyimpanan"><span class="tick ${open || d.status_pintu === 'terbuka' ? 'open' : ''}">${ic(open ? 'unlock' : 'check')}</span></div>
        <div>
          <div class="srow">${ic('door')}<div><small>Status Pintu</small><b class="good">${d.status_pintu === 'tertutup' ? 'Tertutup' : 'Terbuka'}</b></div></div>
          <div class="srow">${ic(open ? 'unlock' : 'lock')}<div><small>Status Kunci</small><b class="good">${open ? 'Terbuka' : 'Terkunci'}</b></div></div>
          <div class="srow">${ic('wave')}<div><small>Sensor Getaran</small><b class="${d.status_getaran ? 'bad' : 'good'}">${d.status_getaran ? 'Terdeteksi' : 'Normal'}</b></div></div>
          <button class="btn primary" id="btnUnlock" ${open ? 'disabled' : ''}>${ic('unlock')}Buka kunci dari jarak jauh</button>
        </div>
      </div></div>
    <div class="card"><h3>Aktivitas Terbaru <a href="access-logs.html">Lihat Semua</a></h3>
      <ul class="feed">${items.map(i => `<li><span class="fi ${i.k}">${ic(i.k === 'ok' ? 'check' : i.k === 'bad' ? 'x' : i.k === 'warn' ? 'warn' : 'info')}</span>
        <div><b>${esc(i.a)}</b><small>${esc(i.b)}</small></div><time>${tm(i.t)}</time></li>`).join('')}</ul></div>
  </div>`;
  $('#btnUnlock').onclick = unlock;
}

async function unlock() {
  if (USE_API) {   // status asli diubah ESP32; website hanya mengirim perintah
    try { await call('POST', '/device/commands', {perintah:'UNLOCK'}); toast('Perintah buka kunci dikirim ke perangkat'); }
    catch (e) { toast('Gagal mengirim perintah: ' + e.message); }
    ready(render); return;
  }
  S.device.status_kunci = 'terbuka'; S.device.unlockAt = Date.now();
  S.logs.unshift({id_log:Date.now(), id_user:1, nama:'Admin', metode_akses:'REMOTE', status_akses:'berhasil', waktu_akses:new Date().toISOString()});
  pushHist('Kunci dibuka dari dashboard', 'info'); save();
  toast('Perintah buka kunci dikirim');
  render();
  setTimeout(() => { relock(); render(); }, 6100);
}
ready(render);
