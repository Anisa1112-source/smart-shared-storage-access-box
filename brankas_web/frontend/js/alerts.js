let pg = 1;
const PER = 8;
const KIND = {TAMPER:['warn','warn','Getaran Terdeteksi'], AKSES_DITOLAK:['bad','warn','Akses Tidak Sah'], PINTU_LAMA:['warn','door','Pintu Terbuka Lama'], INFO:['info','info','Info']};

function render() {
  const off = (pg - 1) * PER;
  $('#view').innerHTML = head('Notifikasi Keamanan', 'Peringatan dan notifikasi dari sistem',
    `<button class="btn" id="readAll">${ic('check')}Tandai Semua Dibaca</button>`) + `
  <div class="card">${S.alerts.length ? `<div class="wrap"><table class="tbl"><tr><th>No</th><th>Jenis Alert</th><th>Deskripsi</th><th>Waktu</th><th>Status</th></tr>
  ${S.alerts.slice(off, off + PER).map((a, i) => { const k = KIND[a.jenis_alert] || KIND.INFO;
    return `<tr class="click" data-id="${a.id_alert}"><td>${off + i + 1}</td>
    <td><span class="chip ${k[0]}">${ic(k[1])} ${k[2]}</span></td><td>${esc(a.deskripsi)}</td><td>${fmt(a.waktu_alert)}</td>
    <td>${a.dibaca ? chip('Dibaca', 'ok') : chip('Baru', 'bad')}</td></tr>`; }).join('')}</table></div>${pager(S.alerts.length, pg, PER)}
  <p class="note">Klik baris untuk menandai satu notifikasi sebagai dibaca.</p>`
    : '<div class="empty">Belum ada peringatan. Semua aman.</div>'}</div>`;
  bindPager(p => { pg = p; render(); });

  $('#readAll').onclick = async () => {
    S.alerts.forEach(a => a.dibaca = 1); save();
    try { await call('PUT', '/security/alerts/read-all'); } catch (e) { toast(e.message); }
    render(); refreshBadge();
  };
  document.querySelectorAll('tr[data-id]').forEach(r => r.onclick = async () => {
    const a = S.alerts.find(x => x.id_alert == r.dataset.id); if (a.dibaca) return;
    a.dibaca = 1; save();
    try { await call('PUT', '/security/alerts/' + a.id_alert, {dibaca:1}); } catch (e) { toast(e.message); }
    render(); refreshBadge();
  });
}
ready(render);
