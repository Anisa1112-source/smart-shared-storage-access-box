function render() {
  const a = S.admin || {nama:'Admin', email:'admin@box.id'}, d = S.device;
  $('#view').innerHTML = head('Pengaturan', 'Profil admin, perangkat, dan sumber data') + `
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
    <form class="card" id="fProfil"><h3>Profil Admin</h3>
      <label>Nama<input name="nama" required value="${esc(a.nama)}"></label>
      <label>Email<input name="email" type="email" required value="${esc(a.email)}"></label>
      <button class="btn primary">Simpan profil</button></form>
    <form class="card" id="fDev"><h3>Perangkat</h3>
      <label>Nama perangkat<input name="nama_device" required value="${esc(d.nama_device)}"></label>
      <label>Kode perangkat<input name="kode_device" required value="${esc(d.kode_device)}"></label>
      <label>Lokasi<input name="lokasi" value="${esc(d.lokasi)}"></label>
      <button class="btn primary">Simpan perangkat</button></form>
    <form class="card" id="fApi"><h3>Sumber Data</h3>
      <label>Sumber<select name="useApi"><option value="0" ${!CFG.useApi ? 'selected' : ''}>Data contoh (tanpa backend)</option><option value="1" ${CFG.useApi ? 'selected' : ''}>REST API backend</option></select></label>
      <label>Alamat API<input name="api" value="${esc(CFG.api)}" placeholder="http://localhost/sss-api"></label>
      <div class="row" style="justify-content:flex-start"><button class="btn primary">Simpan</button><button type="button" class="btn" id="test">Uji koneksi</button></div>
      <p class="note">Hapus semua data contoh yang sudah diubah: <a href="#" id="reset" style="color:var(--bad)">reset data contoh</a></p></form>
  </div>`;

  $('#fProfil').onsubmit = e => { e.preventDefault(); S.admin = Object.fromEntries(new FormData(e.target)); save(); toast('Profil disimpan'); };
  $('#fDev').onsubmit = e => { e.preventDefault(); Object.assign(S.device, Object.fromEntries(new FormData(e.target))); save(); toast('Perangkat disimpan'); };
  $('#fApi').onsubmit = e => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.target));
    localStorage.setItem('sss_cfg', JSON.stringify({useApi:v.useApi === '1', api:v.api.replace(/\/$/, '')}));
    toast('Tersimpan. Memuat ulang...'); setTimeout(() => location.reload(), 700);
  };
  $('#test').onclick = async () => {
    const url = $('#fApi [name=api]').value.replace(/\/$/, '') + '/device/status';
    try { const r = await fetch(url); toast(r.ok ? 'Koneksi berhasil' : 'API menjawab dengan kode ' + r.status); }
    catch (e) { toast('Tidak bisa terhubung. Cek alamat API dan CORS.'); }
  };
  $('#reset').onclick = e => { e.preventDefault(); localStorage.removeItem(KEY); toast('Data contoh direset'); setTimeout(() => location.reload(), 600); };
}
ready(render);
