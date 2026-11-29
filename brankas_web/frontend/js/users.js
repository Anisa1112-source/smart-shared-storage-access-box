let q = '', fr = '', pg = 1;
const PER = 5;

const form = u => `
  <label>Nama<input name="nama" required value="${esc(u?.nama)}"></label>
  <label>Email<input name="email" type="email" required value="${esc(u?.email)}"></label>
  <label>Role<select name="role"><option value="user" ${u?.role === 'user' ? 'selected' : ''}>User</option><option value="admin" ${u?.role === 'admin' ? 'selected' : ''}>Admin</option></select></label>
  <label>Status<select name="status"><option value="1" ${!u || u.status ? 'selected' : ''}>Aktif</option><option value="0" ${u && !u.status ? 'selected' : ''}>Nonaktif</option></select></label>`;

function render() {
  $('#view').innerHTML = head('Manajemen Pengguna', 'Kelola data pengguna yang memiliki hak akses',
    `<button class="btn primary" id="addUser">${ic('plus')}Tambah Pengguna</button>`) + `
  <div class="card">
    <div class="tools"><div class="search">${ic('search')}<input id="q" placeholder="Cari nama atau email..." value="${esc(q)}"></div>
      <select id="fr"><option value="">Semua</option><option value="admin">Admin</option><option value="user">User</option><option value="off">Nonaktif</option></select></div>
    <div id="tbl"></div></div>`;
  $('#fr').value = fr;
  $('#q').oninput = e => { q = e.target.value; pg = 1; draw(); };
  $('#fr').onchange = e => { fr = e.target.value; pg = 1; draw(); };
  $('#addUser').onclick = () => ask('Tambah Pengguna', form(), async d => {
    d.status = +d.status; S.users.push({id_user:Date.now(), punya_pin:false, ...d}); save();
    try { await call('POST', '/users', d); toast('Pengguna ditambahkan'); } catch (e) { toast(e.message); } ready(render);
  });
  draw();
}

function draw() {
  const k = q.toLowerCase();
  const rows = S.users.filter(u => (!k || u.nama.toLowerCase().includes(k) || u.email.toLowerCase().includes(k)) &&
    (!fr || (fr === 'off' ? !u.status : u.role === fr)));
  const pages = Math.max(1, Math.ceil(rows.length / PER)); if (pg > pages) pg = pages;
  const off = (pg - 1) * PER;
  $('#tbl').innerHTML = rows.length ? `<div class="wrap"><table class="tbl"><tr><th>No</th><th>Nama</th><th>Email</th><th>Role</th><th>Status</th><th>Aksi</th></tr>
    ${rows.slice(off, off + PER).map((u, i) => `<tr><td>${off + i + 1}</td><td><b>${esc(u.nama)}</b></td><td>${esc(u.email)}</td>
      <td>${u.role === 'admin' ? chip('Admin', 'vio') : chip('User', 'info')}</td>
      <td>${u.status ? chip('Aktif', 'ok') : chip('Nonaktif', 'mute')}</td>
      <td class="act"><button class="icon-btn" data-edit="${u.id_user}" aria-label="Ubah">${ic('pencil')}</button>
      <button class="icon-btn del" data-del="${u.id_user}" aria-label="Hapus">${ic('trash')}</button></td></tr>`).join('')}</table></div>${pager(rows.length, pg, PER)}`
    : '<div class="empty">Tidak ada pengguna yang cocok.</div>';
  bindPager(p => { pg = p; draw(); });

  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
    const u = S.users.find(x => x.id_user == b.dataset.edit);
    ask('Ubah Pengguna', form(u), async d => {
      d.status = +d.status; Object.assign(u, d); save();
      try { await call('PUT', '/users/' + u.id_user, d); toast('Perubahan disimpan'); } catch (e) { toast(e.message); } ready(render);
    });
  });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const u = S.users.find(x => x.id_user == b.dataset.del);
    ask('Hapus ' + esc(u.nama) + '?', '<p style="margin-bottom:18px;color:var(--muted)">Kartu miliknya ikut dicabut. Riwayat akses tetap tersimpan.</p>', async () => {
      S.users = S.users.filter(x => x !== u); S.cards.forEach(c => { if (c.id_user === u.id_user) c.status = 'revoked'; }); save();
      try { await call('DELETE', '/users/' + u.id_user); toast('Pengguna dihapus'); } catch (e) { toast(e.message); } ready(render);
    }, 'Hapus');
  });
}
ready(render);
