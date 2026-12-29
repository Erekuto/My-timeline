/* LIFE TIMELINE V4.0 — store.js : penyimpanan offline (IndexedDB) + sinkron ke Google Sheet (Api.gs) */
'use strict';
const TABLES = { Diary: 'date', Events: 'id', Phases: 'id', Finance: 'year', Years: 'year', Habits: 'date', Steps: 'id', Letters: 'id', People: 'name',
  Muhasabah: 'date', Wheel: 'month', Countdown: 'id', Funds: 'id', Deposits: 'id', Ibadah: 'date', Health: 'date', Focus: 'id', Reviews: 'id' };
const JSONCOL = { Diary: ['media'], Events: ['media'], Years: ['media'], Habits: ['data'], Muhasabah: ['data'], Wheel: ['data'], Ibadah: ['data'], Health: ['data'], Reviews: ['data'] };

const DB = { t: {}, cfg: {}, outbox: [], meta: { since: '', lastFull: 0, conn: null }, ver: 0 };
Object.keys(TABLES).forEach(t => { DB.t[t] = {}; });

/* ---------- penyimpanan perangkat ---------- */
const KV = (() => {
  let db = null, mode = 'mem';
  const mem = {};
  function open() {
    return new Promise(res => {
      try {
        if (!window.indexedDB) throw 0;
        const rq = indexedDB.open('lifetimeline', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onsuccess = () => { db = rq.result; mode = 'idb'; res(); };
        rq.onerror = () => { mode = lsOK() ? 'ls' : 'mem'; res(); };
        setTimeout(() => { if (!db) { mode = lsOK() ? 'ls' : 'mem'; res(); } }, 2500);
      } catch (e) { mode = lsOK() ? 'ls' : 'mem'; res(); }
    });
  }
  function lsOK() { try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); return true; } catch (e) { return false; } }
  function get(k) {
    if (mode === 'idb') return new Promise(res => { try { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); } catch (e) { res(undefined); } });
    if (mode === 'ls') { try { const v = localStorage.getItem('lta:' + k); return Promise.resolve(v == null ? undefined : JSON.parse(v)); } catch (e) { return Promise.resolve(undefined); } }
    return Promise.resolve(mem[k]);
  }
  function set(k, v) {
    if (mode === 'idb') return new Promise(res => { try { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } });
    if (mode === 'ls') { try { localStorage.setItem('lta:' + k, JSON.stringify(v)); return Promise.resolve(true); } catch (e) { return Promise.resolve(false); } }
    mem[k] = v; return Promise.resolve(true);
  }
  function del(k) {
    if (mode === 'idb') return new Promise(res => { try { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } });
    if (mode === 'ls') { try { localStorage.removeItem('lta:' + k); } catch (e) {} return Promise.resolve(true); }
    delete mem[k]; return Promise.resolve(true);
  }
  return { open, get, set, del, mode: () => mode };
})();

const dirty = new Set();
const flush = async () => {
  const keys = Array.from(dirty); dirty.clear();
  for (const k of keys) {
    if (k.startsWith('t:')) await KV.set(k, DB.t[k.slice(2)]);
    else if (k === 'cfg') await KV.set('cfg', DB.cfg);
    else if (k === 'outbox') await KV.set('outbox', DB.outbox);
    else if (k === 'meta') await KV.set('meta', DB.meta);
  }
};
const flushSoon = debounce(flush, 300);
function markDirty(k) { dirty.add(k); flushSoon(); }

async function loadDB() {
  await KV.open();
  for (const t of Object.keys(TABLES)) { const v = await KV.get('t:' + t); if (v && typeof v === 'object') DB.t[t] = v; }
  DB.cfg = (await KV.get('cfg')) || {};
  DB.outbox = (await KV.get('outbox')) || [];
  DB.meta = Object.assign(DB.meta, (await KV.get('meta')) || {});
}

/* ---------- normalisasi baris dari Sheet ---------- */
function norm(t, row) {
  const r = Object.assign({}, row);
  (JSONCOL[t] || []).forEach(c => { r[c] = jparse(r[c], c === 'media' ? [] : {}); if (c === 'media' && !Array.isArray(r[c])) r[c] = []; });
  if (t === 'Diary') { r.star = r.star === true || r.star === 'true'; r.locked = r.locked === true || r.locked === 'true'; }
  if (t === 'Events') r.progress = num(r.progress);
  if (t === 'Steps') { r.done = r.done === true || r.done === 'true'; r.ord = num(r.ord); }
  if (t === 'Focus') r.minutes = num(r.minutes);
  if (t === 'Years') r.rating = num(r.rating);
  if (t === 'Letters') { r.opened = r.opened === true || r.opened === 'true'; }
  return r;
}

/* ---------- API data lokal ---------- */
const listeners = new Set();
const onChange = fn => listeners.add(fn);
const emit = (why) => { DB.ver++; listeners.forEach(fn => { try { fn(why); } catch (e) { console.error(e); } }); };

function get(t, k) { return DB.t[t][k] || null; }
function all(t) { return Object.values(DB.t[t]); }
function queue(op) {
  const key = op.t + '|' + (op.k == null ? '' : op.k);
  DB.outbox = DB.outbox.filter(o => o.sending || (o.t + '|' + (o.k == null ? '' : o.k)) !== key);
  op.id = uid();
  DB.outbox.push(op);
  markDirty('outbox');
  Sync.soon();
}
function put(t, row) {
  const key = TABLES[t];
  const k = String(row[key]);
  const r = Object.assign({}, row, { updatedAt: new Date().toISOString() });
  r[key] = k;
  DB.t[t][k] = r;
  markDirty('t:' + t);
  const send = Object.assign({}, r); delete send.updatedAt; delete send.sealed;
  queue({ t, op: 'put', k, row: send });
  emit(t);
  return r;
}
function del(t, k) {
  k = String(k);
  delete DB.t[t][k];
  markDirty('t:' + t);
  queue({ t, op: 'del', k });
  emit(t);
}
function cfg(k, d) { const v = DB.cfg[k]; return v == null || v === '' ? d : v; }
function cfgJ(k, d) { return jparse(DB.cfg[k], d); }
function setCfg(k, v) {
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  DB.cfg[k] = s;
  markDirty('cfg');
  queue({ t: 'Config', op: 'put', k, row: { key: k, value: s } });
  emit('cfg');
}

/* ---------- SINKRON ---------- */
const Sync = {
  state: 'off', err: '', lastOk: 0, busy: false, again: false, timer: null,
  connected() { return !!(DB.meta.conn && DB.meta.conn.url && DB.meta.conn.token); },
  pending() { return DB.outbox.length; },
  set(s, e) { this.state = s; this.err = e || ''; emit('sync'); },
  soon: debounce(() => Sync.run(), 1800),
  async call(action, payload, timeoutMs) {
    const c = DB.meta.conn;
    if (!c || !c.url) throw new Error('Belum tersambung ke Google Sheet');
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const to = setTimeout(() => ctl && ctl.abort(), timeoutMs || 45000);
    let res;
    try {
      res = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({ token: c.token, action }, payload || {})), redirect: 'follow', signal: ctl ? ctl.signal : undefined });
    } catch (e) {
      if (e && e.name === 'AbortError') throw new Error('Server tidak merespons (timeout). Coba lagi.');
      if (!navigator.onLine) throw new Error('Perangkat sedang offline. Nyalakan internet lalu coba lagi.');
      const er = new Error('Server Apps Script tidak menjawab dengan benar. Biasanya karena akses deployment bukan "Anyone", atau belum dibuat "New version" setelah menambah Api.gs.'); er.code = 'NET'; throw er;
    } finally { clearTimeout(to); }
    const txt = await res.text();
    let j;
    try { j = JSON.parse(txt); } catch (e) {
      if (/<html/i.test(txt)) throw new Error('URL bukan API (dapat halaman web). Pastikan deployment "Anyone" dan URL berakhiran /exec.');
      throw new Error('Balasan server tidak valid');
    }
    if (!j.ok) { const er = new Error(j.error || 'Gagal'); er.code = j.code; throw er; }
    return j.data;
  },
  async run(opts) {
    opts = opts || {};
    if (!this.connected()) { if (this.state !== 'off') this.set('off'); return false; }
    if (this.busy) { this.again = true; return false; }
    if (navigator.onLine === false) { this.set('offline'); return false; }
    this.busy = true; this.set('busy');
    let ok = false;
    try {
      // 1) kirim perubahan lokal
      let guard = 0;
      while (DB.outbox.some(o => !o.sending) && guard++ < 50) {
        const batch = DB.outbox.filter(o => !o.sending).slice(0, 200);
        batch.forEach(o => { o.sending = true; });
        let r;
        try { r = await this.call('push', { ops: batch.map(o => ({ t: o.t, op: o.op, k: o.k, row: o.row })) }, 60000); }
        catch (e) { batch.forEach(o => { delete o.sending; }); throw e; }
        const ids = new Set(batch.map(o => o.id));
        const fails = [];
        (r.results || []).forEach(x => {
          const o = batch[x.i];
          if (!o) return;
          if (x.ok && x.row && o.t !== 'Config') {
            const k = String(o.k);
            const newer = DB.outbox.some(p => !ids.has(p.id) && p.t === o.t && String(p.k) === k);
            if (!newer && DB.t[o.t][k]) { DB.t[o.t][k] = norm(o.t, x.row); markDirty('t:' + o.t); }
          } else if (!x.ok) fails.push(x.error);
        });
        DB.outbox = DB.outbox.filter(o => !ids.has(o.id));
        markDirty('outbox');
        if (fails.length) UI.toast('⚠ ' + fails.length + ' perubahan ditolak server: ' + esc(fails[0]), 'err');
      }
      // 2) ambil perubahan dari server
      const full = !!opts.full || !DB.meta.since || (Date.now() - (DB.meta.lastFull || 0) > 864e5);
      const p = await this.call('pull', { since: full ? '' : DB.meta.since, full }, 90000);
      this.applyPull(p);
      DB.meta.since = p.now;
      if (full) DB.meta.lastFull = Date.now();
      markDirty('meta');
      this.lastOk = Date.now();
      ok = true;
      this.busy = false;
      this.set('idle');
      emit('pull');
    } catch (e) {
      this.busy = false;
      this.set(navigator.onLine === false ? 'offline' : 'err', String(e.message || e));
    }
    if (this.again) { this.again = false; setTimeout(() => this.run(), 400); }
    return ok;
  },
  applyPull(p) {
    const pend = new Set(DB.outbox.map(o => o.t + '|' + o.k));
    Object.keys(p.tables || {}).forEach(t => {
      if (!TABLES[t]) return;
      const src = p.tables[t], cur = DB.t[t];
      if (src.incremental) {
        (src.rows || []).forEach(r => { const k = String(r[TABLES[t]]); if (!pend.has(t + '|' + k)) cur[k] = norm(t, r); });
        const keep = new Set((src.keys || []).map(String));
        Object.keys(cur).forEach(k => { if (!keep.has(k) && !pend.has(t + '|' + k)) delete cur[k]; });
        DB.t[t] = cur;
      } else {
        const nt = {};
        (src.rows || []).forEach(r => { const k = String(r[TABLES[t]]); nt[k] = norm(t, r); });
        Object.keys(cur).forEach(k => { if (pend.has(t + '|' + k)) nt[k] = cur[k]; });
        DB.t[t] = nt;
      }
      markDirty('t:' + t);
    });
    if (p.cfg) {
      const nc = Object.assign({}, p.cfg);
      DB.outbox.filter(o => o.t === 'Config').forEach(o => { nc[o.k] = DB.cfg[o.k]; });
      DB.cfg = nc;
      markDirty('cfg');
    }
  },
  async connect(url, token) {
    url = normUrl(url); token = String(token || '').replace(/^[\s"'“”]+|[\s"'“”]+$/g, '');
    if (token.length < 16) throw new Error('Token terlalu pendek. Salin token lengkap (40 karakter) dari Execution log setupApi.');
    const prev = DB.meta.conn;
    DB.meta.conn = { url, token };
    try { await this.call('ping', {}, 30000); }
    catch (e) { DB.meta.conn = prev; throw e; }
    DB.meta.since = ''; DB.meta.lastFull = 0;
    markDirty('meta');
    await this.run({ full: true });
    return true;
  },
  disconnect() { DB.meta.conn = null; DB.meta.since = ''; markDirty('meta'); this.set('off'); }
};

/* rapikan URL Web App: terima ID deployment saja, buang spasi/query, tolak link editor & /dev */
function normUrl(u) {
  u = String(u || '').trim().replace(/^[<"'“]+|[>"'”]+$/g, '');
  if (/^AKfy[\w-]{20,}$/.test(u)) u = 'https://script.google.com/macros/s/' + u + '/exec';
  if (/\/(edit|home\/projects)/.test(u) || /script\.google\.com\/d\//.test(u)) throw new Error('Itu link editor, bukan link Web App. Ambil dari Deploy → Manage deployments → salin "Web app URL" (berakhiran /exec).');
  if (/\/dev(\?|$)/.test(u)) throw new Error('Link /dev hanya untuk tes dan butuh login. Pakai link yang berakhiran /exec.');
  const m = u.match(/^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+|macros)\/s\/([\w-]+)\/exec/);
  if (!m) throw new Error('URL tidak dikenali. Contoh yang benar: https://script.google.com/macros/s/AKfy…/exec');
  return u.slice(0, m[0].length);
}

/* kode sambung = base64url(JSON {u,t}) — dipakai link & QR untuk perangkat lain */
function connCode() { const c = DB.meta.conn; if (!c) return ''; return btoa(unescape(encodeURIComponent(JSON.stringify({ u: c.url, t: c.token })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function parseConnCode(s) {
  try {
    s = String(s).trim().replace(/^.*#connect=/, '');
    const b = s.replace(/-/g, '+').replace(/_/g, '/');
    const o = JSON.parse(decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4)))));
    if (o && o.u && o.t) return { url: o.u, token: o.t };
  } catch (e) {}
  return null;
}

/* ---------- foto ---------- */
const thumbMem = {};
async function thumbURL(id) {
  if (!id) return '';
  if (thumbMem[id]) return thumbMem[id];
  const c = await KV.get('thumb:' + id);
  if (c) return (thumbMem[id] = c);
  if (!Sync.connected() || navigator.onLine === false) return '';
  try {
    const r = await Sync.call('thumb', { id, w: 600 }, 40000);
    const u = 'data:' + r.mime + ';base64,' + r.b64;
    thumbMem[id] = u; KV.set('thumb:' + id, u);
    return u;
  } catch (e) { return ''; }
}
function compressImage(file, max) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, (max || 1600) / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('File bukan gambar')); };
    img.src = url;
  });
}
async function uploadPhoto(file, date) {
  if (!Sync.connected()) throw new Error('Sambungkan ke Google Sheet dulu untuk menyimpan foto (Pengaturan → Sinkronisasi).');
  if (navigator.onLine === false) throw new Error('Butuh internet untuk mengunggah foto.');
  const du = await compressImage(file, 1600);
  const b64 = du.split(',')[1];
  const name = (file.name || 'foto').replace(/\.[^.]+$/, '') + '.jpg';
  const m = await Sync.call('upload', { name, mime: 'image/jpeg', b64, date }, 120000);
  thumbMem[m.id] = du; KV.set('thumb:' + m.id, du);
  return m;
}

/* ---------- enkripsi entry 🔒 (sama dengan Features V2.9: AES-256-GCM, PBKDF2 120.000) ---------- */
const Crypt = (() => {
  const te = new TextEncoder(), td = new TextDecoder(), kc = {};
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
  const ub64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function key(pin, salt) {
    const ck = pin + '|' + b64(salt);
    if (kc[ck]) return kc[ck];
    const base = await crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return (kc[ck] = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
  }
  const isEnc = t => typeof t === 'string' && t.indexOf('ENC1:') === 0;
  async function enc(text, pin) {
    if (!text || isEnc(text) || !pin) return text;
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pin, salt), te.encode(text));
    return 'ENC1:' + b64(salt) + ':' + b64(iv) + ':' + b64(new Uint8Array(c));
  }
  async function dec(t, pin) {
    if (!isEnc(t)) return t;
    if (!pin) return null;
    try { const p = t.split(':'); return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(p[2]) }, await key(pin, ub64(p[1])), ub64(p[3]))); }
    catch (e) { return null; }
  }
  async function pinHash(pin) { const d = await crypto.subtle.digest('SHA-256', te.encode('LT#' + pin)); return b64(new Uint8Array(d)); }
  return { enc, dec, isEnc, pinHash, ok: !!(window.crypto && crypto.subtle) };
})();
let SESSION_PIN = '';
