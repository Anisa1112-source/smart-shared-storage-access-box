if (sessionStorage.getItem('admin')) location.replace('dashboard.html');

const cfg = Object.assign({useApi:false, api:'http://localhost/sss-api'}, JSON.parse(localStorage.getItem('sss_cfg') || '{}'));

document.getElementById('eye').onclick = () => {
  const p = document.getElementById('lPass');
  p.type = p.type === 'password' ? 'text' : 'password';
};

document.getElementById('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = document.getElementById('lEmail').value.trim();
  const password = document.getElementById('lPass').value;
  const err = document.getElementById('lErr');
  err.textContent = '';
  let ok = false;
  if (cfg.useApi) {   // login asli lewat backend: POST /login
    try {
      const r = await fetch(cfg.api + '/login', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email, password})});
      ok = r.ok;
      if (!ok) err.textContent = 'Email atau password salah.';
    } catch (x) { err.textContent = 'Tidak bisa terhubung ke API. Cek Apache dan alamat API.'; return; }
  } else {          // mode data contoh (demo)
    ok = email === 'admin@box.id' && password === 'admin123';
    if (!ok) err.textContent = 'Email atau password salah.';
  }
  if (ok) { sessionStorage.setItem('admin', '1'); location.href = 'dashboard.html'; }
});
