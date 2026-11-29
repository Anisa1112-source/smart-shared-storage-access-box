/* ============================================================
   common.js - data, helper, sidebar & topbar (dipakai semua halaman)
   Sumber data diatur di halaman Pengaturan (Data contoh / REST API).
   ============================================================ */
const CFG = Object.assign({useApi:false, api:'http://localhost/sss-api'}, JSON.parse(localStorage.getItem('sss_cfg') || '{}'));
const USE_API = CFG.useApi, API = CFG.api, KEY = 'sss_data_v2';

const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ago = m => new Date(Date.now() - m * 60000).toISOString();
const pad = n => String(n).padStart(2, '0');
const MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const tm = d => { d = new Date(d); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const fmt = d => { d = new Date(d); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}, ${tm(d)}`; };
const chip = (t, k) => `<span class="chip ${k}">${t}</span>`;

/* ---------- ikon ---------- */
const IC = {
  home:'<path d="M3 11l9-8 9 8v9a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H4.5A1.5 1.5 0 0 1 3 20z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/>',
  card:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  list:'<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  monitor:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>',
  door:'<rect x="5" y="3" width="11" height="18" rx="1.5"/><path d="M16 5l4 1.5v12L16 20M12 12h.01"/>',
  wave:'<path d="M2 12h3l2-6 4 12 3-9 2 3h6"/>',
  pencil:'<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  info:'<path d="M12 11v5M12 8h.01"/>',
  warn:'<path d="M12 4l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  wifi:'<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24">${IC[n]}</svg>`;

/* ---------- data contoh (struktur sama dengan tabel database) ---------- */
function seed() {
  const names = ['Budi Santoso','Siti Aminah','Ahmad Fauzi','Dewi Lestari','Rizky Pratama','Nadia Putri','Mada Soneta','Anisa Zahida','Azzam Mujahid'];
  const users = [{id_user:1, nama:'Admin Box', email:'admin@box.id', role:'admin', status:1, punya_pin:true}];
  names.forEach((n, i) => users.push({id_user:i + 2, nama:n, email:n.toLowerCase().split(' ')[0] + '@email.com',
    role: i === 2 ? 'admin' : 'user', status: i === 5 ? 0 : 1, punya_pin: i % 3 !== 1}));
  const uids = ['A3:4F:91:0C','7B:12:CE:55','E1:9D:20:7A','5C:88:0B:F2','D4:31:6E:9A','19:AF:72:3D'];
  const cards = uids.map((u, i) => ({id_card:i + 1, id_user:[2,3,4,5,7,8][i], rfid_uid:u, status:i === 2 ? 'revoked' : 'active'}));
  const act = users.filter(u => u.status && u.id_user !== 1), logs = [];
  for (let i = 0; i < 64; i++) {
    const unk = i % 7 === 3, bad = unk || i % 11 === 5, u = act[i % act.length];
    logs.push({id_log:i + 1, id_user: unk ? null : u.id_user, nama: unk ? 'Tidak Dikenal' : u.nama,
      metode_akses: i % 3 === 1 ? 'PIN' : 'RFID', status_akses: bad ? 'ditolak' : 'berhasil', waktu_akses: ago(i * 150 + 14)});
  }
  return {
    admin:{nama:'Admin', email:'admin@box.id'}, users, cards, logs,
    device:{nama_device:'Kotak A01', kode_device:'BOX-A01', lokasi:'Lab IoT UPN Yogyakarta', status:'online',
            status_pintu:'tertutup', status_kunci:'terkunci', status_getaran:0, unlockAt:0},
    history:[{waktu:ago(14), teks:'Pintu tertutup', tipe:'ok'},{waktu:ago(39), teks:'Pintu dibuka', tipe:'info'},{waktu:ago(55), teks:'Status normal', tipe:'ok'}],
    alerts:[
      {id_alert:1, jenis_alert:'AKSES_DITOLAK', deskripsi:'Percobaan akses dengan PIN salah', waktu_alert:ago(25), dibaca:0},
      {id_alert:2, jenis_alert:'TAMPER', deskripsi:'Kotak diguncang secara mencurigakan', waktu_alert:ago(80), dibaca:0},
      {id_alert:3, jenis_alert:'INFO', deskripsi:'Pintu dibuka oleh Siti Aminah', waktu_alert:ago(95), dibaca:1}]
  };
}
let S = JSON.parse(localStorage.getItem(KEY) || 'null') || seed();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

/* ---------- lapisan API (satu-satunya tempat yang bicara ke backend) ---------- */
async function call(method, path, body) {
  if (!USE_API) return null;
  const r = await fetch(API + path, {method, headers:{'Content-Type':'application/json','Accept':'application/json'},
    body: body ? JSON.stringify(body) : undefined});
  if (!r.ok) throw new Error('API ' + r.status);
  return r.status === 204 ? null : r.json();
}
async function loadAll() {
  if (!USE_API) return;
  try {
    const [u, c, l, d, a] = await Promise.all([call('GET','/users'), call('GET','/rfid-cards'),
      call('GET','/access-logs'), call('GET','/device/status'), call('GET','/security/alerts')]);
    Object.assign(S, {users:u, cards:c, logs:l, device:d, alerts:a});
    try { S.history = await call('GET','/device/history'); } catch (e) {}
  } catch (e) { toast('Gagal terhubung ke API: ' + e.message); }
}

/* ---------- helper ---------- */
const userName = id => (S.users.find(u => u.id_user == id) || {}).nama || 'Tidak Dikenal';
const head = (t, s, act = '') => `<div class="head"><div><h1>${t}</h1><p>${s}</p></div><div>${act}</div></div>`;
function toast(t) {
  const e = $('#toast'); e.textContent = t; e.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2400);
}
function ask(title, body, onOk, okText = 'Simpan') {
  const f = $('#dlgForm');
  f.innerHTML = `<h3>${title}</h3>${body}<div class="row"><button class="btn" value="x" formnovalidate>${onOk ? 'Batal' : 'Tutup'}</button>${onOk ? `<button class="btn primary" value="ok">${okText}</button>` : ''}</div>`;
  f.onsubmit = e => { if (e.submitter.value === 'ok') onOk(Object.fromEntries(new FormData(f))); };
  $('#dlg').showModal();
}
function pager(total, page, per) {
  const pages = Math.max(1, Math.ceil(total / per)), a = total ? (page - 1) * per + 1 : 0, b = Math.min(total, page * per);
  let btn = `<button data-p="${page - 1}" ${page < 2 ? 'disabled' : ''}>&lsaquo;</button>`;
  for (let i = 1; i <= pages; i++) btn += `<button data-p="${i}" class="${i === page ? 'on' : ''}">${i}</button>`;
  btn += `<button data-p="${page + 1}" ${page >= pages ? 'disabled' : ''}>&rsaquo;</button>`;
  return `<div class="pager"><span>Menampilkan ${a}–${b} dari ${total} data</span><div>${btn}</div></div>`;
}
const bindPager = fn => document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => fn(+b.dataset.p));
function pushHist(teks, tipe) { S.history.unshift({waktu:new Date().toISOString(), teks, tipe}); S.history = S.history.slice(0, 30); }
function addAlert(jenis, desk) {
  S.alerts.unshift({id_alert:Date.now(), jenis_alert:jenis, deskripsi:desk, waktu_alert:new Date().toISOString(), dibaca:0}); save();
}
function relock() {   // demo: kunci menutup otomatis 6 detik setelah dibuka
  if (USE_API) return;   // status asli datang dari ESP32
  const d = S.device;
  if (d.status_kunci === 'terbuka' && Date.now() - (d.unlockAt || 0) > 6000) { d.status_kunci = 'terkunci'; pushHist('Kunci terkunci', 'ok'); save(); }
}
function refreshBadge() { const n = S.alerts.filter(a => !a.dibaca).length; document.querySelectorAll('.nbadge').forEach(b => b.textContent = n || ''); }
function ready(fn) { loadAll().then(() => { relock(); fn(); refreshBadge(); }); }

/* ---------- sidebar + topbar otomatis ---------- */
(function shell() {
  if (!sessionStorage.getItem('admin')) { location.replace('login.html'); return; }
  const P = document.body.dataset.page;
  const nav = [['dashboard','home','Dashboard'],['users','users','Pengguna'],['rfid','card','RFID & PIN'],['access-logs','list','Riwayat Akses'],
               ['monitoring','monitor','Monitoring'],['alerts','bell','Notifikasi'],['settings','gear','Pengaturan']];
  const nm = (S.admin && S.admin.nama) || 'Admin';
  const app = document.createElement('div'); app.id = 'app';
  app.innerHTML = `<aside id="side"><div class="brand"><img src="assets/images/logo.svg" alt="">Smart Shared<br>Storage</div>
    <nav>${nav.map(([k, i, t]) => `<a href="${k}.html" class="${k === P ? 'on' : ''}">${ic(i)}${t}${k === 'alerts' ? '<b class="nbadge"></b>' : ''}</a>`).join('')}</nav>
    <button class="logout" id="logout">${ic('out')}Logout</button></aside>
    <div class="content"><div class="topbar"><button class="menu-btn" id="menu" aria-label="Menu">${ic('menu')}</button>
      <div class="top-r"><a class="bell" href="alerts.html" aria-label="Notifikasi">${ic('bell')}<b class="nbadge"></b></a>
      <div class="me"><span class="avatar">${esc(nm[0].toUpperCase())}</span>${esc(nm)}</div></div></div></div>`;
  $('.content', app).appendChild($('#view'));
  document.body.prepend(app);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="dlg"><form method="dialog" id="dlgForm"></form></dialog><div id="toast" role="status"></div>');
  $('#logout').onclick = () => { sessionStorage.removeItem('admin'); location.href = 'login.html'; };
  $('#menu').onclick = () => $('#side').classList.toggle('open');
})();
