/* =========================================================
   Lapisan data: mengambil data dari backend PHP + MySQL
   ========================================================= */
/* ---------- util ---------- */
const pad = (n, w) => String(n).padStart(w, '0');
function today() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`; }
function days(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000) + 1; }
function rp(n) { return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID'); }
function fmtDate(s) { if (!s) return '-'; const d = new Date(s + 'T00:00:00'); return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }); }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ---------- format ID (Bagian 4.2 dokumen) ---------- */
const IDCFG = {
  kategoriStaff:  { pk: 'idKategoriStaff',  prefix: 'KS',  digits: 2 },
  staff:          { pk: 'idStaff',          prefix: 'STF', digits: 3 },
  klien:          { pk: 'idKlien',          prefix: 'KLN', digits: 4 },
  jenisLayanan:   { pk: 'idJenisLayanan',   prefix: 'JNS', digits: 1 },
  driver:         { pk: 'idDriver',         prefix: 'DRV', digits: 3 },
  kategoriArmada: { pk: 'idKategoriArmada', prefix: 'KAT', digits: 2 },
  armada:         { pk: 'idArmada',         prefix: 'ARM', digits: 3 },
  orders:         { pk: 'idOrder',          prefix: 'ORD', digits: 4, monthly: true },
  payment:        { pk: 'idPayment',        prefix: 'PAY', digits: 4, monthly: true },
  detailOrder:    { pk: 'idDetail' },
  klaim:          { pk: 'idKlaim' },
  skema:          { pk: 'idOrder' },
  pengingat:      { pk: 'idPengingat' }
};

/* ---------- pola CHECK constraint ---------- */
const RX = {
  hp: /^08[0-9]{8,13}$/,
  telpKlien: /^0[0-9]{8,14}$/,
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  emailStaff: /^[^@\s]+@kudakencana\.com$/,
  noPol: /^[A-Z]{1,2} [0-9]{1,4} [A-Z]{1,3}$/,
  vin: /^[A-HJ-NPR-Z0-9]{17}$/
};
const ENUM = {
  jabatan: ['Staff', 'Manager'],
  statusKetersediaan: ['Ready', 'Booked', 'In Use', 'Maintenance'],
  statusPenugasan: ['Available', 'Assigned', 'On-The-Road', 'Completed'],
  statusOrder: ['Pending', 'Confirmed', 'In-Progress', 'Completed', 'Canceled'],
  metodeBayar: ['Bank Transfer', 'Virtual Account', 'QRIS', 'Cash', 'Credit Card'],
  jenisPembayaran: ['DP', 'Cicilan', 'Pelunasan', 'Full'],
  statusPembayaran: ['Menunggu Verifikasi', 'Berhasil', 'Ditolak', 'Refund'],
  jenisKejadian: ['Kecelakaan', 'Kerusakan Armada', 'Kehilangan Barang', 'Bencana Alam', 'Lainnya'],
  statusKlaim: ['Diajukan', 'Diproses', 'Disetujui', 'Ditolak'],
  skema: ['Full', 'DP', 'Cicilan 3x', 'Cicilan 6x']
};
const THIS_YEAR = new Date().getFullYear();

/* ---------- skema tabel master (untuk form & validasi) ---------- */
const SCHEMA = {
  kategoriStaff: { label: 'Kategori Staff (Divisi)', fields: [
    { k: 'idKategoriStaff', label: 'ID', auto: true },
    { k: 'namaKategori', label: 'Nama Divisi', req: true, max: 50, unique: true },
    { k: 'deskripsiJobdesc', label: 'Deskripsi Jobdesc', max: 255, type: 'textarea' }
  ] },
  staff: { label: 'Staff', fields: [
    { k: 'idStaff', label: 'ID', auto: true },
    { k: 'idKategoriStaff', label: 'Divisi', req: true, ref: 'kategoriStaff', show: 'namaKategori' },
    { k: 'namaStaff', label: 'Nama Staff', req: true, max: 100 },
    { k: 'jabatan', label: 'Jabatan', req: true, opts: ENUM.jabatan },
    { k: 'email', label: 'Email', req: true, max: 100, unique: true, rx: RX.emailStaff, rxMsg: 'harus berakhiran @kudakencana.com' },
    { k: 'noTelp', label: 'No. HP', req: true, max: 15, rx: RX.hp, rxMsg: "harus diawali 08, 10-15 digit" }
  ] },
  klien: { label: 'Klien', fields: [
    { k: 'idKlien', label: 'ID', auto: true },
    { k: 'namaKlien', label: 'Nama Penanggung Jawab', req: true, max: 100 },
    { k: 'namaPerusahaan', label: 'Nama Perusahaan', req: true, max: 100 },
    { k: 'noTelp', label: 'No. Telepon (kantor/HP)', req: true, max: 15, rx: RX.telpKlien, rxMsg: "harus diawali 0, 9-15 digit" },
    { k: 'email', label: 'Email', req: true, max: 100, unique: true, rx: RX.email, rxMsg: 'formatnya tidak valid' },
    { k: 'alamat', label: 'Alamat', req: true, max: 150, type: 'textarea' }
  ] },
  jenisLayanan: { label: 'Jenis Layanan', fields: [
    { k: 'idJenisLayanan', label: 'ID', auto: true },
    { k: 'namaJenisLayanan', label: 'Nama Layanan', req: true, max: 50, unique: true }
  ] },
  kategoriArmada: { label: 'Kategori Armada', fields: [
    { k: 'idKategoriArmada', label: 'ID', auto: true },
    { k: 'namaKategoriArmada', label: 'Nama Kategori', req: true, max: 50, unique: true },
    { k: 'deskripsi', label: 'Deskripsi (kapasitas/dimensi)', max: 255, type: 'textarea' }
  ] },
  armada: { label: 'Armada', fields: [
    { k: 'idArmada', label: 'ID', auto: true },
    { k: 'idKategoriArmada', label: 'Kategori', req: true, ref: 'kategoriArmada', show: 'namaKategoriArmada' },
    { k: 'namaArmada', label: 'Nama/Merek Unit', req: true, max: 100 },
    { k: 'noPolisi', label: 'No. Polisi', req: true, max: 11, unique: true, upper: true, rx: RX.noPol, rxMsg: 'harus berpola plat Indonesia, mis. B 1234 ABC' },
    { k: 'nomorRangka', label: 'Nomor Rangka (VIN)', req: true, max: 17, unique: true, upper: true, rx: RX.vin, rxMsg: 'harus 17 karakter alfanumerik tanpa huruf I, O, Q' },
    { k: 'tahunPembuatan', label: 'Tahun Pembuatan', req: true, type: 'number', int: true, min: 2000, maxv: THIS_YEAR + 1 },
    { k: 'fotoArmada', label: 'Path/URL Foto', max: 255 },
    { k: 'priceArmada', label: 'Tarif per Hari (Rp)', req: true, type: 'number', int: true, gt: 0 },
    { k: 'statusKetersediaan', label: 'Status', req: true, opts: ENUM.statusKetersediaan, def: 'Ready' }
  ] },
  driver: { label: 'Driver', fields: [
    { k: 'idDriver', label: 'ID', auto: true },
    { k: 'namaDriver', label: 'Nama Driver', req: true, max: 100 },
    { k: 'noTelpDriver', label: 'No. HP', req: true, max: 15, rx: RX.hp, rxMsg: "harus diawali 08, 10-15 digit" },
    { k: 'email', label: 'Email login', req: true, max: 100, unique: true, rx: RX.email, rxMsg: 'formatnya tidak valid' },
    { k: 'tanggalMulaiPenugasan', label: 'Mulai Penugasan', sys: true },
    { k: 'tanggalSelesaiPenugasan', label: 'Selesai Penugasan', sys: true },
    { k: 'statusPenugasan', label: 'Status Penugasan', sys: true }
  ] }
};
/* ---------- komunikasi dengan backend PHP (api/index.php) ---------- */
async function api(action, body) {
  const opt = { method: body === undefined ? "GET" : "POST", headers: { "X-KK": "1" }, credentials: "same-origin" };
  if (body !== undefined) {
    if (body instanceof FormData) opt.body = body;
    else { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  }
  let res;
  try { res = await fetch("api/index.php?a=" + action, opt); }
  catch (e) { throw new Error("Server tidak dapat dihubungi. Pastikan aplikasi dibuka lewat http://localhost:8000 (jalankan.bat)."); }
  let j;
  try { j = await res.json(); }
  catch (e) { throw new Error(`Respons server tidak valid (HTTP ${res.status}). Pastikan PHP berjalan.`); }
  return j;
}

/* ---------- data dari server (hanya yang boleh dilihat pengguna) ---------- */
const DB = {
  d: null,
  async refresh() {
    const r = await api("state");
    if (r.error) { const e = new Error(r.error); e.code = r.code; throw e; }
    this.d = r.state;
    return r.user;
  },
  all(t) { return this.d[t]; },
  get(t, id) { const pk = IDCFG[t].pk; return this.d[t].find(r => r[pk] === id); }
};

/* ---------- perhitungan turunan (derived data) untuk tampilan;
   aturan yang mengubah data dijalankan di server ---------- */
const BIZ = {
  order(id) { return DB.get('orders', id); },
  details(id) { return DB.d.detailOrder.filter(d => d.idOrder === id); },
  payments(id) { return DB.d.payment.filter(p => p.idOrder === id); },
  requests(id) { return DB.d.requests.filter(r => r.idOrder === id); },
  lama(o) { return days(o.tglMulaiSewa, o.tglSelesaiSewa); },
  subtotal(d) { return d.jumlahUnit * d.hargaSatuan * this.lama(this.order(d.idOrder)); },
  sumPay(id, status) { return this.payments(id).filter(p => p.statusPembayaran === status).reduce((a, p) => a + p.jumlahBayar, 0); },
  paid(id) { return this.sumPay(id, 'Berhasil'); },
  sisa(o) { return Math.max(0, o.totalPrice - this.paid(o.idOrder)); },
  minPrice(kat) { const u = DB.d.armada.filter(a => a.idKategoriArmada === kat); return u.length ? Math.min(...u.map(a => a.priceArmada)) : 0; },
  estimate(items, s, e) { const n = days(s, e); return items.reduce((a, it) => a + this.minPrice(it.idKategoriArmada) * it.jumlah * n, 0); },
  overlap(s1, e1, s2, e2) { return s1 <= e2 && s2 <= e1; },
  /* armada/driver sedang dipakai order lain (bukan Canceled) pada rentang tanggal yang bertumpukan */
  busy(field, id, s, e, exclude) {
    if (DB.d.jadwal && field === 'idArmada') return DB.d.jadwal.some(j => j.idArmada === id && this.overlap(s, e, j.mulai, j.selesai));
    return DB.d.detailOrder.some(d => {
      if (d[field] !== id) return false;
      const o = this.order(d.idOrder);
      if (!o || o.statusOrder === 'Canceled' || o.idOrder === exclude) return false;
      return this.overlap(s, e, o.tglMulaiSewa, o.tglSelesaiSewa);
    });
  },
  freeArmada(s, e, exclude) { return DB.d.armada.filter(a => a.statusKetersediaan !== 'Maintenance' && !this.busy('idArmada', a.idArmada, s, e, exclude)); },
  /* unit kategori yang masih bisa dipesan klien pada rentang tanggal (sama dengan free_units di server) */
  availKat(kat, s, e) {
    const free = this.freeArmada(s, e).filter(a => a.idKategoriArmada === kat).length;
    const rsv = (DB.d.reservasi || []).filter(r => r.idKategoriArmada === kat && this.overlap(s, e, r.mulai, r.selesai)).reduce((n, r) => n + r.jumlah, 0);
    return Math.max(0, free - rsv);
  },
  freeDrivers(s, e, exclude) { return DB.d.driver.filter(d => !this.busy('idDriver', d.idDriver, s, e, exclude)); },

  /* ---------- skema pembayaran & cicilan (sama dengan lib.php) ---------- */
  tenor(s) { return s === 'Cicilan 6x' ? 6 : s === 'Cicilan 3x' ? 3 : 0; },
  /* skema tersimpan; order lama ditebak dari pembayarannya */
  skema(id) {
    const s = (DB.d.skema || []).find(x => x.idOrder === id); if (s) return s;
    const ps = this.payments(id).filter(p => p.statusPembayaran !== 'Ditolak');
    if (!ps.length) return null;
    return { idOrder: id, skema: ps.some(p => p.jenisPembayaran === 'Full') ? 'Full' : 'DP', nominalAwal: 0 };
  },
  addMonths(d, m) {
    const y = +d.slice(0, 4), mo = +d.slice(5, 7) - 1 + m, day = +d.slice(8, 10);
    const last = new Date(y, mo + 1, 0).getDate(), t = new Date(y, mo, Math.min(day, last));
    return `${t.getFullYear()}-${pad(t.getMonth() + 1, 2)}-${pad(t.getDate(), 2)}`;
  },
  /* cicilan tanpa bunga & tanpa jatuh tempo: dibagi rata, dibulatkan ke atas ke ribuan, pembayaran terakhir = sisanya */
  angsuran(total, n) {
    let base = Math.ceil(total / n / 1000) * 1000;
    if (base * (n - 1) >= total) base = Math.floor(total / n);
    return Array.from({ length: n }, (_, i) => ({ ke: i + 1, jumlah: i < n - 1 ? base : total - base * (n - 1) }));
  },
  /* pembagian cicilan: sisa setelah DP (totalPrice - nominalAwal) dibagi 3x / 6x */
  plan(o) {
    const s = this.skema(o.idOrder), n = this.tenor(s && s.skema);
    return n ? this.angsuran(Math.max(0, o.totalPrice - this.offset(o)), n) : [];
  },
  offset(o) { const s = this.skema(o.idOrder); return Number(s && s.nominalAwal) || 0; },
  nextAngsuran(plan, covered, offset = 0) { let c = offset; for (const a of plan) { c += a.jumlah; if (c > covered) return c - covered; } return 0; },
  /* tagihan berikutnya yang belum terverifikasi: { label, jumlah, jatuhTempo } atau null bila lunas/dibatalkan */
  nextDue(o) {
    if (o.statusOrder === 'Canceled' || this.sisa(o) <= 0) return null;
    const paid = this.paid(o.idOrder), plan = this.plan(o), s = this.skema(o.idOrder);
    if (plan.length) {
      let c = this.offset(o);
      if (paid < c) return { label: 'Sisa DP', jumlah: c - paid, jatuhTempo: null };
      for (const a of plan) { c += a.jumlah; if (c > paid) return { label: a.ke === plan.length ? `Cicilan ke-${a.ke} dari ${plan.length} (pelunasan)` : `Cicilan ke-${a.ke} dari ${plan.length}`, jumlah: c - paid, jatuhTempo: null }; }
    }
    if (!s) return { label: 'Pembayaran pertama (DP/Full)', jumlah: Math.ceil(o.totalPrice * 0.5), jatuhTempo: o.tglMulaiSewa };
    return { label: 'Pelunasan', jumlah: this.sisa(o), jatuhTempo: o.tglMulaiSewa };
  },
  /* status jatuh tempo: 'late' (lewat), 'soon' (<= 3 hari lagi), 'ok' */
  dueState(d) { if (!d || !d.jatuhTempo) return 'ok'; const t = today(); return d.jatuhTempo < t ? 'late' : (days(t, d.jatuhTempo) <= 4 ? 'soon' : 'ok'); },

  /* Kebijakan DP: Confirmed jika pembayaran terverifikasi >= 50% total */
  canConfirm(o) {
    if (o.statusOrder !== 'Pending') return { ok: false, msg: 'Hanya order Pending yang dapat dikonfirmasi.' };
    const p = this.paid(o.idOrder);
    const need = Math.ceil(o.totalPrice * 0.5);
    if (p < need) return { ok: false, msg: `DP terverifikasi ${rp(p)} belum mencapai 50% (${rp(need)}).` };
    return { ok: true };
  },
  canDepart(o) {
    if (o.statusOrder !== 'Confirmed') return { ok: false, msg: 'Order harus berstatus Confirmed.' };
    if (!this.details(o.idOrder).length) return { ok: false, msg: 'Belum ada armada & driver yang dialokasikan.' };
    return { ok: true };
  },
};

