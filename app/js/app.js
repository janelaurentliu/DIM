/* =========================================================
   Antarmuka aplikasi PT Kuda Kencana (SPA berbasis hash)
   ========================================================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let SES = null; // { type, id, role } dari sesi PHP

const ROLE_BY_KAT = { KS01: 'operasional', KS02: 'cs', KS03: 'finance', KS04: 'marketing', KS05: 'manajemen' };
const ROLE_LABEL = { klien: 'Klien', driver: 'Driver', cs: 'Customer Service', operasional: 'Tim Operasional', finance: 'Finance', marketing: 'Marketing', manajemen: 'Manajemen' };
const MENUS = {
  klien: [['katalog', 'Katalog Armada'], ['pesan', 'Buat Pesanan'], ['pesanan', 'Pesanan Saya'], ['profil', 'Profil Perusahaan']],
  driver: [['drv-tugas', 'Tugas Saya'], ['drv-klaim', 'Klaim Asuransi']],
  cs: [['cs-order', 'Manajemen Order'], ['fin-piutang', 'Tagihan & Reminder'], ['cs-klien', 'Data Klien'], ['laporan', 'Laporan']],
  operasional: [['ops-alokasi', 'Alokasi Armada & Driver'], ['ops-armada', 'Status Armada'], ['ops-driver', 'Jadwal Driver'], ['klaim', 'Klaim Asuransi'], ['laporan', 'Laporan']],
  finance: [['fin-bayar', 'Verifikasi Pembayaran'], ['fin-piutang', 'Piutang & Reminder'], ['klaim', 'Klaim Asuransi'], ['laporan', 'Laporan']],
  marketing: [['dashboard', 'Dashboard'], ['cs-klien', 'Data Klien'], ['laporan', 'Laporan']],
  manajemen: [['dashboard', 'Dashboard'], ['laporan', 'Laporan'], ['cs-order', 'Manajemen Order'], ['ops-alokasi', 'Alokasi'], ['ops-armada', 'Status Armada'], ['ops-driver', 'Jadwal Driver'], ['fin-bayar', 'Pembayaran'], ['fin-piutang', 'Piutang & Reminder'], ['klaim', 'Klaim Asuransi'], ['master', 'Master Data']]
};
const MODE_BY_ROLE = { cs: 'cs', operasional: 'ops', finance: 'fin', manajemen: 'mgr', marketing: 'view' };
const CAN_REMIND = ['finance', 'cs', 'manajemen'];

function role() {
  if (!SES || !DB.d) return null;
  if (SES.type === 'klien') return DB.get('klien', SES.id) ? 'klien' : null;
  if (SES.type === 'driver') return DB.get('driver', SES.id) ? 'driver' : null;
  const s = DB.get('staff', SES.id); return s ? ROLE_BY_KAT[s.idKategoriStaff] || 'marketing' : null;
}
function me() { return DB.get({ klien: 'klien', driver: 'driver', staff: 'staff' }[SES.type], SES.id); }
function setSession(s) { SES = s; if (!s) DB.d = null; }
function parseHash() { const h = location.hash.replace(/^#\/?/, ''); const [r, q] = h.split('?'); return { route: r, params: new URLSearchParams(q || '') }; }
function go(r) { location.hash = '#/' + r; }

/* ---------- komponen kecil ---------- */
function toast(msg, type = 'ok') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3800);
}
function badge(s) {
  const cls = { Pending: 'amber', Confirmed: 'blue', 'In-Progress': 'violet', Completed: 'green', Canceled: 'gray', Ready: 'green', Booked: 'blue', 'In Use': 'violet', Maintenance: 'red', Available: 'green', Assigned: 'blue', 'On-The-Road': 'violet', 'Menunggu Verifikasi': 'amber', Berhasil: 'green', Ditolak: 'red', Refund: 'gray', Diajukan: 'amber', Diproses: 'blue', Disetujui: 'green', Lunas: 'green', Terlambat: 'red', Segera: 'amber', 'Belum dibayar': 'gray' }[s] || 'gray';
  return `<span class="badge ${cls}">${esc(s)}</span>`;
}
/* Memanggil API lalu memuat ulang data. Mengembalikan respons bila sukses, null bila gagal.
   opt.err: elemen untuk menampilkan error validasi; opt.btn: tombol yang dinonaktifkan selama proses */
async function call(action, body, opt = {}) {
  const btn = opt.btn; if (btn) btn.disabled = true;
  try {
    const r = await api(action, body);
    if (r.errs) { if (opt.err) opt.err.innerHTML = errBox(r.errs); else toast(r.errs.join(' · '), 'err'); return null; }
    if (r.error) {
      toast(r.error, 'err');
      if (r.code === 401) { setSession(null); render(); }
      return null;
    }
    if (opt.err) opt.err.innerHTML = '';
    if (SES && opt.refresh !== false) await DB.refresh();
    return r;
  } catch (e) { toast(e.message, 'err'); return null; }
  finally { if (btn && btn.isConnected) btn.disabled = false; }
}
const submitBtn = form => form.querySelector('button:not([type=button])');
function buktiHTML(p) {
  if (!p.buktiPembayaran) return '<span class="muted">- (Cash)</span>';
  if (p.buktiPembayaran.startsWith('storage/')) return `<a href="api/bukti.php?id=${encodeURIComponent(p.idPayment)}" target="_blank" rel="noopener">Lihat bukti</a>`;
  return `<code title="Data contoh: file tidak tersedia">${esc(p.buktiPembayaran)}</code>`;
}
function buktiKlaimHTML(k) {
  if (k.buktiKejadian.startsWith('storage/')) return `<a href="api/bukti.php?klaim=${encodeURIComponent(k.idKlaim)}" target="_blank" rel="noopener">Lihat bukti</a>`;
  return `<code title="Data contoh: file tidak tersedia">${esc(k.buktiKejadian)}</code>`;
}
/* path file berisi spasi (mis. "armanda/Big Bus/1.webp") -> URL yang aman */
const fileUrl = p => p.split('/').map(encodeURIComponent).join('/');
function errBox(errs) { return errs && errs.length ? `<div class="errbox"><b>Data belum valid:</b><ul>${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''; }
function table(cols, rows, empty = 'Belum ada data') {
  if (!rows.length) return `<div class="empty">${empty}</div>`;
  return `<div class="tbl-wrap"><table><thead><tr>${cols.map(c => `<th class="${c.num ? 'num' : ''}">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td class="${c.num ? 'num' : ''}">${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function bars(rows, fmt = v => v) {
  if (!rows.length) return '<div class="empty">Belum ada data</div>';
  const max = Math.max(...rows.map(r => r.value), 1);
  return `<div class="bars">${rows.map(r => `<div class="bar-row"><div class="bar-label" title="${esc(r.label)}">${esc(r.label)}</div><div class="bar-track"><div class="bar-fill" style="width:${(r.value / max * 100).toFixed(1)}%"></div></div><div class="bar-val">${fmt(r.value)}</div></div>`).join('')}</div>`;
}
const dlg = () => $('#modal');
function openModal(title, html, wide = false) {
  dlg().classList.toggle('wide', wide);
  dlg().innerHTML = `<div class="modal-head"><h3>${title}</h3><button class="icon-btn" data-close aria-label="Tutup">✕</button></div><div class="modal-body">${html}</div>`;
  dlg().querySelector('[data-close]').onclick = closeModal;
  if (!dlg().open) dlg().showModal();
}
function closeModal() { if (dlg().open) dlg().close(); }

/* ---------- form generik dari SCHEMA ---------- */
function fieldHTML(f, v) {
  v = v ?? '';
  if (f.auto) return `<label>${f.label}<input value="${esc(v || '(otomatis)')}" disabled></label>`;
  if (f.sys) return `<label>${f.label} <small>(diatur sistem)</small><input value="${esc(v || '-')}" disabled></label>`;
  const req = f.req ? ' <span class="req">*</span>' : '';
  if (f.ref) {
    const pk = IDCFG[f.ref].pk;
    return `<label>${f.label}${req}<select name="${f.k}"><option value="">- pilih -</option>${DB.all(f.ref).map(r => `<option value="${r[pk]}" ${r[pk] === v ? 'selected' : ''}>${r[pk]} · ${esc(r[f.show])}</option>`).join('')}</select></label>`;
  }
  if (f.opts) return `<label>${f.label}${req}<select name="${f.k}">${f.opts.map(o => `<option ${o === (v || f.def) ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
  if (f.type === 'textarea') return `<label class="full">${f.label}${req}<textarea name="${f.k}" maxlength="${f.max || ''}" rows="2">${esc(v)}</textarea></label>`;
  return `<label>${f.label}${req}<input name="${f.k}" type="${f.type === 'number' ? 'number' : 'text'}" value="${esc(v)}" ${f.max ? `maxlength="${f.max}"` : ''}></label>`;
}
function formHTML(t, row, id) { return `<form class="grid-form" id="${id}" novalidate>${SCHEMA[t].fields.map(f => fieldHTML(f, row ? row[f.k] : '')).join('')}<div class="form-err full"></div><div class="actions full"><button class="btn primary">Simpan</button></div></form>`; }
function readForm(form, t) {
  const fd = new FormData(form), o = {};
  for (const f of SCHEMA[t].fields) {
    if (f.auto || f.sys) continue;
    let v = fd.get(f.k); if (v === null) continue;
    v = String(v).trim(); if (f.upper) v = v.toUpperCase();
    o[f.k] = f.type === 'number' ? (v === '' ? null : Number(v)) : (v === '' ? null : v);
  }
  return o;
}

/* Editor tabel generik (dipakai Data Klien & Master Data) */
function tableEditor(el, t, opt = {}) {
  const sc = SCHEMA[t], pk = IDCFG[t].pk;
  const q = (opt.q || '').toLowerCase();
  const rows = DB.all(t).filter(r => !q || Object.values(r).some(v => String(v ?? '').toLowerCase().includes(q)));
  const cols = sc.fields.map(f => ({ h: f.label, num: f.type === 'number', f: r => {
    const v = r[f.k];
    if (f.k.startsWith('status')) return badge(v);
    if (f.k === 'priceArmada') return rp(v);
    if (f.ref) { const x = DB.get(f.ref, v); return x ? esc(x[f.show]) : esc(v); }
    return esc(v ?? '-');
  } }));
  cols.push({ h: '', f: r => `<div class="row-act"><button class="btn sm" data-edit="${r[pk]}">Ubah</button>${opt.noDelete ? '' : `<button class="btn sm danger" data-del="${r[pk]}">Hapus</button>`}</div>` });
  el.innerHTML = `<div class="toolbar"><input class="search" placeholder="Cari…" value="${esc(opt.q || '')}"><button class="btn primary" data-add>+ Tambah ${sc.label}</button></div>${table(cols, rows)}`;
  const s = el.querySelector('.search');
  s.oninput = () => { tableEditor(el, t, { ...opt, q: s.value }); const n = el.querySelector('.search'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  el.querySelector('[data-add]').onclick = () => editRow(t, null, () => tableEditor(el, t, opt));
  el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editRow(t, b.dataset.edit, () => tableEditor(el, t, opt)));
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm(`Hapus ${b.dataset.del}?`)) return;
    if (await call('delete', { t, id: b.dataset.del }, { btn: b })) { toast('Data dihapus'); tableEditor(el, t, opt); }
  });
}
function editRow(t, id, done) {
  const row = id ? DB.get(t, id) : null;
  openModal(`${id ? 'Ubah' : 'Tambah'} ${SCHEMA[t].label}${id ? ' · ' + id : ''}`, formHTML(t, row, 'f-edit'));
  $('#f-edit').onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    const r = await call('save', { t, id, row: readForm(f, t) }, { err: f.querySelector('.form-err'), btn: submitBtn(f) });
    if (!r) return;
    closeModal();
    toast(`${SCHEMA[t].label} ${r.id} tersimpan` + (r.defaultPassword ? `. Password awal: ${r.defaultPassword}` : ''));
    done && done();
  };
}

/* =========================================================
   LOGIN
   ========================================================= */
function renderLogin() {
  const pwFields = `<label>Password <span class="req">*</span><small>(min. 8 karakter)</small><input name="password" type="password" autocomplete="new-password"></label>
    <label>Ulangi password <span class="req">*</span><input name="konfirmasi" type="password" autocomplete="new-password"></label>`;
  const regForm = formHTML('klien', null, 'f-reg').replace('<div class="form-err full">', pwFields + '<div class="form-err full">').replace('>Simpan<', '>Daftar &amp; Masuk<');
  const demoStaff = [['Manajemen', 'rina.kusuma'], ['Operasional', 'budi.santoso'], ['Customer Service', 'siti.aminah'], ['Finance', 'andi.pratama'], ['Marketing', 'dewi.lestari']];
  $('#app').innerHTML = `
  <div class="login-wrap">
    <div class="login-hero">
      <div class="logo-card"><img src="asset/icon.ico" alt="Logo PT Kuda Kencana"></div>
      <h1>PT Kuda Kencana</h1>
    </div>
    <div class="login-card">
      <div class="tabs"><button class="tab active" data-tab="klien">Klien</button><button class="tab" data-tab="staff">Staff Internal</button><button class="tab" data-tab="driver">Driver</button></div>
      <div data-pane="klien">
        <form id="f-login-k" novalidate>
          <label>Email perusahaan terdaftar<input name="email" type="email" placeholder="nama@perusahaan.co.id" autocomplete="username"></label>
          <label>Password<input name="password" type="password" autocomplete="current-password"></label>
          <div class="form-err"></div>
          <button class="btn primary block">Masuk sebagai Klien</button>
        </form>
        <details class="reg"><summary>Belum terdaftar? Daftarkan perusahaan</summary>${regForm}</details>
      </div>
      <div data-pane="staff" hidden>
        <form id="f-login-s" novalidate>
          <label>Email staff<input name="email" type="email" placeholder="nama@kudakencana.com" autocomplete="username"></label>
          <label>Password<input name="password" type="password" autocomplete="current-password"></label>
          <div class="form-err"></div>
          <button class="btn primary block">Masuk</button>
        </form>
        <p class="hint">${demoStaff.map(([d, u]) => `<a href="#" data-demo-s="${u}@kudakencana.com">${d}</a>`).join(' · ')}</p>
      </div>
      <div data-pane="driver" hidden>
        <form id="f-login-d" novalidate>
          <label>Email driver<input name="email" type="email" placeholder="nama@kudakencana.com" autocomplete="username"></label>
          <label>Password<input name="password" type="password" autocomplete="current-password"></label>
          <div class="form-err"></div>
          <button class="btn primary block">Masuk sebagai Driver</button>
        </form>
        <p class="hint">Lihat tugas dan ajukan klaim asuransi bila terjadi kecelakaan atau kejadian tak terduga.<br>Contoh: <a href="#" data-demo-d="yusuf.maulana@kudakencana.com">Yusuf Maulana</a> · <a href="#" data-demo-d="slamet.riyadi@kudakencana.com">Slamet Riyadi</a></p>
      </div>
    </div>
  </div>`;
  $$('.tab').forEach(b => b.onclick = () => { $$('.tab').forEach(x => x.classList.toggle('active', x === b)); $$('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab); });
  $$('[data-demo-k]').forEach(a => a.onclick = e => { e.preventDefault(); $('#f-login-k [name=email]').value = a.dataset.demoK; $('#f-login-k [name=password]').focus(); });
  $$('[data-demo-s]').forEach(a => a.onclick = e => { e.preventDefault(); $('#f-login-s [name=email]').value = a.dataset.demoS; $('#f-login-s [name=password]').focus(); });
  $$('[data-demo-d]').forEach(a => a.onclick = e => { e.preventDefault(); $('#f-login-d [name=email]').value = a.dataset.demoD; $('#f-login-d [name=password]').focus(); });
  const afterLogin = async (r) => { setSession(r.user); await DB.refresh(); history.replaceState(null, '', '#/' + MENUS[r.user.role][0][0]); render(); };
  for (const [sel, type] of [['#f-login-k', 'klien'], ['#f-login-s', 'staff'], ['#f-login-d', 'driver']]) {
    $(sel).onsubmit = async e => {
      e.preventDefault();
      const f = e.target;
      const r = await call('login', { type, email: f.email.value.trim(), password: f.password.value }, { err: f.querySelector('.form-err'), btn: submitBtn(f), refresh: false });
      if (r) await afterLogin(r);
    };
  }
  $('#f-reg').onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    const r = await call('register', { row: readForm(f, 'klien'), password: f.password.value, konfirmasi: f.konfirmasi.value }, { err: f.querySelector('.form-err'), btn: submitBtn(f), refresh: false });
    if (!r) return;
    toast(`Pendaftaran berhasil. ID klien Anda: ${r.id}`);
    await afterLogin(r);
  };
}

function passwordModal() {
  openModal('Ganti password', `<form id="f-pw" class="grid-form" novalidate>
    <label class="full">Password lama<input name="lama" type="password" autocomplete="current-password"></label>
    <label>Password baru <small>(min. 8 karakter)</small><input name="baru" type="password" autocomplete="new-password"></label>
    <label>Ulangi password baru<input name="konfirmasi" type="password" autocomplete="new-password"></label>
    <div class="form-err full"></div><div class="actions full"><button class="btn primary">Simpan password</button></div></form>`);
  $('#f-pw').onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    if (await call('password', Object.fromEntries(new FormData(f)), { err: f.querySelector('.form-err'), btn: submitBtn(f), refresh: false })) { closeModal(); toast('Password berhasil diganti'); }
  };
}

/* =========================================================
   LAYOUT & ROUTER
   ========================================================= */
function render() {
  closeModal();
  const r = role();
  if (!r) { setSession(null); renderLogin(); return; }
  let { route, params } = parseHash();
  const allowed = MENUS[r].map(m => m[0]);
  if (!allowed.includes(route)) { route = allowed[0]; history.replaceState(null, '', '#/' + route); }
  const u = me();
  const name = { klien: u.namaPerusahaan, driver: u.namaDriver, staff: u.namaStaff }[SES.type];
  const sub = { klien: `${u.idKlien} · ${u.namaKlien}`, driver: `${u.idDriver} · Driver`, staff: `${u.idStaff} · ${ROLE_LABEL[r]}` }[SES.type];
  const portal = { klien: 'Portal Klien', driver: 'Portal Driver', staff: 'Back Office' }[SES.type];
  $('#app').innerHTML = `
  <aside class="side">
    <div class="brand"><div class="avatar"><img src="asset/user%20icon.jpg" alt="Ikon pengguna"></div><div><b>Kuda Kencana</b><small>${portal}</small></div></div>
    <nav>${MENUS[r].map(([k, l]) => { const n = navCount(k, r); return `<a href="#/${k}" class="${k === route ? 'active' : ''}">${l}${n ? `<span class="nav-count">${n}</span>` : ''}</a>`; }).join('')}</nav>
    <div class="side-foot"><div class="who"><b>${esc(name)}</b><small>${esc(sub)}</small></div><button class="btn ghost block sm" id="chpw">Ganti password</button><button class="btn ghost block" id="logout">Keluar</button></div>
  </aside>
  <main class="main">${SES.type === 'staff' ? bellHTML(r) : ''}<div class="print-only print-head"><b>PT Kuda Kencana</b><span>Dicetak oleh ${esc(name)} (${esc(sub)}) · ${fmtDate(today())}</span></div><div id="view"></div></main>`;
  $('#chpw').onclick = passwordModal;
  $('#logout').onclick = async () => { await call('logout', {}, { refresh: false }); setSession(null); history.replaceState(null, '', location.pathname); render(); };
  VIEWS[route](params);
  if (SES.type === 'staff') bindBell(r);
}
// Saat pindah halaman, ambil data terbaru dari server (perubahan oleh pengguna lain ikut tampil)
window.addEventListener('hashchange', async () => {
  if (SES) { try { await DB.refresh(); } catch (e) { if (e.code === 401) setSession(null); else toast(e.message, 'err'); } }
  render();
});

/* =========================================================
   DETAIL ORDER (dipakai semua peran)
   ========================================================= */
function orderModal(idOrder, mode, refresh) {
  const o = BIZ.order(idOrder);
  const k = DB.get('klien', o.idKlien), st = DB.get('staff', o.idStaff), jl = DB.get('jenisLayanan', o.idJenisLayanan);
  const ds = BIZ.details(idOrder), ps = BIZ.payments(idOrder), rq = BIZ.requests(idOrder);
  const paid = BIZ.paid(idOrder), pend = BIZ.sumPay(idOrder, 'Menunggu Verifikasi');
  const katName = id => (DB.get('kategoriArmada', id) || {}).namaKategoriArmada || id;
  const reload = () => { refresh && refresh(); orderModal(idOrder, mode, refresh); };
  const meStaff = SES.type === 'staff' ? DB.get('staff', SES.id) : null;
  const canEditAlloc = (mode === 'ops' || mode === 'mgr') && ['Pending', 'Confirmed'].includes(o.statusOrder);

  let html = `
  <div class="kv">
    <div><span>Status</span>${badge(o.statusOrder)}</div>
    <div><span>Klien</span>${esc(k.namaPerusahaan)} <small>(${k.idKlien})</small></div>
    <div><span>Layanan</span>${esc(jl.namaJenisLayanan)}</div>
    <div><span>Rute</span>${esc(o.lokasiJemput)} → ${esc(o.lokasiTujuan)}</div>
    <div><span>Periode sewa</span>${fmtDate(o.tglMulaiSewa)} – ${fmtDate(o.tglSelesaiSewa)} <small>(${BIZ.lama(o)} hari)</small></div>
    <div><span>Tanggal order</span>${fmtDate(o.tanggalOrder)}</div>
    <div><span>Ditangani</span>${esc(st.namaStaff)} <small>(${st.idStaff})</small></div>
  </div>`;
  if (rq.length) html += `<h4>Permintaan unit dari klien</h4><div class="chips">${rq.map(r => `<span class="chip">${r.jumlah} × ${esc(katName(r.idKategoriArmada))}</span>`).join('')}<span class="chip muted">dialokasikan: ${ds.length} unit</span></div>`;

  html += `<h4>Alokasi armada & driver (DetailOrder)</h4>` + table([
    { h: 'ID', f: d => d.idDetail },
    { h: 'Armada', f: d => { const a = DB.get('armada', d.idArmada); return `${esc(a.namaArmada)}<br><small>${a.idArmada} · ${a.noPolisi}</small>`; } },
    { h: 'Driver', f: d => { const r = DB.get('driver', d.idDriver); return `${esc(r.namaDriver)}<br><small>${r.idDriver} · ${r.noTelpDriver}</small>`; } },
    { h: 'Harga/hari', num: true, f: d => rp(d.hargaSatuan) },
    { h: 'Subtotal', num: true, f: d => rp(BIZ.subtotal(d)) },
    ...(canEditAlloc ? [{ h: '', f: d => `<button class="btn sm danger" data-rmdet="${d.idDetail}">Hapus</button>` }] : [])
  ], ds, 'Belum ada armada yang dialokasikan');

  if (canEditAlloc) {
    const free = BIZ.freeArmada(o.tglMulaiSewa, o.tglSelesaiSewa, idOrder).filter(a => !ds.some(d => d.idArmada === a.idArmada));
    const reqKat = new Set(rq.map(r => r.idKategoriArmada));
    const opt = a => `<option value="${a.idArmada}">${a.idArmada} · ${esc(katName(a.idKategoriArmada))} · ${esc(a.namaArmada)} · ${a.noPolisi} · ${rp(a.priceArmada)}/hari</option>`;
    const a1 = free.filter(a => reqKat.has(a.idKategoriArmada)), a2 = free.filter(a => !reqKat.has(a.idKategoriArmada));
    const drs = BIZ.freeDrivers(o.tglMulaiSewa, o.tglSelesaiSewa, idOrder).filter(d => !ds.some(x => x.idDriver === d.idDriver));
    html += `<form id="f-det" class="grid-form boxed" novalidate>
      <label>Armada tersedia (tanpa bentrok jadwal)<select name="idArmada"><option value="">- pilih unit -</option>${a1.length ? `<optgroup label="Sesuai permintaan">${a1.map(opt).join('')}</optgroup>` : ''}${a2.length ? `<optgroup label="Kategori lain">${a2.map(opt).join('')}</optgroup>` : ''}</select></label>
      <label>Driver tersedia<select name="idDriver"><option value="">- pilih driver -</option>${drs.map(d => `<option value="${d.idDriver}">${d.idDriver} · ${esc(d.namaDriver)} (${d.statusPenugasan})</option>`).join('')}</select></label>
      <div class="form-err full"></div>
      <div class="actions full"><button class="btn primary">+ Alokasikan unit</button><small class="muted">jumlahUnit = 1 per baris · hargaSatuan = snapshot tarif armada</small></div>
    </form>`;
  }

  const sk = BIZ.skema(idOrder), plan = BIZ.plan(o);
  html += `<div class="sum">
    <div><span>Skema pembayaran</span><b>${sk ? esc(sk.skema) : '<span class="muted">belum dipilih</span>'}</b></div>
    <div><span>Total tagihan</span><b>${rp(o.totalPrice)}</b></div>
    <div><span>Sudah dibayar (terverifikasi)</span><b class="green-t">${rp(paid)}</b></div>
    <div><span>Menunggu verifikasi</span><b class="amber-t">${rp(pend)}</b></div>
    <div><span>Sisa tagihan</span><b class="red-t">${rp(BIZ.sisa(o))}</b></div>
  </div>`;
  if (!ds.length && o.statusOrder === 'Pending') html += `<p class="hint">Total masih estimasi berdasarkan tarif termurah per kategori. Harga final mengikuti unit yang dialokasikan.</p>`;

  html += `<h4>Pembayaran</h4>` + table([
    { h: 'ID', f: p => p.idPayment }, { h: 'Tanggal', f: p => fmtDate(p.tanggalBayar) }, { h: 'Jenis', f: p => p.jenisPembayaran },
    { h: 'Metode', f: p => p.metodeBayar }, { h: 'Jumlah', num: true, f: p => rp(p.jumlahBayar) },
    { h: 'Bukti', f: buktiHTML },
    { h: 'Status', f: p => badge(p.statusPembayaran) },
    ...((mode === 'fin' || mode === 'mgr') ? [{ h: '', f: p => p.statusPembayaran === 'Menunggu Verifikasi'
      ? `<div class="row-act"><button class="btn sm ok" data-pv="${p.idPayment}">Verifikasi</button><button class="btn sm danger" data-pr="${p.idPayment}">Tolak</button></div>`
      : (p.statusPembayaran === 'Berhasil' && o.statusOrder === 'Canceled' ? `<button class="btn sm" data-pf="${p.idPayment}">Refund</button>` : '') }] : [])
  ], ps, 'Belum ada pembayaran');

  if (plan.length) html += `<h4>Pembagian ${esc(sk.skema)} <small class="muted">(tanpa bunga, sisa setelah DP ${rp(BIZ.offset(o))})</small></h4>` + planTable(plan, paid, pend, BIZ.offset(o));

  const rem = (DB.d.pengingat || []).filter(g => g.idOrder === idOrder).sort((a, b) => b.tanggalKirim.localeCompare(a.tanggalKirim));
  const canRemind = CAN_REMIND.includes(role()) && o.statusOrder !== 'Canceled' && BIZ.sisa(o) > 0;
  if (rem.length || canRemind) {
    html += `<h4>Reminder pembayaran</h4>` + (rem.length ? remList(rem, false) : '<div class="empty">Belum ada reminder untuk order ini</div>');
    if (canRemind) html += `<div class="actions"><button class="btn" data-remind>Kirim reminder ke klien</button></div>`;
  }

  if (mode === 'klien' && o.statusOrder !== 'Canceled' && BIZ.sisa(o) - pend > 0) html += payFormHTML(o, ps, paid, pend);

  const act = [];
  if (mode === 'klien' && o.statusOrder === 'Pending') act.push(`<button class="btn danger" data-act="cancel">Batalkan order</button>`);
  if (mode === 'cs' || mode === 'mgr') {
    if (o.statusOrder === 'Pending') { const c = BIZ.canConfirm(o); act.push(`<button class="btn primary" data-act="confirm" ${c.ok ? '' : 'disabled'} title="${esc(c.msg || '')}">Konfirmasi order</button>${c.ok ? '' : `<small class="muted">${esc(c.msg)}</small>`}`); }
    if (['Pending', 'Confirmed'].includes(o.statusOrder)) act.push(`<button class="btn danger" data-act="cancel">Batalkan</button>`);
    if (meStaff && meStaff.idKategoriStaff === 'KS02' && o.idStaff !== meStaff.idStaff && !['Completed', 'Canceled'].includes(o.statusOrder)) act.push(`<button class="btn" data-act="take">Tangani order ini</button>`);
  }
  if (mode === 'ops' || mode === 'mgr') {
    if (o.statusOrder === 'Confirmed') { const c = BIZ.canDepart(o); act.push(`<button class="btn primary" data-act="depart" ${c.ok ? '' : 'disabled'}>Berangkatkan (In-Progress)</button>${c.ok ? '' : `<small class="muted">${esc(c.msg)}</small>`}`); }
    if (o.statusOrder === 'In-Progress') act.push(`<button class="btn ok" data-act="done">Selesaikan perjalanan</button>`);
  }
  if (act.length) html += `<div class="actions sticky">${act.join('')}</div>`;

  openModal(`Order ${o.idOrder}`, html, true);
  const body = dlg();
  body.querySelectorAll('[data-rmdet]').forEach(b => b.onclick = async () => {
    if (await call('detail_remove', { idDetail: +b.dataset.rmdet }, { btn: b })) { toast('Alokasi dihapus'); reload(); }
  });
  const fd = body.querySelector('#f-det');
  if (fd) fd.onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(fd));
    if (await call('detail_add', { idOrder, ...f }, { err: fd.querySelector('.form-err'), btn: submitBtn(fd) })) { toast('Unit dialokasikan'); reload(); }
  };
  const rb = body.querySelector('[data-remind]');
  if (rb) rb.onclick = () => reminderModal(idOrder, reload);
  const fp = body.querySelector('#f-pay');
  if (fp) bindPayForm(fp, o, paid, pend);
  if (fp) fp.onsubmit = async e => {
    e.preventDefault();
    const data = new FormData(fp); data.append('idOrder', idOrder);
    const r = await call('payment_add', data, { err: fp.querySelector('.form-err'), btn: submitBtn(fp) });
    if (r) { toast(`Pembayaran ${r.idPayment} terkirim, menunggu verifikasi Finance`); reload(); }
  };
  const setPay = async (b, id, status, msg) => { if (await call('payment_status', { idPayment: id, status }, { btn: b })) { toast(msg); reload(); } };
  body.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => setPay(b, b.dataset.pv, 'Berhasil', 'Pembayaran diverifikasi'));
  body.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => setPay(b, b.dataset.pr, 'Ditolak', 'Pembayaran ditolak'));
  body.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => setPay(b, b.dataset.pf, 'Refund', 'Pembayaran ditandai Refund'));
  const MSG = { cancel: 'Order dibatalkan', confirm: 'Order dikonfirmasi', take: 'Order kini Anda tangani', depart: 'Armada berangkat: status armada In Use, driver On-The-Road', done: 'Perjalanan selesai: armada kembali Ready' };
  body.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
    const a = b.dataset.act;
    if (a === 'cancel' && !confirm('Batalkan order ini? Armada & driver akan dibebaskan.')) return;
    if (await call('order_action', { idOrder, action: a }, { btn: b })) { toast(MSG[a]); reload(); }
  });
}

function orderTable(list, mode, refresh) {
  return table([
    { h: 'ID Order', f: o => `<b>${o.idOrder}</b>` },
    ...(mode !== 'klien' ? [{ h: 'Klien', f: o => esc(DB.get('klien', o.idKlien).namaPerusahaan) }] : []),
    { h: 'Layanan', f: o => esc(DB.get('jenisLayanan', o.idJenisLayanan).namaJenisLayanan) },
    { h: 'Periode', f: o => `${fmtDate(o.tglMulaiSewa)}<br><small>${BIZ.lama(o)} hari</small>` },
    { h: 'Unit', num: true, f: o => BIZ.details(o.idOrder).length || `<small class="muted">${BIZ.requests(o.idOrder).reduce((a, r) => a + r.jumlah, 0)} diminta</small>` },
    { h: 'Total', num: true, f: o => rp(o.totalPrice) },
    { h: 'Sisa', num: true, f: o => o.statusOrder === 'Canceled' ? '-' : rp(BIZ.sisa(o)) },
    { h: 'Status', f: o => badge(o.statusOrder) },
    { h: '', f: o => `<button class="btn sm" data-open="${o.idOrder}">Detail</button>` }
  ], list, 'Belum ada order');
}
function bindOpen(el, mode, refresh) { el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => orderModal(b.dataset.open, mode, refresh)); }
function header(title, sub, extra = '') { return `<div class="page-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>`; }
const byDateDesc = (a, b) => b.tanggalOrder.localeCompare(a.tanggalOrder) || b.idOrder.localeCompare(a.idOrder);

/* =========================================================
   PEMBAYARAN: skema Full / DP / Cicilan 3-6 bulan
   ========================================================= */
function planTable(plan, paid, pend, offset = 0) {
  let c = offset;
  return table([
    { h: 'Pembayaran', f: a => `ke-${a.ke}${a.ke === plan.length ? ' <small>(pelunasan)</small>' : ''}` }, { h: 'Jumlah', num: true, f: a => rp(a.jumlah) },
    { h: 'Status', f: a => { c += a.jumlah;
      if (paid >= c) return badge('Lunas');
      if (paid + pend >= c) return badge('Menunggu Verifikasi');
      return badge('Belum dibayar'); } }
  ], plan);
}
/* Alur pembayaran klien:
   1) pembayaran pertama: DP atau Full
   2) setelah DP: Cicilan 3x / Cicilan 6x (sisa dibagi rata), Pelunasan, atau Nominal lain (dicatat sebagai Cicilan)
   3) bila sudah memilih cicilan: nominal mengikuti jadwal, tanpa pilihan; angsuran terakhir tercatat Pelunasan */
function payStage(o, ps) {
  const first = !ps.some(p => ['Berhasil', 'Menunggu Verifikasi'].includes(p.statusPembayaran));
  if (first) return 'first';
  return BIZ.plan(o).length ? 'plan' : 'after-dp';
}
function payFormHTML(o, ps, paid, pend) {
  const sisaBisa = o.totalPrice - paid - pend, stage = payStage(o, ps), sk = BIZ.skema(o.idOrder);
  const seg = (items, def) => `<div class="seg">${items.map(([v, l]) => `<label class="seg-opt"><input type="radio" name="pilihan" value="${v}" ${v === def ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
  let pick;
  if (stage === 'first') pick = `<div class="lbl">Pilih pembayaran</div>` + seg([['DP', 'DP (50%)'], ['Full', 'Bayar Full']], 'DP');
  else if (stage === 'after-dp') pick = `<div class="lbl">Pembayaran selanjutnya <small class="muted">(sisa ${rp(sisaBisa)})</small></div>` + seg([['Cicilan 3x', 'Cicilan 3x'], ['Cicilan 6x', 'Cicilan 6x'], ['Pelunasan', 'Pelunasan'], ['Lain', 'Nominal lain']], 'Cicilan 3x');
  else pick = `<div class="lbl">Pembayaran ${esc(sk.skema)} <small class="muted">(nominal otomatis mengikuti pembagian cicilan)</small></div>`;
  return `<form id="f-pay" class="grid-form boxed" novalidate>
    <h4 class="full">Unggah pembayaran</h4>
    <div class="full">${pick}</div>
    <label>Jumlah (Rp)<input name="jumlahBayar" type="number" min="1" step="1"></label>
    <label>Metode<select name="metodeBayar">${ENUM.metodeBayar.map(x => `<option>${x}</option>`).join('')}</select></label>
    <label class="full">Bukti transfer <small>(wajib kecuali Cash)</small><input name="bukti" type="file" accept="image/*,.pdf"></label>
    <div class="full pay-info" id="pay-info"></div>
    <p class="hint full">Sisa yang dapat dibayar: ${rp(sisaBisa)}.</p>
    <div class="form-err full"></div>
    <div class="actions full"><button class="btn primary">Kirim pembayaran</button></div>
  </form>`;
}
function bindPayForm(fp, o, paid, pend) {
  const covered = paid + pend, sisaBisa = o.totalPrice - covered, amt = fp.jumlahBayar, info = fp.querySelector('#pay-info');
  const update = () => {
    const pk = fp.querySelector('[name=pilihan]:checked'), p = pk ? pk.value : null;
    let v = '', lock = true, note = '';
    if (p === 'Full') { v = o.totalPrice; note = 'Bayar lunas sekaligus sebesar total tagihan.'; }
    else if (p === 'DP') { v = Math.ceil(o.totalPrice * 0.5); lock = false; note = `DP otomatis 50% (${rp(v)}) dan masih bisa diubah. Order dikonfirmasi setelah DP minimal 50% terverifikasi. Setelah DP, sisa tagihan bisa dicicil 3x/6x, dilunasi, atau dibayar dengan nominal lain.`; }
    else if (p === 'Pelunasan') { v = sisaBisa; note = 'Melunasi seluruh sisa tagihan.'; }
    else if (p === 'Lain') { lock = false; note = 'Isi sendiri nominal yang ingin dibayar (dicatat sebagai Cicilan; bila nominal = sisa tagihan, dicatat sebagai Pelunasan).'; }
    else if (p) {
      const n = BIZ.tenor(p), plan = BIZ.angsuran(sisaBisa, n); v = plan[0].jumlah;
      note = `<b>${p} tanpa bunga.</b> Sisa ${rp(sisaBisa)} (total ${rp(o.totalPrice)} dikurangi DP ${rp(covered)}) dibagi menjadi ${n} kali pembayaran, dibulatkan ke ribuan; pembayaran terakhir menyesuaikan dan tercatat sebagai Pelunasan. Bayar ke-1 sekarang, berikutnya nominal otomatis terisi.` + planTable(plan, 0, 0);
    } else {
      // sudah memilih cicilan: tanpa pilihan, nominal = angsuran berikutnya
      const plan = BIZ.plan(o), off = BIZ.offset(o);
      v = Math.min(BIZ.nextAngsuran(plan, covered, off), sisaBisa);
      let c = off; const a = plan.find(x => (c += x.jumlah) > covered) || plan[plan.length - 1];
      note = v === sisaBisa ? `Pembayaran terakhir (ke-${a.ke}): akan tercatat sebagai <b>Pelunasan</b>.` : `Pembayaran ke-${a.ke} dari ${plan.length}.`;
    }
    amt.value = v; amt.readOnly = lock; amt.classList.toggle('locked', lock);
    if (!lock) amt.placeholder = 'Isi nominal';
    info.innerHTML = note ? `<div class="hint">${note}</div>` : '';
    if (p === 'Lain') amt.focus();
  };
  fp.querySelectorAll('[name=pilihan]').forEach(r => r.onchange = update);
  update();
}

/* =========================================================
   REMINDER PEMBAYARAN
   ========================================================= */
function remList(list, forKlien) {
  return `<div class="rem-list">${list.map(g => {
    const o = BIZ.order(g.idOrder) || {}, st = DB.get('staff', g.idStaff);
    const unread = g.statusBaca === 'Belum Dibaca';
    return `<div class="rem ${unread ? 'unread' : ''}">
      <div class="rem-head"><b>${forKlien ? `Order ${g.idOrder}` : esc(g.statusBaca)}</b><small class="muted">${esc(g.tanggalKirim.slice(0, 16))} · dari ${st ? esc(st.namaStaff) : 'Tim Kuda Kencana'}</small></div>
      <p>${esc(g.pesan)}</p>
      <div class="rem-foot"><span>Tagihan <b>${rp(g.nominal)}</b>${g.jatuhTempo ? ` · jatuh tempo <b>${fmtDate(g.jatuhTempo)}</b>` : ''}</span>
      ${forKlien ? `<span class="row-act"><button class="btn sm primary" data-open="${g.idOrder}">Bayar</button>${unread ? `<button class="btn sm" data-read="${g.idPengingat}">Tandai dibaca</button>` : ''}</span>` : ''}</div>
    </div>`; }).join('')}</div>`;
}
function reminderModal(idOrder, done) {
  const o = BIZ.order(idOrder), k = DB.get('klien', o.idKlien), d = BIZ.nextDue(o) || { label: 'Sisa tagihan', jumlah: BIZ.sisa(o), jatuhTempo: null };
  const pesan = `Yth. ${k.namaKlien} (${k.namaPerusahaan}), ${d.label.toLowerCase()} untuk order ${idOrder} sebesar ${rp(d.jumlah)}${d.jatuhTempo ? ` jatuh tempo ${fmtDate(d.jatuhTempo)}` : ''}. Mohon segera melakukan pembayaran. Terima kasih.`.slice(0, 255);
  openModal(`Kirim reminder · ${idOrder}`, `<form id="f-rem" class="grid-form" novalidate>
    <div class="full kv"><div><span>Klien</span>${esc(k.namaPerusahaan)} <small>(${esc(k.email || k.noTelp || '')})</small></div><div><span>Tagihan berikutnya</span>${esc(d.label)}</div><div><span>Sisa tagihan</span>${rp(BIZ.sisa(o))}</div></div>
    <label>Nominal ditagih (Rp)<input name="nominal" type="number" min="1" step="1" value="${d.jumlah}"></label>
    <label>Jatuh tempo <small>(opsional)</small><input name="jatuhTempo" type="date" value="${d.jatuhTempo || ''}"></label>
    <label class="full">Pesan untuk klien <small>(maks. 255 karakter)</small><textarea name="pesan" rows="4" maxlength="255">${esc(pesan)}</textarea></label>
    <p class="hint full">Reminder muncul di halaman <b>Pesanan Saya</b> milik klien sebagai notifikasi.</p>
    <div class="form-err full"></div>
    <div class="actions full"><button class="btn primary">Kirim reminder</button><button type="button" class="btn" data-back>Kembali</button></div>
  </form>`);
  const f = $('#f-rem');
  f.querySelector('[data-back]').onclick = () => done ? done() : closeModal();
  f.onsubmit = async e => {
    e.preventDefault();
    const r = await call('pengingat_add', { idOrder, ...Object.fromEntries(new FormData(f)) }, { err: f.querySelector('.form-err'), btn: submitBtn(f) });
    if (!r) return;
    toast(`Reminder untuk ${idOrder} terkirim ke ${k.namaPerusahaan}`);
    done ? done() : closeModal();
  };
}

/* =========================================================
   NOTIFIKASI STAFF: daftar hal yang perlu dicek per divisi
   ========================================================= */
function staffNotifs(r) {
  const out = [], t = today(), add = (cat, lvl, text, sub, act) => out.push({ cat, lvl, text, sub, ...act });
  const all = r === 'manajemen', live = DB.d.orders.filter(o => o.statusOrder !== 'Canceled');
  const kl = o => (DB.get('klien', o.idKlien) || {}).namaPerusahaan || o.idKlien;
  if (all || r === 'finance') {
    for (const p of DB.d.payment.filter(p => p.statusPembayaran === 'Menunggu Verifikasi'))
      add('Verifikasi pembayaran', 'warn', `${p.idPayment} · ${rp(p.jumlahBayar)} (${p.jenisPembayaran}) menunggu verifikasi`, `${kl(BIZ.order(p.idOrder))} · ${p.metodeBayar} · ${fmtDate(p.tanggalBayar)}`, { order: p.idOrder });
    for (const k of DB.d.klaim.filter(k => k.statusKlaim === 'Diproses'))
      add('Klaim asuransi', 'info', `Klaim ${k.idKlaim} sudah diproses, menunggu keputusan setuju/tolak`, `${k.jenisKejadian} · ${k.idArmada}`, { klaim: k.idKlaim });
  }
  if (all || r === 'finance' || r === 'cs') {
    for (const o of live) {
      if (!['Pending', 'Confirmed', 'In-Progress', 'Completed'].includes(o.statusOrder) || !BIZ.skema(o.idOrder)) continue;
      const d = BIZ.nextDue(o), s = BIZ.dueState(d); if (!d || s === 'ok') continue;
      const sent = (DB.d.pengingat || []).some(g => g.idOrder === o.idOrder && g.tanggalKirim.slice(0, 10) === t);
      add('Tagihan jatuh tempo', s === 'late' ? 'danger' : 'warn', `${o.idOrder} · ${d.label} ${rp(d.jumlah)} ${s === 'late' ? 'TERLAMBAT sejak' : 'jatuh tempo'} ${fmtDate(d.jatuhTempo)}`,
        `${kl(o)}${sent ? ' · reminder sudah dikirim hari ini' : ' · belum diingatkan hari ini'}`, { order: o.idOrder, remind: !sent });
    }
  }
  if (all || r === 'cs') {
    for (const o of DB.d.orders.filter(o => o.statusOrder === 'Pending')) {
      if (BIZ.canConfirm(o).ok) add('Order', 'warn', `${o.idOrder} siap dikonfirmasi (pembayaran awal sudah terverifikasi)`, kl(o), { order: o.idOrder });
      else if (!BIZ.payments(o.idOrder).length) add('Order', 'info', `${o.idOrder} order baru, klien belum melakukan pembayaran`, `${kl(o)} · diajukan ${fmtDate(o.tanggalOrder)}`, { order: o.idOrder, remind: CAN_REMIND.includes(r) });
    }
  }
  if (all || r === 'operasional') {
    for (const o of DB.d.orders.filter(o => ['Pending', 'Confirmed'].includes(o.statusOrder))) {
      const need = BIZ.requests(o.idOrder).reduce((a, x) => a + x.jumlah, 0), got = BIZ.details(o.idOrder).length;
      if (got < need) add('Alokasi armada', days(t, o.tglMulaiSewa) <= 3 ? 'danger' : 'warn', `${o.idOrder} baru ${got} dari ${need} unit dialokasikan`, `${kl(o)} · mulai sewa ${fmtDate(o.tglMulaiSewa)}`, { order: o.idOrder });
    }
    for (const o of DB.d.orders.filter(o => o.statusOrder === 'Confirmed' && days(t, o.tglMulaiSewa) <= 2 && BIZ.details(o.idOrder).length))
      add('Keberangkatan', 'warn', `${o.idOrder} dijadwalkan mulai ${fmtDate(o.tglMulaiSewa)}: berangkatkan armada`, kl(o), { order: o.idOrder });
    for (const o of DB.d.orders.filter(o => o.statusOrder === 'In-Progress' && o.tglSelesaiSewa < t))
      add('Perjalanan', 'danger', `${o.idOrder} melewati tanggal selesai ${fmtDate(o.tglSelesaiSewa)}: tandai selesai`, kl(o), { order: o.idOrder });
    for (const k of DB.d.klaim.filter(k => k.statusKlaim === 'Diajukan'))
      add('Klaim asuransi', 'warn', `Klaim baru ${k.idKlaim} dari driver perlu diperiksa`, `${k.jenisKejadian} · ${fmtDate(k.tanggalKejadian)} · ${k.idArmada}`, { klaim: k.idKlaim });
    const mt = DB.d.armada.filter(a => a.statusKetersediaan === 'Maintenance');
    if (mt.length) add('Armada', 'info', `${mt.length} unit sedang Maintenance`, mt.map(a => a.noPolisi).join(', '), { route: 'ops-armada' });
  }
  if (all || r === 'marketing') {
    const noOrder = DB.d.klien.filter(k => !DB.d.orders.some(o => o.idKlien === k.idKlien));
    if (noOrder.length) add('Klien', 'info', `${noOrder.length} klien terdaftar belum pernah order: tindak lanjuti`, noOrder.map(k => k.namaPerusahaan).join(', '), { route: 'cs-klien' });
    const cancel = DB.d.orders.filter(o => o.statusOrder === 'Canceled');
    if (cancel.length) add('Order', 'info', `${cancel.length} order dibatalkan: evaluasi penyebabnya`, cancel.map(o => o.idOrder).join(', '), { route: 'laporan' });
  }
  const rank = { danger: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.lvl] - rank[b.lvl]);
}
function navCount(k, r) {
  if (!DB.d) return 0;
  if (k === 'pesanan' && r === 'klien') return (DB.d.pengingat || []).filter(g => g.statusBaca === 'Belum Dibaca').length;
  return 0;
}

/* =========================================================
   GRAFIK (SVG): kolom satu seri + tooltip saat hover
   ========================================================= */
function rpShort(v) {
  if (v >= 1e9) return 'Rp' + (v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M';
  if (v >= 1e6) return 'Rp' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
  if (v >= 1e3) return 'Rp' + (v / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb';
  return 'Rp' + v;
}
function niceMax(v) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
function colChart(rows, fmt = v => v, short = fmt) {
  if (!rows.length || rows.every(r => !r.value)) return '<div class="empty">Belum ada data pada periode ini</div>';
  const W = 1000, H = 280, L = 70, R = 12, T = 24, B = 36, iw = W - L - R, ih = H - T - B;
  const max = niceMax(Math.max(...rows.map(r => r.value))), n = rows.length, slot = iw / n, bw = Math.max(6, Math.min(56, slot - 8));
  const y = v => T + ih - ih * v / max;
  const iMax = rows.reduce((m, r, i) => r.value > rows[m].value ? i : m, 0);
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = max * i / 4, yy = y(v).toFixed(1); g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="gl"/><text x="${L - 8}" y="${yy}" dy="4" text-anchor="end" class="ax">${esc(short(v))}</text>`; }
  const every = Math.ceil(n / 12);
  const bars = rows.map((r, i) => {
    const x = L + slot * i + (slot - bw) / 2, h = Math.max(0, ih * r.value / max), top = T + ih - h, rr = Math.min(4, h, bw / 2);
    const path = h > 0 ? `<path class="col" d="M${x},${T + ih} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + bw - rr} Q${x + bw},${top} ${x + bw},${top + rr} V${T + ih} Z"/>` : '';
    const lbl = (i === iMax || i === n - 1) && r.value ? `<text x="${x + bw / 2}" y="${top - 6}" text-anchor="middle" class="vl">${esc(short(r.value))}</text>` : '';
    const xl = i % every === 0 ? `<text x="${x + bw / 2}" y="${H - B + 18}" text-anchor="middle" class="ax">${esc(r.label)}</text>` : '';
    return `${path}${lbl}${xl}<rect x="${L + slot * i}" y="${T}" width="${slot}" height="${ih}" fill="transparent" data-tip="${esc(r.tip || r.label)}: ${esc(fmt(r.value))}"/>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik kolom">${g}<line x1="${L}" x2="${W - R}" y1="${T + ih}" y2="${T + ih}" class="base"/>${bars}</svg>`;
}
/* tooltip global untuk elemen [data-tip] */
document.addEventListener('mousemove', e => {
  const el = e.target.closest && e.target.closest('[data-tip]'); let tip = $('#tip');
  if (!el) { if (tip) tip.hidden = true; return; }
  if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
  tip.hidden = false; tip.textContent = el.dataset.tip;
  tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
});
/* unduh tabel sebagai CSV (dibuka di Excel; pemisah titik koma) */
function downloadCSV(name, head, rows) {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
function monthsBetween(a, b) { const out = []; let m = a.slice(0, 7); while (m <= b.slice(0, 7)) { out.push(m); m = BIZ.addMonths(m + '-01', 1).slice(0, 7); } return out; }
const bulanLabel = m => new Date(m + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });

/* =========================================================
   VIEWS
   ========================================================= */
const VIEWS = {};

/* ---------- carousel foto (semua foto tampil dengan ukuran bingkai yang sama) ---------- */
function carouselHTML(fotos, alt) {
  if (!fotos.length) return `<div class="carousel empty-photo"><span>Foto belum tersedia</span></div>`;
  const many = fotos.length > 1;
  return `<div class="carousel" data-i="0" data-n="${fotos.length}">
    <div class="car-track">${fotos.map((f, i) => `<img src="${esc(fileUrl(f.pathFoto))}" alt="${esc(alt)} - foto ${i + 1}" loading="lazy" draggable="false">`).join('')}</div>
    ${many ? `<button type="button" class="car-btn prev" data-car="-1" aria-label="Foto sebelumnya">‹</button>
    <button type="button" class="car-btn next" data-car="1" aria-label="Foto berikutnya">›</button>
    <div class="car-dots">${fotos.map((_, i) => `<button type="button" class="${i ? '' : 'on'}" data-dot="${i}" aria-label="Foto ${i + 1}"></button>`).join('')}</div>
    <span class="car-count">1/${fotos.length}</span>` : ''}
  </div>`;
}
function carouselGo(c, i) {
  const n = +c.dataset.n; i = (i + n) % n;
  c.dataset.i = i;
  c.querySelector('.car-track').style.transform = `translateX(-${i * 100}%)`;
  c.querySelectorAll('[data-dot]').forEach(d => d.classList.toggle('on', +d.dataset.dot === i));
  const cnt = c.querySelector('.car-count'); if (cnt) cnt.textContent = `${i + 1}/${n}`;
}
function bindCarousels(root) {
  root.querySelectorAll('.carousel[data-n]').forEach(c => {
    if (+c.dataset.n < 2) return;
    c.addEventListener('click', e => {
      const b = e.target.closest('[data-car],[data-dot]'); if (!b) return;
      carouselGo(c, b.dataset.dot !== undefined ? +b.dataset.dot : +c.dataset.i + +b.dataset.car);
    });
    let x0 = null; // geser (swipe) di layar sentuh
    c.addEventListener('pointerdown', e => { x0 = e.clientX; });
    c.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) carouselGo(c, +c.dataset.i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  });
}

/* ---------- KLIEN ---------- */
VIEWS.katalog = () => {
  const cards = DB.d.kategoriArmada.map(k => {
    const units = DB.d.armada.filter(a => a.idKategoriArmada === k.idKategoriArmada);
    const op = units.filter(a => a.statusKetersediaan !== 'Maintenance').length;
    const pax = /penumpang/i.test(k.deskripsi || '');
    const fotos = (DB.d.fotoKategori || []).filter(f => f.idKategoriArmada === k.idKategoriArmada);
    return `<article class="card cat">
      ${carouselHTML(fotos, k.namaKategoriArmada)}
      <div class="cat-top"><span class="tag ${pax ? 'blue' : 'amber'}">${pax ? 'Penumpang' : 'Barang'}</span><span class="muted">${k.idKategoriArmada}</span></div>
      <h3>${esc(k.namaKategoriArmada)}</h3>
      <p>${esc(k.deskripsi || '')}</p>
      <div class="cat-foot"><div><small>mulai</small><b>${units.length ? rp(BIZ.minPrice(k.idKategoriArmada)) : '-'}</b><small>/hari</small></div><div class="muted">${op} dari ${units.length} unit siap operasi</div></div>
      ${op ? `<button class="btn primary block" data-kat="${k.idKategoriArmada}">Pesan kategori ini</button>` : `<button class="btn block" disabled>Sedang tidak tersedia</button>`}
    </article>`;
  }).join('');
  $('#view').innerHTML = header('Katalog Armada', 'Pilih jenis armada sesuai kebutuhan angkutan barang atau jemputan karyawan.') + `<div class="cards">${cards}</div>`;
  $$('[data-kat]').forEach(b => b.onclick = () => go('pesan?kat=' + b.dataset.kat));
  bindCarousels($('#view'));
};

VIEWS.pesan = (params) => {
  // hanya kategori yang punya unit siap operasi (bukan Maintenance) yang bisa dipesan
  const kats = DB.d.kategoriArmada.filter(k => DB.d.armada.some(a => a.idKategoriArmada === k.idKategoriArmada && a.statusKetersediaan !== 'Maintenance'));
  const t = today();
  const katOpts = sel => kats.map(k => `<option value="${k.idKategoriArmada}" ${k.idKategoriArmada === sel ? 'selected' : ''}>${esc(k.namaKategoriArmada)} · mulai ${rp(BIZ.minPrice(k.idKategoriArmada))}/hari</option>`).join('');
  const itemRow = sel => `<div class="item-row"><select name="kat">${katOpts(sel)}</select><input name="qty" type="number" min="1" step="1" value="1" aria-label="Jumlah unit"><span class="avail muted"></span><button type="button" class="icon-btn" data-rm aria-label="Hapus baris">✕</button></div>`;
  $('#view').innerHTML = header('Buat Pesanan', 'Ajukan order secara online. Customer Service akan memverifikasi dan Tim Operasional mengalokasikan unit.') + `
  <div class="split">
    <form id="f-order" class="card grid-form" novalidate>
      <label>Jenis layanan <span class="req">*</span><select name="idJenisLayanan">${DB.d.jenisLayanan.map(j => `<option value="${j.idJenisLayanan}">${esc(j.namaJenisLayanan)}</option>`).join('')}</select></label>
      <span></span>
      <label>Lokasi jemput <span class="req">*</span><input name="lokasiJemput" maxlength="255" placeholder="Alamat/titik penjemputan"></label>
      <label>Lokasi tujuan <span class="req">*</span><input name="lokasiTujuan" maxlength="255" placeholder="Alamat/titik tujuan"></label>
      <label>Tanggal mulai sewa <span class="req">*</span><input name="tglMulaiSewa" type="date" min="${t}"></label>
      <label>Tanggal selesai sewa <span class="req">*</span><input name="tglSelesaiSewa" type="date" min="${t}"></label>
      <div class="full"><div class="lbl">Kebutuhan armada <span class="req">*</span></div><div id="items">${itemRow(params.get('kat'))}</div><button type="button" class="btn sm" id="add-item">+ Tambah kategori</button></div>
      <div class="form-err full"></div>
      <div class="actions full"><button class="btn primary">Ajukan pesanan</button></div>
    </form>
    <aside class="card est" id="est"></aside>
  </div>`;
  const f = $('#f-order');
  const items = () => $$('#items .item-row').map(r => ({ idKategoriArmada: r.querySelector('[name=kat]').value, jumlah: Number(r.querySelector('[name=qty]').value) }));
  // cek ketersediaan per kategori (jumlah digabung bila kategori sama dipilih di beberapa baris)
  const shortage = () => {
    const s = f.tglMulaiSewa.value, e = f.tglSelesaiSewa.value;
    if (!(s && e && e >= s)) return [];
    const need = {}; for (const i of items()) need[i.idKategoriArmada] = (need[i.idKategoriArmada] || 0) + (i.jumlah || 0);
    return Object.entries(need).map(([kat, q]) => ({ kat, q, n: BIZ.availKat(kat, s, e) })).filter(x => x.q > x.n)
      .map(x => `${DB.get('kategoriArmada', x.kat).namaKategoriArmada}: ${x.n ? `hanya tersedia ${x.n} unit` : 'tidak tersedia'} pada tanggal tersebut`);
  };
  const update = () => {
    const s = f.tglMulaiSewa.value, e = f.tglSelesaiSewa.value, ok = s && e && e >= s;
    if (s) f.tglSelesaiSewa.min = s;
    $$('#items .item-row').forEach(r => {
      const kat = r.querySelector('[name=kat]').value, q = Number(r.querySelector('[name=qty]').value);
      if (!ok) { r.querySelector('.avail').textContent = ''; return; }
      const n = BIZ.availKat(kat, s, e);
      const sp = r.querySelector('.avail');
      sp.textContent = n ? `${n} unit tersedia` + (q > n ? ' (jumlah melebihi unit tersedia)' : '') : 'Tidak tersedia pada tanggal ini';
      sp.className = 'avail ' + (q > n ? 'red-t' : 'muted');
    });
    const short = shortage(), btn = submitBtn(f);
    btn.disabled = short.length > 0;
    btn.title = short.length ? 'Ada armada yang tidak tersedia pada tanggal tersebut' : '';
    const it = items(), n = ok ? days(s, e) : 0;
    $('#est').innerHTML = `<h3>Estimasi biaya</h3>
      ${it.map(i => { const k = DB.get('kategoriArmada', i.idKategoriArmada); return `<div class="est-row"><span>${i.jumlah || 0} × ${esc(k.namaKategoriArmada)}</span><span>${rp(BIZ.minPrice(i.idKategoriArmada))}/hari</span></div>`; }).join('')}
      <div class="est-row"><span>Lama sewa</span><span>${n ? n + ' hari' : '-'}</span></div>
      <div class="est-total"><span>Estimasi total</span><b>${ok ? rp(BIZ.estimate(it.filter(i => i.jumlah > 0), s, e)) : '-'}</b></div>
      ${ok ? `<div class="est-row"><span>DP minimal 50%</span><span>${rp(Math.ceil(BIZ.estimate(it.filter(i => i.jumlah > 0), s, e) / 2))}</span></div>` : ''}
      <p class="hint">Rumus: tarif per hari × jumlah unit × lama hari. Harga final mengikuti unit yang dialokasikan.</p>`;
  };
  $('#items').addEventListener('input', update); $('#items').addEventListener('change', update);
  f.addEventListener('change', update);
  $('#items').addEventListener('click', e => { if (e.target.matches('[data-rm]') && $$('#items .item-row').length > 1) { e.target.closest('.item-row').remove(); update(); } });
  $('#add-item').onclick = () => { $('#items').insertAdjacentHTML('beforeend', itemRow()); update(); };
  update();
  f.onsubmit = async e => {
    e.preventDefault();
    const short = shortage();
    if (short.length) { f.querySelector('.form-err').innerHTML = short.map(esc).join('<br>'); return; }
    const merged = {}; for (const i of items()) merged[i.idKategoriArmada] = (merged[i.idKategoriArmada] || 0) + i.jumlah;
    const list = Object.entries(merged).map(([idKategoriArmada, jumlah]) => ({ idKategoriArmada, jumlah }));
    const body = Object.fromEntries(['idJenisLayanan', 'lokasiJemput', 'lokasiTujuan', 'tglMulaiSewa', 'tglSelesaiSewa'].map(k => [k, f[k].value.trim()]));
    const r = await call('order_create', { ...body, items: list }, { err: f.querySelector('.form-err'), btn: submitBtn(f) });
    if (!r) return;
    toast(`Order ${r.idOrder} berhasil diajukan`);
    history.replaceState(null, '', '#/pesanan'); render();
    orderModal(r.idOrder, 'klien', VIEWS.pesanan);
  };
};

VIEWS.pesanan = () => {
  const list = DB.d.orders.filter(o => o.idKlien === SES.id).sort(byDateDesc);
  const active = list.filter(o => !['Completed', 'Canceled'].includes(o.statusOrder));
  const rem = [...(DB.d.pengingat || [])].sort((a, b) => (a.statusBaca === b.statusBaca ? 0 : a.statusBaca === 'Belum Dibaca' ? -1 : 1) || b.tanggalKirim.localeCompare(a.tanggalKirim));
  const unread = rem.filter(g => g.statusBaca === 'Belum Dibaca');
  const dues = list.map(o => ({ o, d: BIZ.nextDue(o) })).filter(x => x.d && BIZ.skema(x.o.idOrder)).sort((a, b) => (a.d.jatuhTempo || '9999').localeCompare(b.d.jatuhTempo || '9999'));
  $('#view').innerHTML = header('Pesanan Saya', 'Pantau status order, alokasi armada, dan pembayaran.', `<a class="btn primary" href="#/pesan">+ Pesanan baru</a>`) + `
  <div class="kpis">
    <div class="kpi"><span>Order aktif</span><b>${active.length}</b></div>
    <div class="kpi"><span>Total order</span><b>${list.length}</b></div>
    <div class="kpi"><span>Sisa tagihan</span><b>${rp(list.filter(o => o.statusOrder !== 'Canceled').reduce((a, o) => a + BIZ.sisa(o), 0))}</b></div>
    <div class="kpi"><span>Reminder belum dibaca</span><b class="${unread.length ? 'red-t' : ''}">${unread.length}</b></div>
  </div>
  ${rem.length ? `<section class="card rem-card"><div class="card-head"><h3>🔔 Reminder pembayaran dari Kuda Kencana</h3>${unread.length ? '<button class="btn sm" id="read-all">Tandai semua dibaca</button>' : ''}</div>${remList(rem.slice(0, 5), true)}${rem.length > 5 ? `<p class="hint">${rem.length - 5} reminder lama lainnya disembunyikan.</p>` : ''}</section>` : ''}
  ${dues.length ? `<section class="card"><h3>Tagihan mendatang</h3>${table([
    { h: 'Order', f: x => `<b>${x.o.idOrder}</b>` }, { h: 'Skema', f: x => esc(BIZ.skema(x.o.idOrder).skema) }, { h: 'Tagihan', f: x => esc(x.d.label) },
    { h: 'Nominal', num: true, f: x => rp(x.d.jumlah) }, { h: 'Jatuh tempo', f: x => `${x.d.jatuhTempo ? fmtDate(x.d.jatuhTempo) : '<span class="muted">-</span>'} ${BIZ.dueState(x.d) === 'late' ? badge('Terlambat') : BIZ.dueState(x.d) === 'soon' ? badge('Segera') : ''}` },
    { h: '', f: x => `<button class="btn sm primary" data-open="${x.o.idOrder}">Bayar</button>` }], dues)}</section>` : ''}
  <div class="card">${orderTable(list, 'klien')}</div>`;
  bindOpen($('#view'), 'klien', VIEWS.pesanan);
  $$('[data-read]').forEach(b => b.onclick = async () => { if (await call('pengingat_read', { idPengingat: +b.dataset.read }, { btn: b })) render(); });
  const ra = $('#read-all'); if (ra) ra.onclick = async () => { if (await call('pengingat_read', { all: 1 }, { btn: ra })) render(); };
};

VIEWS.profil = () => {
  $('#view').innerHTML = header('Profil Perusahaan', 'Data ini dipakai untuk konfirmasi order dan penagihan.') + `<div class="card narrow">${formHTML('klien', me(), 'f-prof')}</div>`;
  $('#f-prof').onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    if (await call('save', { t: 'klien', id: SES.id, row: readForm(f, 'klien') }, { err: f.querySelector('.form-err'), btn: submitBtn(f) })) { toast('Profil diperbarui'); render(); }
  };
};

/* ---------- CUSTOMER SERVICE ---------- */
VIEWS['cs-order'] = (params) => {
  const fs = params.get('s') || 'Aktif';
  const filt = { Aktif: o => ['Pending', 'Confirmed', 'In-Progress'].includes(o.statusOrder), Semua: () => true };
  ENUM.statusOrder.forEach(s => filt[s] = o => o.statusOrder === s);
  const list = DB.d.orders.filter(filt[fs] || filt.Aktif).sort(byDateDesc);
  const mode = role() === 'manajemen' ? 'mgr' : 'cs';
  $('#view').innerHTML = header('Manajemen Order', 'Verifikasi order masuk dan konfirmasi setelah DP 50% terverifikasi.') + `
  <div class="pills">${Object.keys(filt).map(k => `<a class="pill ${k === fs ? 'active' : ''}" href="#/cs-order?s=${k}">${k} <small>${DB.d.orders.filter(filt[k]).length}</small></a>`).join('')}</div>
  <div class="card">${orderTable(list, mode)}</div>`;
  bindOpen($('#view'), mode, () => VIEWS['cs-order'](params));
};
VIEWS['cs-klien'] = () => {
  $('#view').innerHTML = header('Data Klien', 'Mencatat dan memperbarui profil klien korporat (transaksi b).') + `<div class="card" id="ed"></div>`;
  tableEditor($('#ed'), 'klien', { noDelete: role() !== 'manajemen' });
};

/* ---------- OPERASIONAL ---------- */
VIEWS['ops-alokasi'] = () => {
  const list = DB.d.orders.filter(o => ['Pending', 'Confirmed', 'In-Progress'].includes(o.statusOrder)).sort((a, b) => a.tglMulaiSewa.localeCompare(b.tglMulaiSewa));
  const mode = role() === 'manajemen' ? 'mgr' : 'ops';
  const cards = list.map(o => {
    const ds = BIZ.details(o.idOrder), need = BIZ.requests(o.idOrder).reduce((a, r) => a + r.jumlah, 0);
    const pct = need ? Math.min(100, ds.length / need * 100) : (ds.length ? 100 : 0);
    return `<article class="card job">
      <div class="job-head"><b>${o.idOrder}</b>${badge(o.statusOrder)}</div>
      <div class="muted">${esc(DB.get('klien', o.idKlien).namaPerusahaan)} · ${esc(DB.get('jenisLayanan', o.idJenisLayanan).namaJenisLayanan)}</div>
      <div>${fmtDate(o.tglMulaiSewa)} – ${fmtDate(o.tglSelesaiSewa)}</div>
      <div class="muted">${esc(o.lokasiJemput)} → ${esc(o.lokasiTujuan)}</div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <small>${ds.length} unit dialokasikan${need ? ` dari ${need} diminta` : ''}</small>
      <button class="btn block" data-open="${o.idOrder}">${o.statusOrder === 'In-Progress' ? 'Pantau perjalanan' : 'Kelola alokasi'}</button>
    </article>`;
  }).join('');
  $('#view').innerHTML = header('Alokasi Armada & Driver', 'Hanya unit dan driver yang tidak bentrok jadwal yang dapat dipilih.') + (cards ? `<div class="cards">${cards}</div>` : '<div class="card empty">Tidak ada order aktif</div>');
  bindOpen($('#view'), mode, VIEWS['ops-alokasi']);
};
VIEWS['ops-armada'] = () => {
  const next = a => DB.d.detailOrder.filter(d => d.idArmada === a.idArmada).map(d => BIZ.order(d.idOrder)).filter(o => ['Pending', 'Confirmed', 'In-Progress'].includes(o.statusOrder)).sort((x, y) => x.tglMulaiSewa.localeCompare(y.tglMulaiSewa));
  const counts = ENUM.statusKetersediaan.map(s => `<div class="kpi"><span>${s}</span><b>${DB.d.armada.filter(a => a.statusKetersediaan === s).length}</b></div>`).join('');
  $('#view').innerHTML = header('Status Armada', 'Status Booked/In Use diperbarui otomatis dari order; Maintenance diatur manual.') + `<div class="kpis">${counts}</div><div class="card">${table([
    { h: 'ID', f: a => a.idArmada }, { h: 'Unit', f: a => `${esc(a.namaArmada)}<br><small>${esc(DB.get('kategoriArmada', a.idKategoriArmada).namaKategoriArmada)} · ${a.noPolisi}</small>` },
    { h: 'Tahun', f: a => a.tahunPembuatan }, { h: 'Tarif/hari', num: true, f: a => rp(a.priceArmada) }, { h: 'Status', f: a => badge(a.statusKetersediaan) },
    { h: 'Jadwal aktif', f: a => next(a).map(o => `<small>${o.idOrder}: ${fmtDate(o.tglMulaiSewa)}–${fmtDate(o.tglSelesaiSewa)}</small>`).join('<br>') || '<span class="muted">-</span>' },
    { h: '', f: a => a.statusKetersediaan === 'Maintenance' ? `<button class="btn sm ok" data-mt="${a.idArmada}" data-v="0">Selesai servis</button>` : `<button class="btn sm" data-mt="${a.idArmada}" data-v="1">Masuk servis</button>` }
  ], DB.d.armada)}</div>`;
  $$('[data-mt]').forEach(b => b.onclick = async () => {
    const r = await call('armada_maintenance', { idArmada: b.dataset.mt, on: b.dataset.v === '1' }, { btn: b });
    if (r) { toast(`${b.dataset.mt} → ${r.status}`); VIEWS['ops-armada'](); }
  });
};
VIEWS['ops-driver'] = () => {
  const jobs = d => DB.d.detailOrder.filter(x => x.idDriver === d.idDriver).map(x => ({ x, o: BIZ.order(x.idOrder) })).filter(j => j.o.statusOrder !== 'Canceled').sort((a, b) => b.o.tglMulaiSewa.localeCompare(a.o.tglMulaiSewa));
  $('#view').innerHTML = header('Jadwal Driver', 'Status penugasan mengikuti order yang dialokasikan.') + `<div class="card">${table([
    { h: 'ID', f: d => d.idDriver }, { h: 'Nama', f: d => `${esc(d.namaDriver)}<br><small>${d.noTelpDriver}</small>` },
    { h: 'Status', f: d => badge(d.statusPenugasan) },
    { h: 'Penugasan saat ini', f: d => d.tanggalMulaiPenugasan ? `${fmtDate(d.tanggalMulaiPenugasan)} – ${fmtDate(d.tanggalSelesaiPenugasan)}` : '<span class="muted">-</span>' },
    { h: 'Riwayat & jadwal', f: d => jobs(d).map(j => `<small>${j.o.idOrder} · ${(DB.get('armada', j.x.idArmada) || {}).noPolisi} · ${fmtDate(j.o.tglMulaiSewa)} ${badge(j.o.statusOrder)}</small>`).join('<br>') || '<span class="muted">-</span>' },
    { h: 'Jumlah tugas', num: true, f: d => jobs(d).length }
  ], DB.d.driver)}</div>`;
};

/* ---------- FINANCE ---------- */
VIEWS['fin-bayar'] = (params) => {
  const fs = params.get('s') || 'Menunggu Verifikasi';
  const list = DB.d.payment.filter(p => fs === 'Semua' || p.statusPembayaran === fs).sort((a, b) => b.tanggalBayar.localeCompare(a.tanggalBayar));
  const mode = role() === 'manajemen' ? 'mgr' : 'fin';
  $('#view').innerHTML = header('Verifikasi Pembayaran', 'Periksa bukti transfer, lalu verifikasi atau tolak.') + `
  <div class="pills">${[...ENUM.statusPembayaran, 'Semua'].map(k => `<a class="pill ${k === fs ? 'active' : ''}" href="#/fin-bayar?s=${encodeURIComponent(k)}">${k} <small>${DB.d.payment.filter(p => k === 'Semua' || p.statusPembayaran === k).length}</small></a>`).join('')}</div>
  <div class="card">${table([
    { h: 'ID', f: p => `<b>${p.idPayment}</b>` }, { h: 'Order', f: p => `<a href="#" data-open="${p.idOrder}">${p.idOrder}</a>` },
    { h: 'Klien', f: p => esc(DB.get('klien', BIZ.order(p.idOrder).idKlien).namaPerusahaan) },
    { h: 'Tanggal', f: p => fmtDate(p.tanggalBayar) }, { h: 'Jenis', f: p => p.jenisPembayaran }, { h: 'Metode', f: p => p.metodeBayar },
    { h: 'Jumlah', num: true, f: p => rp(p.jumlahBayar) }, { h: 'Bukti', f: buktiHTML },
    { h: 'Status', f: p => badge(p.statusPembayaran) },
    { h: '', f: p => p.statusPembayaran === 'Menunggu Verifikasi' ? `<div class="row-act"><button class="btn sm ok" data-pv="${p.idPayment}">Verifikasi</button><button class="btn sm danger" data-pr="${p.idPayment}">Tolak</button></div>` : '' }
  ], list, 'Tidak ada pembayaran pada filter ini')}</div>`;
  $$('[data-open]').forEach(a => a.onclick = e => { e.preventDefault(); orderModal(a.dataset.open, mode, () => VIEWS['fin-bayar'](params)); });
  const set = async (b, id, status) => { if (await call('payment_status', { idPayment: id, status }, { btn: b })) { toast(`${id} → ${status}`); VIEWS['fin-bayar'](params); } };
  $$('[data-pv]').forEach(b => b.onclick = () => set(b, b.dataset.pv, 'Berhasil'));
  $$('[data-pr]').forEach(b => b.onclick = () => set(b, b.dataset.pr, 'Ditolak'));
};
VIEWS['fin-piutang'] = () => {
  const list = DB.d.orders.filter(o => o.statusOrder !== 'Canceled').sort(byDateDesc);
  const tot = list.reduce((a, o) => a + BIZ.sisa(o), 0);
  const mode = MODE_BY_ROLE[role()];
  const late = list.filter(o => BIZ.dueState(BIZ.nextDue(o)) === 'late');
  $('#view').innerHTML = header('Piutang & Reminder', 'Sisa tagihan, tagihan berikutnya sesuai skema (DP/Full/Cicilan), dan kirim reminder ke klien.') + `
  <div class="kpis"><div class="kpi"><span>Total piutang</span><b>${rp(tot)}</b></div><div class="kpi"><span>Order belum lunas</span><b>${list.filter(o => BIZ.sisa(o) > 0).length}</b></div>
    <div class="kpi"><span>Tagihan terlambat</span><b class="${late.length ? 'red-t' : ''}">${late.length}</b></div><div class="kpi"><span>Reminder terkirim</span><b>${(DB.d.pengingat || []).length}</b></div></div>
  <div class="card">${table([
    { h: 'ID Order', f: o => `<a href="#" data-open="${o.idOrder}">${o.idOrder}</a>` }, { h: 'Klien', f: o => `${esc(DB.get('klien', o.idKlien).namaKlien)}<br><small>${esc(DB.get('klien', o.idKlien).namaPerusahaan)}</small>` },
    { h: 'Status', f: o => badge(o.statusOrder) }, { h: 'Skema', f: o => esc((BIZ.skema(o.idOrder) || {}).skema || '-') },
    { h: 'Total tagihan', num: true, f: o => rp(o.totalPrice) }, { h: 'Sudah dibayar', num: true, f: o => rp(BIZ.paid(o.idOrder)) },
    { h: 'Sisa tagihan', num: true, f: o => `<b class="${BIZ.sisa(o) ? 'red-t' : 'green-t'}">${rp(BIZ.sisa(o))}</b>` },
    { h: 'Tagihan berikutnya', f: o => { const d = BIZ.nextDue(o); if (!d) return '<span class="muted">Lunas</span>'; const s = BIZ.dueState(d); return `${esc(d.label)}<br><small>${rp(d.jumlah)}${d.jatuhTempo ? ` · ${fmtDate(d.jatuhTempo)}` : ''}</small> ${s === 'late' ? badge('Terlambat') : s === 'soon' ? badge('Segera') : ''}`; } },
    { h: 'Reminder', f: o => { const g = (DB.d.pengingat || []).filter(x => x.idOrder === o.idOrder); const last = g.map(x => x.tanggalKirim).sort().pop();
      return `${BIZ.sisa(o) > 0 ? `<button class="btn sm primary" data-rem="${o.idOrder}">Kirim reminder</button>` : ''}${last ? `<br><small>terakhir ${esc(last.slice(0, 10))} (${g.length}×)</small>` : ''}`; } }
  ], list)}</div>`;
  $$('[data-open]').forEach(a => a.onclick = e => { e.preventDefault(); orderModal(a.dataset.open, mode, VIEWS['fin-piutang']); });
  $$('[data-rem]').forEach(b => b.onclick = () => reminderModal(b.dataset.rem, () => { closeModal(); render(); }));
};

/* ---------- DASHBOARD (Manajemen & Marketing) ---------- */
VIEWS.dashboard = (params) => {
  const live = DB.d.orders.filter(o => o.statusOrder !== 'Canceled');
  const dts = live.flatMap(o => [o.tglMulaiSewa, o.tglSelesaiSewa]).sort();
  const p0 = params.get('from') || (dts[0] ? dts[0].slice(0, 8) + '01' : today());
  const lastD = dts[dts.length - 1] || today(); const ed = new Date(+lastD.slice(0, 4), +lastD.slice(5, 7), 0);
  const p1 = params.get('to') || `${ed.getFullYear()}-${pad(ed.getMonth() + 1, 2)}-${pad(ed.getDate(), 2)}`;
  const periodDays = p1 >= p0 ? days(p0, p1) : 1;

  const revenue = DB.d.payment.filter(p => p.statusPembayaran === 'Berhasil').reduce((a, p) => a + p.jumlahBayar, 0);
  const piutang = live.reduce((a, o) => a + BIZ.sisa(o), 0);
  const aktif = live.filter(o => ['Pending', 'Confirmed', 'In-Progress'].includes(o.statusOrder)).length;
  const cancelRate = DB.d.orders.length ? DB.d.orders.filter(o => o.statusOrder === 'Canceled').length / DB.d.orders.length * 100 : 0;

  const perKat = {}; const perLay = {};
  for (const d of DB.d.detailOrder) {
    const o = BIZ.order(d.idOrder); if (!o || o.statusOrder === 'Canceled') continue;
    const k = DB.get('kategoriArmada', DB.get('armada', d.idArmada).idKategoriArmada).namaKategoriArmada;
    perKat[k] = (perKat[k] || 0) + BIZ.subtotal(d);
    const l = DB.get('jenisLayanan', o.idJenisLayanan).namaJenisLayanan; perLay[l] = (perLay[l] || 0) + BIZ.subtotal(d);
  }
  const util = DB.d.armada.map(a => {
    let hari = 0;
    for (const d of DB.d.detailOrder.filter(x => x.idArmada === a.idArmada)) {
      const o = BIZ.order(d.idOrder); if (o.statusOrder === 'Canceled') continue;
      const s = o.tglMulaiSewa > p0 ? o.tglMulaiSewa : p0, e = o.tglSelesaiSewa < p1 ? o.tglSelesaiSewa : p1;
      if (s <= e) hari += days(s, e);
    }
    return { a, hari, pct: hari / periodDays * 100 };
  }).sort((x, y) => y.pct - x.pct);
  const avgUtil = util.length ? util.reduce((s, u) => s + u.pct, 0) / util.length : 0;
  const tren = {}; for (const o of live) { const m = o.tanggalOrder.slice(0, 7); tren[m] = tren[m] || { n: 0, v: 0 }; tren[m].n++; tren[m].v += o.totalPrice; }
  const top = Object.values(live.reduce((m, o) => { const k = DB.get('klien', o.idKlien); m[k.idKlien] = m[k.idKlien] || { k, n: 0, v: 0, last: '' }; m[k.idKlien].n++; m[k.idKlien].v += o.totalPrice; if (o.tanggalOrder > m[k.idKlien].last) m[k.idKlien].last = o.tanggalOrder; return m; }, {})).sort((a, b) => b.v - a.v);
  const drvLoad = DB.d.driver.map(d => ({ label: d.namaDriver, value: DB.d.detailOrder.filter(x => x.idDriver === d.idDriver && BIZ.order(x.idOrder).statusOrder !== 'Canceled').length })).sort((a, b) => b.value - a.value);
  const bulan = m => new Date(m + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

  $('#view').innerHTML = header('Dashboard') + `
  <div class="kpis">
    <div class="kpi"><span>Pendapatan terverifikasi</span><b>${rp(revenue)}</b></div>
    <div class="kpi"><span>Total piutang</span><b>${rp(piutang)}</b></div>
    <div class="kpi"><span>Order aktif</span><b>${aktif}</b></div>
    <div class="kpi"><span>Rata-rata utilisasi armada</span><b>${avgUtil.toFixed(1)}%</b></div>
    <div class="kpi"><span>Tingkat pembatalan</span><b>${cancelRate.toFixed(1)}%</b></div>
  </div>
  <div class="dash">
    <section class="card"><h3>Pendapatan per kategori armada</h3>${bars(Object.entries(perKat).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value), rp)}</section>
    <section class="card"><h3>Pendapatan per jenis layanan</h3>${bars(Object.entries(perLay).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value), rp)}</section>
    <section class="card"><h3>Tren nilai order per bulan</h3>${bars(Object.keys(tren).sort().map(m => ({ label: `${bulan(m)} (${tren[m].n} order)`, value: tren[m].v })), rp)}</section>
    <section class="card"><h3>Beban kerja driver</h3>${bars(drvLoad, v => v + ' tugas')}</section>
    <section class="card span2"><div class="card-head"><h3>Utilisasi armada</h3>
      <form id="f-period" class="inline"><label>Dari <input type="date" name="from" value="${p0}"></label><label>Sampai <input type="date" name="to" value="${p1}"></label><button class="btn sm">Terapkan</button></form></div>
      <p class="hint">Periode ${fmtDate(p0)} – ${fmtDate(p1)} (${periodDays} hari). Utilisasi = hari tersewa ÷ hari periode × 100.</p>
      ${table([{ h: 'Armada', f: u => `${esc(u.a.namaArmada)} <small>${u.a.idArmada}</small>` }, { h: 'Status', f: u => badge(u.a.statusKetersediaan) }, { h: 'Hari tersewa', num: true, f: u => u.hari }, { h: 'Utilisasi', f: u => `<div class="mini"><div style="width:${Math.min(100, u.pct)}%"></div></div> ${u.pct.toFixed(1)}%` }], util)}
      <p class="insight">${util.filter(u => u.hari === 0).length} unit belum pernah disewa pada periode ini. Pertimbangkan promosi, kontrak jangka panjang, atau evaluasi jumlah armada.</p></section>
    <section class="card span2"><h3>Klien dengan nilai order tertinggi</h3>${table([{ h: 'Perusahaan', f: t => esc(t.k.namaPerusahaan) }, { h: 'Jumlah order', num: true, f: t => t.n }, { h: 'Nilai order', num: true, f: t => rp(t.v) }, { h: 'Order terakhir', f: t => fmtDate(t.last) }], top.slice(0, 8))}</section>
  </div>`;
  $('#f-period').onsubmit = e => { e.preventDefault(); go(`dashboard?from=${e.target.from.value}&to=${e.target.to.value}`); };
};

/* =========================================================
   DRIVER & KLAIM ASURANSI
   ========================================================= */
/* klaim -> armada (asuransi melekat per mobil) dan driver pengaju */
function klaimInfo(k) {
  return { a: DB.get('armada', k.idArmada) || {}, dr: DB.get('driver', k.idDriver) || {} };
}
const byKlaimDesc = (a, b) => b.tanggalPengajuan.localeCompare(a.tanggalPengajuan) || b.idKlaim.localeCompare(a.idKlaim);
const canKlaim = o => ['In-Progress', 'Completed'].includes(o.statusOrder);

function klaimTable(list, mode) {
  return table([
    { h: 'ID Klaim', f: k => `<b>${k.idKlaim}</b><br><small>diajukan ${fmtDate(k.tanggalPengajuan)}</small>` },
    ...(mode === 'staff' ? [{ h: 'Driver', f: k => { const { dr } = klaimInfo(k); return `${esc(dr.namaDriver)}<br><small>${dr.idDriver} · ${dr.noTelpDriver}</small>`; } }] : []),
    { h: 'Armada', f: k => { const { a } = klaimInfo(k); return `${esc(a.namaArmada)}<br><small>${k.idArmada} · ${a.noPolisi}</small>`; } },
    { h: 'Kejadian', f: k => `${esc(k.jenisKejadian)}<br><small>${fmtDate(k.tanggalKejadian)}</small>` },
    { h: 'Estimasi kerugian', num: true, f: k => k.estimasiKerugian ? rp(k.estimasiKerugian) : '<span class="muted">-</span>' },
    { h: 'Disetujui', num: true, f: k => k.nilaiDisetujui ? `<b class="green-t">${rp(k.nilaiDisetujui)}</b>` : '<span class="muted">-</span>' },
    { h: 'Status', f: k => badge(k.statusKlaim) },
    { h: '', f: k => `<button class="btn sm" data-klaim="${k.idKlaim}">Detail</button>` }
  ], list, 'Belum ada klaim asuransi');
}
function bindKlaim(el, mode, refresh) { el.querySelectorAll('[data-klaim]').forEach(b => b.onclick = () => klaimModal(b.dataset.klaim, mode, refresh)); }

function klaimModal(idKlaim, mode, refresh) {
  const k = DB.get('klaim', idKlaim);
  const { a, dr } = klaimInfo(k);
  const st = k.idStaff ? DB.get('staff', k.idStaff) : null;
  let html = `<div class="kv">
    <div><span>Status</span>${badge(k.statusKlaim)}</div>
    <div><span>Driver</span>${esc(dr.namaDriver)} <small>(${dr.idDriver} · ${dr.noTelpDriver})</small></div>
    <div><span>Armada</span>${esc(a.namaArmada)} <small>(${k.idArmada} · ${a.noPolisi})</small></div>
    <div><span>Jenis kejadian</span>${esc(k.jenisKejadian)}</div>
    <div><span>Tanggal kejadian</span>${fmtDate(k.tanggalKejadian)}</div>
    <div><span>Tanggal pengajuan</span>${fmtDate(k.tanggalPengajuan)}</div>
    <div><span>Lokasi kejadian</span>${esc(k.lokasiKejadian)}</div>
    <div><span>Estimasi kerugian</span>${k.estimasiKerugian ? rp(k.estimasiKerugian) : '-'}</div>
    <div><span>Bukti kejadian</span>${buktiKlaimHTML(k)}</div>
  </div>
  <h4>Kronologi</h4><p class="kronologi">${esc(k.kronologi)}</p>
  <h4>Hasil pemeriksaan</h4><div class="kv">
    <div><span>${k.statusKlaim === 'Diajukan' ? 'Staff penanggung jawab' : 'Diperiksa oleh'}</span>${st ? `${esc(st.namaStaff)} <small>(${st.idStaff})</small>` : (k.idStaff ? 'Tim Kuda Kencana' : '<span class="muted">Belum diperiksa</span>')}</div>
    <div><span>Nilai disetujui</span>${k.nilaiDisetujui ? `<b class="green-t">${rp(k.nilaiDisetujui)}</b>` : '-'}</div>
    <div><span>Catatan</span>${k.catatanStaff ? esc(k.catatanStaff) : '-'}</div>
  </div>`;
  if (mode === 'staff' && ['Diajukan', 'Diproses'].includes(k.statusKlaim)) {
    const proses = k.statusKlaim === 'Diproses';
    html += `<form id="f-klaim-st" class="grid-form boxed" novalidate>
      ${proses ? `<label>Nilai klaim disetujui (Rp)<input name="nilai" type="number" min="1" step="1" value="${k.estimasiKerugian || ''}"></label>` : ''}
      <label class="${proses ? '' : 'full'}">Catatan <small>(wajib bila ditolak)</small><input name="catatan" maxlength="255" placeholder="mis. hasil survei, nomor polis, alasan penolakan"></label>
      <div class="form-err full"></div>
      <div class="actions full">${proses ? `<button type="button" class="btn ok" data-ks="Disetujui">Setujui klaim</button>` : `<button type="button" class="btn primary" data-ks="Diproses">Proses klaim</button>`}<button type="button" class="btn danger" data-ks="Ditolak">Tolak</button></div>
    </form>`;
  }
  openModal(`Klaim Asuransi ${k.idKlaim}`, html, true);
  const f = dlg().querySelector('#f-klaim-st');
  if (f) f.querySelectorAll('[data-ks]').forEach(b => b.onclick = async () => {
    const status = b.dataset.ks;
    if (status === 'Ditolak' && !confirm('Tolak klaim ini?')) return;
    const r = await call('klaim_status', { idKlaim, status, catatan: f.catatan.value.trim(), nilai: f.nilai ? f.nilai.value.trim() : '' }, { err: f.querySelector('.form-err'), btn: b });
    if (r) { toast(`${idKlaim} → ${status}`); refresh && refresh(); klaimModal(idKlaim, mode, refresh); }
  });
}

function klaimForm(preIdDetail, done) {
  const tasks = DB.d.detailOrder.map(d => ({ d, o: BIZ.order(d.idOrder), a: DB.get('armada', d.idArmada) })).filter(t => t.o && canKlaim(t.o)).sort((x, y) => y.o.tglMulaiSewa.localeCompare(x.o.tglMulaiSewa));
  if (!tasks.length) { openModal('Ajukan klaim asuransi', `<div class="empty">Klaim hanya bisa diajukan untuk tugas yang sedang berjalan (In-Progress) atau sudah selesai. Saat ini belum ada tugas seperti itu.</div>`); return; }
  const t = today();
  openModal('Ajukan klaim asuransi', `<form id="f-klaim" class="grid-form" novalidate>
    <label class="full">Armada yang mengalami kejadian <span class="req">*</span><small>(dari tugas Anda)</small><select name="idDetail">${tasks.map(x => `<option value="${x.d.idDetail}" ${x.d.idDetail === preIdDetail ? 'selected' : ''}>${esc(x.a.namaArmada)} (${x.a.noPolisi}) · tugas ${x.o.idOrder} · ${fmtDate(x.o.tglMulaiSewa)}–${fmtDate(x.o.tglSelesaiSewa)}</option>`).join('')}</select></label>
    <label>Tanggal kejadian <span class="req">*</span><input name="tanggalKejadian" type="date"></label>
    <label>Jenis kejadian <span class="req">*</span><select name="jenisKejadian">${ENUM.jenisKejadian.map(j => `<option>${j}</option>`).join('')}</select></label>
    <label class="full">Lokasi kejadian <span class="req">*</span><input name="lokasiKejadian" maxlength="255" placeholder="mis. Tol Cikampek KM 34 arah Karawang"></label>
    <label class="full">Kronologi <span class="req">*</span><small>(min. 20 karakter)</small><textarea name="kronologi" rows="4" maxlength="1000" placeholder="Ceritakan apa yang terjadi, kerusakan, kondisi muatan/penumpang, dan ada tidaknya korban"></textarea></label>
    <label>Estimasi kerugian (Rp) <small>(opsional)</small><input name="estimasiKerugian" type="number" min="1" step="1"></label>
    <label>Foto/dokumen bukti <span class="req">*</span><small>(JPG/PNG/WEBP/PDF, maks 5 MB)</small><input name="bukti" type="file" accept="image/*,.pdf"></label>
    <p class="hint full">Utamakan keselamatan: hubungi Tim Operasional dan pihak berwajib (bila perlu) sebelum mengisi klaim. Lampirkan foto kerusakan, surat keterangan polisi, atau kwitansi bengkel.</p>
    <div class="form-err full"></div>
    <div class="actions full"><button class="btn primary">Kirim klaim</button></div>
  </form>`, true);
  const f = $('#f-klaim');
  const setRange = () => {
    const x = tasks.find(x => String(x.d.idDetail) === f.idDetail.value);
    const max = x.o.tglSelesaiSewa < t ? x.o.tglSelesaiSewa : t;
    f.tanggalKejadian.min = x.o.tglMulaiSewa; f.tanggalKejadian.max = max;
    if (!f.tanggalKejadian.value || f.tanggalKejadian.value < f.tanggalKejadian.min || f.tanggalKejadian.value > max) f.tanggalKejadian.value = max >= x.o.tglMulaiSewa ? max : '';
  };
  f.idDetail.onchange = setRange; setRange();
  f.onsubmit = async e => {
    e.preventDefault();
    const r = await call('klaim_add', new FormData(f), { err: f.querySelector('.form-err'), btn: submitBtn(f) });
    if (!r) return;
    toast(`Klaim ${r.idKlaim} terkirim, menunggu pemeriksaan`);
    done && done();
    klaimModal(r.idKlaim, 'driver', done);
  };
}

VIEWS['drv-tugas'] = () => {
  const u = me();
  const tasks = DB.d.detailOrder.map(d => ({ d, o: BIZ.order(d.idOrder), a: DB.get('armada', d.idArmada) })).filter(t => t.o && t.o.statusOrder !== 'Canceled')
    .sort((x, y) => y.o.tglMulaiSewa.localeCompare(x.o.tglMulaiSewa));
  const aktif = tasks.filter(t => ['Pending', 'Confirmed', 'In-Progress'].includes(t.o.statusOrder));
  const cards = tasks.map(({ d, o, a }) => {
    const kl = DB.get('klien', o.idKlien) || {}, jl = DB.get('jenisLayanan', o.idJenisLayanan) || {};
    const nKlaim = DB.d.klaim.filter(k => k.idArmada === d.idArmada).length;
    return `<article class="card job">
      ${carouselHTML(a.fotoArmada ? [{ pathFoto: a.fotoArmada }] : [], a.namaArmada)}
      <div class="job-head"><b>${o.idOrder}</b>${badge(o.statusOrder)}</div>
      <div><b>${esc(a.namaArmada)}</b> <small class="muted">${a.noPolisi}</small></div>
      <div class="muted">${esc(kl.namaPerusahaan)} · ${esc(jl.namaJenisLayanan)}</div>
      <div>${fmtDate(o.tglMulaiSewa)} – ${fmtDate(o.tglSelesaiSewa)} <small class="muted">(${BIZ.lama(o)} hari)</small></div>
      <div class="muted">${esc(o.lokasiJemput)} → ${esc(o.lokasiTujuan)}</div>
      <small>Kontak klien: ${esc(kl.namaKlien)} · ${esc(kl.noTelp)}</small>
      ${canKlaim(o) ? `<button class="btn block" data-new-klaim="${d.idDetail}">Ajukan klaim asuransi${nKlaim ? ` <small>(${nKlaim} klaim)</small>` : ''}</button>` : ''}
    </article>`;
  }).join('');
  $('#view').innerHTML = header(`Halo, ${esc(u.namaDriver)}`, 'Daftar tugas yang dialokasikan Tim Operasional untuk Anda.') + `
  <div class="kpis">
    <div class="kpi"><span>Status penugasan</span><b>${badge(u.statusPenugasan)}</b></div>
    <div class="kpi"><span>Tugas aktif</span><b>${aktif.length}</b></div>
    <div class="kpi"><span>Total tugas</span><b>${tasks.length}</b></div>
    <div class="kpi"><span>Klaim menunggu</span><b>${DB.d.klaim.filter(k => ['Diajukan', 'Diproses'].includes(k.statusKlaim)).length}</b></div>
  </div>` + (cards ? `<div class="cards">${cards}</div>` : '<div class="card empty">Belum ada tugas untuk Anda</div>');
  $$('[data-new-klaim]').forEach(b => b.onclick = () => klaimForm(+b.dataset.newKlaim, VIEWS['drv-tugas']));
};

VIEWS['drv-klaim'] = () => {
  const list = [...DB.d.klaim].sort(byKlaimDesc);
  $('#view').innerHTML = header('Klaim Asuransi', 'Ajukan klaim bila terjadi kecelakaan atau kejadian tak terduga saat bertugas, lalu pantau statusnya.', `<button class="btn primary" id="new-klaim">+ Ajukan klaim</button>`) + `
  <div class="kpis">${ENUM.statusKlaim.map(s => `<div class="kpi"><span>${s}</span><b>${list.filter(k => k.statusKlaim === s).length}</b></div>`).join('')}</div>
  <div class="card">${klaimTable(list, 'driver')}</div>
  <p class="hint">Alur: <b>Diajukan</b> → <b>Diproses</b> (diperiksa Tim Operasional/Finance) → <b>Disetujui</b> atau <b>Ditolak</b>.</p>`;
  $('#new-klaim').onclick = () => klaimForm(null, VIEWS['drv-klaim']);
  bindKlaim($('#view'), 'driver', VIEWS['drv-klaim']);
};

VIEWS.klaim = (params) => {
  const fs = params.get('s') || 'Perlu tindakan';
  const filt = { 'Perlu tindakan': k => ['Diajukan', 'Diproses'].includes(k.statusKlaim) };
  ENUM.statusKlaim.forEach(s => filt[s] = k => k.statusKlaim === s);
  filt.Semua = () => true;
  const list = DB.d.klaim.filter(filt[fs] || filt['Perlu tindakan']).sort(byKlaimDesc);
  const setuju = DB.d.klaim.filter(k => k.statusKlaim === 'Disetujui').reduce((s, k) => s + k.nilaiDisetujui, 0);
  $('#view').innerHTML = header('Klaim Asuransi Driver', 'Periksa klaim yang diajukan driver: proses, lalu setujui atau tolak.') + `
  <div class="kpis">
    <div class="kpi"><span>Perlu tindakan</span><b>${DB.d.klaim.filter(filt['Perlu tindakan']).length}</b></div>
    <div class="kpi"><span>Total klaim</span><b>${DB.d.klaim.length}</b></div>
    <div class="kpi"><span>Nilai klaim disetujui</span><b>${rp(setuju)}</b></div>
  </div>
  <div class="pills">${Object.keys(filt).map(k => `<a class="pill ${k === fs ? 'active' : ''}" href="#/klaim?s=${encodeURIComponent(k)}">${k} <small>${DB.d.klaim.filter(filt[k]).length}</small></a>`).join('')}</div>
  <div class="card">${klaimTable(list, 'staff')}</div>
  <p class="hint">Bila armada rusak, masukkan unit ke servis lewat menu Status Armada agar tidak dialokasikan ke order lain.</p>`;
  bindKlaim($('#view'), 'staff', () => VIEWS.klaim(params));
};

/* ---------- NOTIFIKASI STAFF: ikon lonceng di pojok kanan atas ---------- */
const BELL_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-1.7 1.7A1 1 0 0 0 4 19.4h16a1 1 0 0 0 .7-1.7Z"/></svg>';
function bellHTML(r) {
  const n = staffNotifs(r).filter(x => x.lvl !== 'info').length;
  return `<div class="topbar no-print"><div class="bell-wrap">
    <button class="bell" id="bell" aria-label="Notifikasi${n ? ` (${n} perlu dicek)` : ''}" aria-expanded="false">${BELL_SVG}${n ? `<span class="bell-count">${n}</span>` : ''}</button>
    <div class="notif-pop" id="notif-pop" hidden></div></div></div>`;
}
function notifListHTML(r) {
  const list = staffNotifs(r), lvlTxt = { danger: 'Mendesak', warn: 'Perlu dicek', info: 'Info' };
  if (!list.length) return '<div class="empty">Tidak ada yang perlu dicek. Semua beres 👍</div>';
  return [...new Set(list.map(n => n.cat))].map(c => `<div class="notif-cat">${esc(c)}</div>${list.filter(n => n.cat === c).map(n => `
    <div class="notif ${n.lvl}">
      <span class="lvl ${n.lvl}">${n.lvl === 'danger' ? '!' : n.lvl === 'warn' ? '•' : 'i'}</span>
      <div class="notif-body"><b>${esc(n.text)}</b><small><span class="lvl-txt">${lvlTxt[n.lvl]}</span> · ${esc(n.sub || '')}</small>
        <div class="row-act">
          ${n.order ? `<button class="btn sm" data-open="${n.order}">Buka order</button>` : ''}
          ${n.remind && CAN_REMIND.includes(r) ? `<button class="btn sm primary" data-rem="${n.order}">Kirim reminder</button>` : ''}
          ${n.klaim ? `<button class="btn sm" data-klaim="${n.klaim}">Periksa klaim</button>` : ''}
          ${n.route ? `<a class="btn sm" href="#/${n.route}">Lihat</a>` : ''}
        </div></div>
    </div>`).join('')}`).join('');
}
function bindBell(r) {
  const bell = $('#bell'), pop = $('#notif-pop'); if (!bell) return;
  const close = () => { pop.hidden = true; bell.setAttribute('aria-expanded', 'false'); };
  bell.onclick = e => {
    e.stopPropagation();
    if (!pop.hidden) return close();
    const list = staffNotifs(r);
    pop.innerHTML = `<div class="pop-head"><b>Notifikasi</b><small class="muted">${ROLE_LABEL[r]} · ${fmtDate(today())} · ${list.filter(n => n.lvl === 'danger').length} mendesak, ${list.filter(n => n.lvl === 'warn').length} perlu dicek</small></div><div class="pop-body">${notifListHTML(r)}</div>`;
    pop.hidden = false; bell.setAttribute('aria-expanded', 'true');
    const after = () => { closeModal(); render(); };
    bindOpen(pop, MODE_BY_ROLE[r], after);
    bindKlaim(pop, 'staff', after);
    pop.querySelectorAll('[data-rem]').forEach(b => b.onclick = () => { close(); reminderModal(b.dataset.rem, after); });
    pop.querySelectorAll('[data-open],[data-klaim],a').forEach(b => b.addEventListener('click', close));
  };
  pop.onclick = e => e.stopPropagation();
  document.onclick = close;
  document.onkeydown = e => { if (e.key === 'Escape') close(); };
}

/* ---------- LAPORAN (semua staff) ---------- */
VIEWS.laporan = (params) => {
  const r = role(), t = today();
  const defJenis = { finance: 'keuangan', cs: 'order', operasional: 'operasional', marketing: 'order', manajemen: 'lengkap' }[r];
  const jenis = ['lengkap', 'keuangan', 'order', 'operasional'].includes(params.get('j')) ? params.get('j') : defJenis;
  const dts = DB.d.orders.map(o => o.tanggalOrder).sort();
  const p0 = params.get('from') || (dts[0] ? dts[0].slice(0, 8) + '01' : t.slice(0, 8) + '01');
  const p1 = params.get('to') || t;
  const inP = d => d && d >= p0 && d <= p1;
  const months = monthsBetween(p0, p1 >= p0 ? p1 : p0);
  const show = s => jenis === 'lengkap' || jenis === s;
  const mode = MODE_BY_ROLE[r];
  const ords = DB.d.orders.filter(o => inP(o.tanggalOrder)).sort(byDateDesc);
  const pays = DB.d.payment.filter(p => inP(p.tanggalBayar)).sort((a, b) => b.tanggalBayar.localeCompare(a.tanggalBayar));
  const klaims = DB.d.klaim.filter(k => inP(k.tanggalPengajuan)).sort(byKlaimDesc);
  const ok = pays.filter(p => p.statusPembayaran === 'Berhasil');
  const live = ords.filter(o => o.statusOrder !== 'Canceled');
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const kl = o => (DB.get('klien', o.idKlien) || {}).namaPerusahaan || o.idKlien;
  const periodDays = p1 >= p0 ? days(p0, p1) : 1;
  const util = DB.d.armada.map(a => {
    let hari = 0;
    for (const d of DB.d.detailOrder.filter(x => x.idArmada === a.idArmada)) {
      const o = BIZ.order(d.idOrder); if (!o || o.statusOrder === 'Canceled') continue;
      const s = o.tglMulaiSewa > p0 ? o.tglMulaiSewa : p0, e = o.tglSelesaiSewa < p1 ? o.tglSelesaiSewa : p1;
      if (s <= e) hari += days(s, e);
    }
    return { a, hari, pct: hari / periodDays * 100 };
  }).sort((x, y) => y.pct - x.pct);
  const piutang = DB.d.orders.filter(o => o.statusOrder !== 'Canceled' && BIZ.sisa(o) > 0);
  const grp = (arr, key, val) => Object.entries(arr.reduce((m, x) => { const k = key(x); m[k] = (m[k] || 0) + val(x); return m; }, {})).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  let html = '';
  if (show('keuangan')) {
    html += `${jenis === 'lengkap' ? '<h3 class="rep-title">Laporan Keuangan</h3>' : ''}
    <div class="kpis">
      <div class="kpi"><span>Pendapatan diterima (terverifikasi)</span><b>${rp(sum(ok, p => p.jumlahBayar))}</b></div>
      <div class="kpi"><span>Menunggu verifikasi</span><b>${rp(sum(pays.filter(p => p.statusPembayaran === 'Menunggu Verifikasi'), p => p.jumlahBayar))}</b></div>
      <div class="kpi"><span>Total piutang saat ini</span><b>${rp(sum(piutang, o => BIZ.sisa(o)))}</b></div>
      <div class="kpi"><span>Tagihan terlambat</span><b>${piutang.filter(o => BIZ.dueState(BIZ.nextDue(o)) === 'late').length} order</b></div>
    </div>
    <div class="dash">
      <section class="card span2"><h3>Pendapatan terverifikasi per bulan</h3>${colChart(months.map(m => ({ label: bulanLabel(m), value: sum(ok.filter(p => p.tanggalBayar.startsWith(m)), p => p.jumlahBayar) })), rp, rpShort)}</section>
      <section class="card"><h3>Pendapatan per metode bayar</h3>${bars(grp(ok, p => p.metodeBayar, p => p.jumlahBayar), rp)}</section>
      <section class="card"><h3>Pendapatan per jenis pembayaran</h3>${bars(grp(ok, p => p.jenisPembayaran, p => p.jumlahBayar), rp)}</section>
      <section class="card span2"><div class="card-head"><h3>Daftar pembayaran</h3><button class="btn sm no-print" data-csv="pay">Unduh Excel (CSV)</button></div>${table([
        { h: 'ID', f: p => p.idPayment }, { h: 'Order', f: p => p.idOrder }, { h: 'Klien', f: p => esc(kl(BIZ.order(p.idOrder))) }, { h: 'Tanggal', f: p => fmtDate(p.tanggalBayar) },
        { h: 'Jenis', f: p => p.jenisPembayaran }, { h: 'Metode', f: p => p.metodeBayar }, { h: 'Jumlah', num: true, f: p => rp(p.jumlahBayar) }, { h: 'Status', f: p => badge(p.statusPembayaran) }], pays, 'Tidak ada pembayaran pada periode ini')}</section>
      <section class="card span2"><div class="card-head"><h3>Piutang & tagihan berikutnya</h3><button class="btn sm no-print" data-csv="piu">Unduh Excel (CSV)</button></div>${table([
        { h: 'Order', f: o => o.idOrder }, { h: 'Klien', f: o => esc(kl(o)) }, { h: 'Skema', f: o => esc((BIZ.skema(o.idOrder) || {}).skema || '-') },
        { h: 'Total', num: true, f: o => rp(o.totalPrice) }, { h: 'Terbayar', num: true, f: o => rp(BIZ.paid(o.idOrder)) }, { h: 'Sisa', num: true, f: o => rp(BIZ.sisa(o)) },
        { h: 'Tagihan berikutnya', f: o => { const d = BIZ.nextDue(o); return d ? `${esc(d.label)} · ${rp(d.jumlah)}${d.jatuhTempo ? `<br><small>jatuh tempo ${fmtDate(d.jatuhTempo)}</small>` : ''} ${BIZ.dueState(d) === 'late' ? badge('Terlambat') : ''}` : '-'; } }], piutang, 'Tidak ada piutang')}</section>
    </div>`;
  }
  if (show('order')) {
    html += `${jenis === 'lengkap' ? '<h3 class="rep-title">Laporan Order</h3>' : ''}
    <div class="kpis">
      <div class="kpi"><span>Jumlah order</span><b>${ords.length}</b></div>
      <div class="kpi"><span>Nilai order (tanpa batal)</span><b>${rp(sum(live, o => o.totalPrice))}</b></div>
      <div class="kpi"><span>Rata-rata nilai order</span><b>${rp(live.length ? sum(live, o => o.totalPrice) / live.length : 0)}</b></div>
      <div class="kpi"><span>Tingkat pembatalan</span><b>${(ords.length ? ords.filter(o => o.statusOrder === 'Canceled').length / ords.length * 100 : 0).toFixed(1)}%</b></div>
    </div>
    <div class="dash">
      <section class="card span2"><h3>Jumlah order per bulan</h3>${colChart(months.map(m => ({ label: bulanLabel(m), value: ords.filter(o => o.tanggalOrder.startsWith(m)).length })), v => v + ' order', v => Number.isInteger(v) ? String(v) : '')}</section>
      <section class="card"><h3>Order per status</h3>${bars(ENUM.statusOrder.map(s => ({ label: s, value: ords.filter(o => o.statusOrder === s).length })).filter(x => x.value), v => v + ' order')}</section>
      <section class="card"><h3>Nilai order per jenis layanan</h3>${bars(grp(live, o => DB.get('jenisLayanan', o.idJenisLayanan).namaJenisLayanan, o => o.totalPrice), rp)}</section>
      <section class="card span2"><h3>Klien dengan nilai order tertinggi</h3>${bars(grp(live, o => kl(o), o => o.totalPrice).slice(0, 8), rp)}</section>
      <section class="card span2"><div class="card-head"><h3>Daftar order</h3><button class="btn sm no-print" data-csv="ord">Unduh Excel (CSV)</button></div>${table([
        { h: 'ID', f: o => `<a href="#" data-open="${o.idOrder}">${o.idOrder}</a>` }, { h: 'Tanggal', f: o => fmtDate(o.tanggalOrder) }, { h: 'Klien', f: o => esc(kl(o)) },
        { h: 'Layanan', f: o => esc(DB.get('jenisLayanan', o.idJenisLayanan).namaJenisLayanan) }, { h: 'Periode sewa', f: o => `${fmtDate(o.tglMulaiSewa)} – ${fmtDate(o.tglSelesaiSewa)}` },
        { h: 'Total', num: true, f: o => rp(o.totalPrice) }, { h: 'Status', f: o => badge(o.statusOrder) }], ords, 'Tidak ada order pada periode ini')}</section>
    </div>`;
  }
  if (show('operasional')) {
    const setuju = klaims.filter(k => k.statusKlaim === 'Disetujui');
    html += `${jenis === 'lengkap' ? '<h3 class="rep-title">Laporan Operasional</h3>' : ''}
    <div class="kpis">
      <div class="kpi"><span>Rata-rata utilisasi armada</span><b>${(util.length ? sum(util, u => u.pct) / util.length : 0).toFixed(1)}%</b></div>
      <div class="kpi"><span>Unit tidak tersewa</span><b>${util.filter(u => !u.hari).length} dari ${util.length}</b></div>
      <div class="kpi"><span>Klaim asuransi</span><b>${klaims.length}</b></div>
      <div class="kpi"><span>Nilai klaim disetujui</span><b>${rp(sum(setuju, k => k.nilaiDisetujui))}</b></div>
    </div>
    <div class="dash">
      <section class="card span2"><h3>Utilisasi armada (hari tersewa ÷ ${periodDays} hari periode)</h3>${bars(util.map(u => ({ label: `${u.a.namaArmada} (${u.a.noPolisi})`, value: Math.round(u.pct * 10) / 10 })), v => v.toLocaleString('id-ID') + '%')}</section>
      <section class="card"><h3>Beban kerja driver</h3>${bars(DB.d.driver.map(d => ({ label: d.namaDriver, value: DB.d.detailOrder.filter(x => x.idDriver === d.idDriver && inP(BIZ.order(x.idOrder).tanggalOrder) && BIZ.order(x.idOrder).statusOrder !== 'Canceled').length })).sort((a, b) => b.value - a.value), v => v + ' tugas')}</section>
      <section class="card"><h3>Klaim per jenis kejadian</h3>${bars(grp(klaims, k => k.jenisKejadian, () => 1), v => v + ' klaim')}</section>
      <section class="card span2"><div class="card-head"><h3>Daftar klaim asuransi</h3><button class="btn sm no-print" data-csv="klm">Unduh Excel (CSV)</button></div>${table([
        { h: 'ID', f: k => k.idKlaim }, { h: 'Diajukan', f: k => fmtDate(k.tanggalPengajuan) }, { h: 'Armada', f: k => `${esc((DB.get('armada', k.idArmada) || {}).namaArmada || k.idArmada)}` },
        { h: 'Driver', f: k => esc((DB.get('driver', k.idDriver) || {}).namaDriver || k.idDriver) }, { h: 'Kejadian', f: k => esc(k.jenisKejadian) },
        { h: 'Estimasi', num: true, f: k => k.estimasiKerugian ? rp(k.estimasiKerugian) : '-' }, { h: 'Disetujui', num: true, f: k => k.nilaiDisetujui ? rp(k.nilaiDisetujui) : '-' }, { h: 'Status', f: k => badge(k.statusKlaim) }], klaims, 'Tidak ada klaim pada periode ini')}</section>
    </div>`;
  }
  const jl = { lengkap: 'Lengkap', keuangan: 'Keuangan', order: 'Order', operasional: 'Operasional' };
  $('#view').innerHTML = header(`Laporan ${jl[jenis]}`, `Periode ${fmtDate(p0)} – ${fmtDate(p1)}. Grafik dan tabel dihitung langsung dari database.`,
    `<div class="row-act no-print"><button class="btn primary" id="print">Cetak / Simpan PDF</button></div>`) + `
  <form id="f-rep" class="card rep-filter no-print">
    <label>Jenis laporan<select name="j">${Object.entries(jl).map(([k, v]) => `<option value="${k}" ${k === jenis ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Dari<input type="date" name="from" value="${p0}"></label>
    <label>Sampai<input type="date" name="to" value="${p1}"></label>
    <div class="row-act"><button class="btn primary">Tampilkan</button><button type="button" class="btn" data-preset="month">Bulan ini</button><button type="button" class="btn" data-preset="year">Tahun ini</button></div>
  </form>` + html;
  const f = $('#f-rep');
  const goRep = (j, a, b) => go(`laporan?j=${j}&from=${a}&to=${b}`);
  f.onsubmit = e => { e.preventDefault(); if (f.to.value < f.from.value) { toast('Tanggal "sampai" tidak boleh sebelum "dari"', 'err'); return; } goRep(f.j.value, f.from.value, f.to.value); };
  f.j.onchange = () => goRep(f.j.value, f.from.value, f.to.value);
  f.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => goRep(f.j.value, b.dataset.preset === 'month' ? t.slice(0, 8) + '01' : t.slice(0, 5) + '01-01', t));
  $('#print').onclick = () => window.print();
  bindOpen($('#view'), mode, () => VIEWS.laporan(params));
  const csv = {
    pay: () => downloadCSV(`laporan_pembayaran_${p0}_${p1}.csv`, ['ID Payment', 'ID Order', 'Klien', 'Tanggal', 'Jenis', 'Metode', 'Jumlah', 'Status'], pays.map(p => [p.idPayment, p.idOrder, kl(BIZ.order(p.idOrder)), p.tanggalBayar, p.jenisPembayaran, p.metodeBayar, p.jumlahBayar, p.statusPembayaran])),
    piu: () => downloadCSV(`laporan_piutang_${t}.csv`, ['ID Order', 'Klien', 'Skema', 'Total', 'Terbayar', 'Sisa', 'Tagihan berikutnya', 'Nominal', 'Jatuh tempo'], piutang.map(o => { const d = BIZ.nextDue(o) || {}; return [o.idOrder, kl(o), (BIZ.skema(o.idOrder) || {}).skema || '-', o.totalPrice, BIZ.paid(o.idOrder), BIZ.sisa(o), d.label, d.jumlah, d.jatuhTempo]; })),
    ord: () => downloadCSV(`laporan_order_${p0}_${p1}.csv`, ['ID Order', 'Tanggal', 'Klien', 'Layanan', 'Mulai sewa', 'Selesai sewa', 'Total', 'Status'], ords.map(o => [o.idOrder, o.tanggalOrder, kl(o), DB.get('jenisLayanan', o.idJenisLayanan).namaJenisLayanan, o.tglMulaiSewa, o.tglSelesaiSewa, o.totalPrice, o.statusOrder])),
    klm: () => downloadCSV(`laporan_klaim_${p0}_${p1}.csv`, ['ID Klaim', 'Diajukan', 'Armada', 'Driver', 'Kejadian', 'Estimasi', 'Disetujui', 'Status'], klaims.map(k => [k.idKlaim, k.tanggalPengajuan, k.idArmada, k.idDriver, k.jenisKejadian, k.estimasiKerugian, k.nilaiDisetujui, k.statusKlaim]))
  };
  $$('[data-csv]').forEach(b => b.onclick = () => csv[b.dataset.csv]());
};

/* ---------- MASTER DATA (Manajemen) ---------- */
VIEWS.master = (params) => {
  const t = params.get('t') && SCHEMA[params.get('t')] ? params.get('t') : 'armada';
  $('#view').innerHTML = header('Master Data', 'Validasi mengikuti constraint DDL: format, UNIQUE, dan ON DELETE RESTRICT.') + `
  <div class="pills">${Object.keys(SCHEMA).map(k => `<a class="pill ${k === t ? 'active' : ''}" href="#/master?t=${k}">${SCHEMA[k].label} <small>${DB.all(k).length}</small></a>`).join('')}</div>
  <div class="card" id="ed"></div>`;
  tableEditor($('#ed'), t);
};
/* ---------- start: cek sesi login di server ---------- */
(async () => {
  $('#app').innerHTML = '<div class="empty" style="margin:auto">Memuat…</div>';
  try {
    const r = await api('me');
    if (r.error) throw new Error(r.error);
    if (r.user) { setSession(r.user); await DB.refresh(); }
    render();
  } catch (e) {
    $('#app').innerHTML = `<div class="card narrow" style="margin:80px auto"><h3>Tidak dapat memuat aplikasi</h3><div class="errbox">${esc(e.message)}</div>
      <p class="hint">Langkah: (1) nyalakan MySQL, (2) pasang database lewat <code>api/install.php</code>, (3) jalankan <code>jalankan.bat</code> lalu buka <code>http://localhost:8000</code>.</p></div>`;
  }
})();
