function render() {
  const d = S.device, open = d.status_kunci === 'terbuka';
  $('#view').innerHTML = head('Monitoring Perangkat', 'Pantau kondisi perangkat secara real-time') + `
  <div class="grid mon">
    <div class="card"><h3>Status Real-Time ${d.status === 'online' ? chip(ic('wifi') + ' Terhubung', 'ok') : chip('Terputus', 'bad')}</h3>
      <div class="live">
        <div><div class="ring ${d.status_pintu === 'tertutup' ? 'ok' : 'warn'}">${ic('door')}</div><small>Pintu</small><strong>${d.status_pintu === 'tertutup' ? 'Tertutup' : 'Terbuka'}</strong></div>
        <div><div class="ring ${open ? 'warn' : 'ok'}">${ic(open ? 'unlock' : 'lock')}</div><small>Kunci</small><strong>${open ? 'Terbuka' : 'Terkunci'}</strong></div>
        <div><div class="ring ${d.status_getaran ? 'bad' : 'ok'}">${ic('wave')}</div><small>Getaran</small><strong>${d.status_getaran ? 'Terdeteksi' : 'Normal'}</strong></div>
      </div>
      <div class="sim"><small>Simulasi untuk demo. Setelah ESP32 tersambung, status ini datang dari POST /api/device/status.</small>
        <button class="btn sm" id="simDoor">Ganti status pintu</button><button class="btn sm" id="simShake">Simulasikan getaran</button><button class="btn sm" id="simOff">Online / offline</button></div>
    </div>
    <div class="card"><h3>Riwayat Status</h3>
      ${S.history.length ? `<ul class="tl">${S.history.slice(0, 7).map(h => `<li><time>${tm(h.waktu)}</time><i class="${h.tipe}"></i>${esc(h.teks)}</li>`).join('')}</ul>` : '<div class="empty">Belum ada riwayat.</div>'}
    </div>
  </div>`;

  $('#simDoor').onclick = () => {
    d.status_pintu = d.status_pintu === 'tertutup' ? 'terbuka' : 'tertutup';
    pushHist(d.status_pintu === 'terbuka' ? 'Pintu dibuka' : 'Pintu tertutup', d.status_pintu === 'terbuka' ? 'info' : 'ok'); save(); render();
  };
  $('#simShake').onclick = () => {
    d.status_getaran = 1; addAlert('TAMPER', 'Kotak diguncang secara mencurigakan'); pushHist('Getaran terdeteksi', 'bad'); save(); render(); refreshBadge();
    toast('Peringatan TAMPER dicatat');
    setTimeout(() => { d.status_getaran = 0; pushHist('Status normal', 'ok'); save(); render(); }, 3000);
  };
  $('#simOff').onclick = () => { d.status = d.status === 'online' ? 'offline' : 'online'; pushHist(d.status === 'online' ? 'Perangkat online' : 'Perangkat offline', d.status === 'online' ? 'ok' : 'warn'); save(); render(); };
}
ready(render);
setInterval(() => ready(render), 5000);   // penyegaran otomatis
