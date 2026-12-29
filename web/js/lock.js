/* LIFE TIMELINE V4.0 — lock.js : kunci aplikasi
 * Android  : ditangani native (sidik jari / wajah / PIN-pola-sandi layar kunci HP) lewat LTAndroid.getLock/setLock
 * Web/Windows: Windows Hello / sidik jari perangkat (WebAuthn, platform authenticator) + PIN aplikasi sebagai cadangan
 */
'use strict';
const Lock = {
  locked: false, hiddenAt: 0, fails: 0, waitUntil: 0,
  cfg() { return Object.assign({ on: false, timeout: 60, credId: '', pinHash: '', salt: '' }, jparse(lsGet('lta_lock', ''), {})); },
  save(c) { lsSet('lta_lock', JSON.stringify(c)); },
  native() { return !!(NA && typeof NA.getLock === 'function'); },
  nativeCfg() { return jparse(nativeCall('getLock'), { on: false, timeout: 60, secure: false, bio: false, flagSecure: false }); },
  async bioAvailable() {
    try { return !!(window.PublicKeyCredential && window.isSecureContext && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
  },
  b64(u8) { let s = ''; u8 = new Uint8Array(u8); for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); },
  ub64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
  async hashPin(pin, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: this.ub64(salt), iterations: 150000, hash: 'SHA-256' }, base, 256);
    return this.b64(bits);
  },
  async setPin(pin) {
    const salt = this.b64(crypto.getRandomValues(new Uint8Array(16)));
    const c = this.cfg(); c.salt = salt; c.pinHash = await this.hashPin(pin, salt); this.save(c);
  },
  async checkPin(pin) { const c = this.cfg(); if (!c.pinHash) return false; return (await this.hashPin(pin, c.salt)) === c.pinHash; },
  async registerBio() {
    const uidb = crypto.getRandomValues(new Uint8Array(16));
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Life Timeline' },
      user: { id: uidb, name: cfg('name', 'pengguna') + '@lifetimeline', displayName: cfg('name', 'Pengguna') },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000, attestation: 'none' } });
    const c = this.cfg(); c.credId = this.b64(cred.rawId); this.save(c);
  },
  async verifyBio() {
    const c = this.cfg(); if (!c.credId) return false;
    try {
      const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: this.ub64(c.credId) }], userVerification: 'required', timeout: 60000 } });
      return !!(a && a.response && new Uint8Array(a.response.authenticatorData)[32] & 4); // flag UV = terverifikasi
    } catch (e) { return false; }
  },
  /* ---------- layar kunci (web) ---------- */
  show() {
    if (this.native() || this.locked) return;
    this.locked = true;
    const c = this.cfg();
    let el = document.getElementById('lockOv');
    if (!el) { el = document.createElement('div'); el.id = 'lockOv'; el.className = 'lockov'; document.body.appendChild(el); }
    el.innerHTML = '<div class="lockc"><div class="boot-logo">∞</div><h2>Life Timeline terkunci</h2><p class="mut sm">Buka dengan ' + (c.credId ? 'sidik jari / Face ID / Windows Hello atau ' : '') + 'PIN aplikasi.</p>' +
      (c.credId ? '<button class="btn p wide mt2" data-lk="bio">🔐 Buka dengan sidik jari / Face ID / Windows Hello</button>' : '') +
      '<div class="row mt"><input class="inp" id="lkPin" type="password" inputmode="numeric" autocomplete="off" placeholder="PIN aplikasi" maxlength="12"><button class="btn" data-lk="pin">Buka</button></div>' +
      '<p class="xs mut mt" id="lkMsg"></p><details class="mt"><summary class="xs mut">Lupa PIN?</summary><p class="xs mut">Hapus data situs/aplikasi di pengaturan browser, lalu buka lagi dan sambungkan ulang ke Google Sheet. Data yang sudah tersinkron akan kembali.</p></details></div>';
    $('#app').style.visibility = 'hidden';
    el.hidden = false;
    el.onclick = async e => { const b = e.target.closest('[data-lk]'); if (!b) return; if (b.dataset.lk === 'bio') { if (await this.verifyBio()) this.hide(); else this.msg('Verifikasi gagal atau dibatalkan.'); } else this.tryPin(); };
    $('#lkPin').onkeydown = e => { if (e.key === 'Enter') this.tryPin(); };
    if (c.credId) setTimeout(async () => { if (this.locked && document.visibilityState === 'visible') { /* tidak memanggil otomatis: WebAuthn butuh ketukan pengguna di banyak browser */ } }, 0);
    else setTimeout(() => { const i = $('#lkPin'); if (i) i.focus(); }, 50);
  },
  msg(t) { const m = $('#lkMsg'); if (m) m.textContent = t; },
  async tryPin() {
    if (Date.now() < this.waitUntil) { this.msg('Terlalu banyak percobaan. Tunggu ' + Math.ceil((this.waitUntil - Date.now()) / 1000) + ' detik.'); return; }
    const i = $('#lkPin'); const ok = i && i.value && await this.checkPin(i.value);
    if (ok) { this.fails = 0; this.hide(); return; }
    this.fails++; if (i) i.value = '';
    if (this.fails >= 5) { this.waitUntil = Date.now() + 30000 * Math.pow(2, Math.min(4, this.fails - 5)); this.msg('PIN salah 5 kali. Tunggu sebentar.'); }
    else this.msg('PIN salah (' + this.fails + '/5)');
  },
  hide() { this.locked = false; const el = document.getElementById('lockOv'); if (el) { el.hidden = true; el.innerHTML = ''; } $('#app').style.visibility = ''; this.hiddenAt = 0; },
  init() {
    if (this.native()) return;
    const c = this.cfg();
    if (c.on && c.pinHash) this.show();
    document.addEventListener('visibilitychange', () => {
      const cc = this.cfg(); if (!cc.on || !cc.pinHash) return;
      if (document.hidden) { if (!this.locked) this.hiddenAt = Date.now(); if (cc.timeout === 0) this.show(); }
      else if (!this.locked && this.hiddenAt && Date.now() - this.hiddenAt >= cc.timeout * 1000) this.show();
    });
  }
};
window.onNativeLock = ok => { UI.toast(ok ? '✅ Pengaturan kunci disimpan' : 'Verifikasi dibatalkan, pengaturan tidak diubah', ok ? 'ok' : 'err'); if (UI.route === 'settings') UI.render(); };

/* ---------- kartu pengaturan ---------- */
function lockCardHTML() {
  const TO = [[0, 'Langsung'], [60, '1 menit'], [300, '5 menit'], [900, '15 menit']];
  if (Lock.native()) {
    const n = Lock.nativeCfg();
    return '<div class="card"><b>🔒 Kunci aplikasi</b><p class="sm mut mt">Mengikuti keamanan HP: sidik jari, pengenalan wajah, atau PIN/pola/kata sandi layar kunci.</p>' +
      (!n.secure ? '<div class="banner mt">HP ini belum memakai kunci layar. Atur dulu di Pengaturan HP → Keamanan.</div><button class="btn mt" data-lock="secset">Buka pengaturan keamanan HP</button>' : '') +
      '<div class="ibrow"><span class="tx"><b>Kunci saat membuka aplikasi</b><small>' + (n.bio ? 'Sidik jari / wajah tersedia di HP ini' : 'PIN/pola/sandi HP') + '</small></span><button class="tog' + (n.on ? ' on' : '') + '" data-lock="ntog" role="switch" aria-checked="' + n.on + '" aria-label="Kunci aplikasi"' + (n.secure ? '' : ' disabled') + '></button></div>' +
      (n.on ? '<div class="f mt"><span class="sm mut">Kunci lagi setelah di latar belakang</span><div class="seg">' + TO.map(t => '<button data-lto="' + t[0] + '" class="' + (n.timeout === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div></div>' : '') +
      '<div class="ibrow"><span class="tx"><b>Lindungi layar</b><small>Blokir screenshot & sembunyikan isi di daftar aplikasi terbaru</small></span><button class="tog' + (n.flagSecure ? ' on' : '') + '" data-lock="nfs" role="switch" aria-checked="' + n.flagSecure + '" aria-label="Lindungi layar"></button></div></div>';
  }
  const c = Lock.cfg();
  return '<div class="card"><b>🔒 Kunci aplikasi</b><p class="sm mut mt">Kunci dengan PIN aplikasi' + (window.PublicKeyCredential ? ', ditambah sidik jari / Face ID / Windows Hello bila perangkat mendukung' : '') + '.</p>' +
    (c.pinHash ? '<div class="ibrow"><span class="tx"><b>Kunci aktif</b><small>' + (c.credId ? '🔐 Sidik jari / Windows Hello + PIN' : 'PIN aplikasi') + '</small></span><button class="tog' + (c.on ? ' on' : '') + '" data-lock="wtog" role="switch" aria-checked="' + c.on + '" aria-label="Kunci aplikasi"></button></div>' +
      (c.on ? '<div class="f mt"><span class="sm mut">Kunci lagi setelah ditinggal</span><div class="seg">' + TO.map(t => '<button data-lto="' + t[0] + '" class="' + (c.timeout === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div></div>' : '') +
      '<div class="row wrap mt">' + (c.credId ? '<button class="btn sm" data-lock="bio0">Hapus sidik jari</button>' : '<button class="btn sm" data-lock="bio" id="lkBioBtn">🔐 Tambah sidik jari / Face ID / Windows Hello</button>') + '<button class="btn sm" data-lock="chpin">Ganti PIN</button><button class="btn sm bad" data-lock="off">Matikan kunci</button></div>'
      : '<div class="fgrid two mt"><input class="inp" id="lkN1" type="password" inputmode="numeric" maxlength="12" placeholder="PIN baru (4–12 angka)"><input class="inp" id="lkN2" type="password" inputmode="numeric" maxlength="12" placeholder="Ulangi PIN"></div><button class="btn p mt" data-lock="setpin">Aktifkan kunci</button>') +
    '<p class="xs mut mt">Kunci ini menghalangi orang lain membuka aplikasi di perangkatmu. Catatan 🔒 di diary tetap dienkripsi terpisah dengan PIN diary.</p></div>';
}
async function lockAction(a, el) {
  const c = Lock.cfg();
  if (a === 'ntog') { const n = Lock.nativeCfg(); nativeCall('setLock', JSON.stringify({ on: !n.on, timeout: n.timeout, flagSecure: n.flagSecure })); return; }
  if (a === 'nfs') { const n = Lock.nativeCfg(); nativeCall('setLock', JSON.stringify({ on: n.on, timeout: n.timeout, flagSecure: !n.flagSecure })); return; }
  if (a === 'secset') { nativeCall('openSecurity'); return; }
  if (a === 'setpin') {
    const p1 = $('#lkN1').value, p2 = $('#lkN2').value;
    if (!/^\d{4,12}$/.test(p1)) { UI.toast('PIN harus 4–12 angka', 'err'); return; }
    if (p1 !== p2) { UI.toast('PIN tidak sama', 'err'); return; }
    await Lock.setPin(p1); const cc = Lock.cfg(); cc.on = true; Lock.save(cc);
    UI.toast('🔒 Kunci aplikasi aktif', 'ok');
    if (await Lock.bioAvailable() && await UI.ask('Tambahkan sidik jari / Face ID / Windows Hello?', 'Supaya membuka aplikasi cukup dengan sidik jari, Face ID / wajah, atau PIN Windows Hello.', 'Tambahkan')) { try { await Lock.registerBio(); UI.toast('🔐 Sidik jari / Windows Hello ditambahkan', 'ok'); } catch (e) { UI.toast('Tidak bisa menambahkan: ' + esc(e.message || e), 'err'); } }
    UI.render(); return;
  }
  if (a === 'wtog') { if (c.on && !(await confirmLocal())) return; c.on = !c.on; Lock.save(c); UI.render(); return; }
  if (a === 'off') { if (!(await confirmLocal())) return; Lock.save({ on: false, timeout: 60 }); UI.toast('Kunci aplikasi dimatikan'); UI.render(); return; }
  if (a === 'bio') {
    if (!(await Lock.bioAvailable())) { UI.toast('Perangkat/browser ini tidak mendukung sidik jari / Face ID / Windows Hello untuk web', 'err'); return; }
    try { await Lock.registerBio(); UI.toast('🔐 Ditambahkan', 'ok'); } catch (e) { UI.toast('Dibatalkan atau gagal', 'err'); } UI.render(); return;
  }
  if (a === 'bio0') { c.credId = ''; Lock.save(c); UI.render(); return; }
  if (a === 'chpin') { if (!(await confirmLocal())) return; Lock.save(Object.assign(c, { pinHash: '', salt: '', on: false })); UI.toast('Masukkan PIN baru'); UI.render(); }
}
async function confirmLocal() {
  const c = Lock.cfg();
  if (c.credId && await Lock.verifyBio()) return true;
  return new Promise(res => {
    UI.sheet('Konfirmasi PIN', '<p class="sm mut">Masukkan PIN aplikasi saat ini.</p><div class="row mt"><input class="inp" id="cfPin" type="password" inputmode="numeric" maxlength="12"><button class="btn p" data-cf>OK</button></div>', { onDraw: s => {
      const go = async () => { const ok = await Lock.checkPin($('#cfPin').value); if (!ok) { UI.toast('PIN salah', 'err'); return; } UI._onClose = null; UI.closeSheet(); res(true); };
      s.onclick = e => { if (e.target.closest('[data-cf]')) go(); };
      $('#cfPin').onkeydown = e => { if (e.key === 'Enter') go(); };
      setTimeout(() => $('#cfPin').focus(), 50);
    }, onClose: () => res(false) });
  });
}
