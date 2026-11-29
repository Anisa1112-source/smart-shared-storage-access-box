let pg = 1;
const PER = 6;

function render() {
  const opts = S.users.filter(u => u.status).map(u => `<option value="${u.id_user}">${esc(u.nama)}</option>`).join('');
  const off = (pg - 1) * PER;
  $('#view').innerHTML = head('RFID & PIN', 'Kelola kartu RFID dan PIN pengguna',
    `<button class="btn" id="setPin">${ic('lock')}Atur PIN</button> <button class="btn primary" id="addCard">${ic('plus')}Daftarkan Kartu</button>`) + `
  <div class="card">${S.cards.length ? `<div class="wrap"><table class="tbl"><tr><th>No</th><th>UID Kartu</th><th>Pemilik</th><th>PIN</th><th>Status</th><th>Aksi</th></tr>
  ${S.cards.slice(off, off + PER).map((c, i) => { const u = S.users.find(x => x.id_user == c.id_user);
    return `<tr><td>${off + i + 1}</td><td class="mono">${esc(c.rfid_uid)}</td><td>${esc(userName(c.id_user))}</td>
    <td>${u && u.punya_pin ? chip('Terpasang', 'ok') : chip('Belum', 'mute')}</td>
    <td>${c.status === 'active' ? chip('Aktif', 'ok') : chip('Dicabut', 'bad')}</td>
    <td><button class="btn sm" data-toggle="${c.id_card}">${c.status === 'active' ? 'Cabut akses' : 'Aktifkan lagi'}</button></td></tr>`; }).join('')}
  </table></div>${pager(S.cards.length, pg, PER)}` : '<div class="empty">Belum ada kartu terdaftar.</div>'}
  <p class="note">PIN tidak pernah ditampilkan. Backend menyimpannya sebagai hash di kolom pin_hash.</p></div>`;
  bindPager(p => { pg = p; render(); });

  $('#addCard').onclick = () => ask('Daftarkan Kartu',
    `<label>UID kartu<input name="rfid_uid" required placeholder="A3:4F:91:0C" pattern="[0-9A-Fa-f:]{8,}"></label>
     <label>Pemilik<select name="id_user">${opts}</select></label>`,
    async d => {
      S.cards.push({id_card:Date.now(), id_user:+d.id_user, rfid_uid:d.rfid_uid.toUpperCase(), status:'active'}); save();
      try { await call('POST', '/rfid-cards', d); toast('Kartu terdaftar'); } catch (e) { toast(e.message); } ready(render);
    });

  $('#setPin').onclick = () => ask('Atur PIN',
    `<label>Pemilik<select name="id_user">${opts}</select></label>
     <label>PIN baru (4-6 angka)<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,6}" required></label>`,
    async d => {
      const u = S.users.find(x => x.id_user == d.id_user); u.punya_pin = true; save();
      try { await call('PUT', '/users/' + d.id_user + '/pin', {pin:d.pin}); toast('PIN diperbarui'); } catch (e) { toast(e.message); } ready(render);
    });

  document.querySelectorAll('[data-toggle]').forEach(b => b.onclick = async () => {
    const c = S.cards.find(x => x.id_card == b.dataset.toggle);
    c.status = c.status === 'active' ? 'revoked' : 'active'; save();
    try { await call('PUT', '/rfid-cards/' + c.id_card, {status:c.status}); toast(c.status === 'active' ? 'Kartu diaktifkan' : 'Akses kartu dicabut'); } catch (e) { toast(e.message); }
    ready(render);
  });
}
ready(render);
