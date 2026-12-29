/******************************************************************
 * LIFE TIMELINE — V4.0 | Api.gs   (FILE BARU — buat sebagai file SCRIPT .gs, nama: Api, PALING BAWAH)
 *
 * Jembatan untuk APLIKASI BARU (web / Android / Windows):
 *   - Aplikasi menyimpan data di perangkat (offline) lalu menyinkronkan ke Sheet ini lewat doPost.
 *   - Sheet & kolom lama TIDAK diubah → dashboard lama (V2.7–V3.1) tetap bisa dipakai bersamaan.
 *   - Sheet baru dibuat otomatis: Ibadah, Health, Focus, Reviews.
 *
 * KEAMANAN:
 *   - Setiap permintaan wajib membawa TOKEN rahasia (dibuat oleh setupApi, disimpan di Script Properties).
 *   - doGet dibungkus: halaman dashboard hanya tampil untuk pemilik script. Orang lain yang membuka
 *     link deployment "Anyone" hanya melihat pesan "API aktif" — data tetap aman.
 *
 * CARA PASANG (ringkas — lengkapnya di README):
 *   1. Buat file Script baru "Api" (urutan paling bawah), paste isi file ini, Simpan.
 *   2. Pilih fungsi setupApi → Run → izinkan akses. Lihat Log: ada TOKEN.
 *   3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → Deploy.
 *      Salin "Web app URL" (berakhiran /exec).
 *   4. Di aplikasi: Pengaturan → Sinkronisasi → tempel URL + TOKEN.
 ******************************************************************/

const API_VERSION = 'V4.0';

const API_SCHEMA = {
  Ibadah:  ['date', 'data', 'updatedAt'],
  Health:  ['date', 'data', 'updatedAt'],
  Focus:   ['id', 'date', 'start', 'minutes', 'label', 'habit', 'updatedAt'],
  Reviews: ['id', 'type', 'data', 'updatedAt']
};

/** Tabel yang ikut sinkron (kolom pertama = kunci unik) */
const API_TABLES = ['Diary', 'Events', 'Phases', 'Finance', 'Years', 'Habits', 'Steps', 'Letters', 'People',
  'Muhasabah', 'Wheel', 'Countdown', 'Funds', 'Deposits', 'Ibadah', 'Health', 'Focus', 'Reviews'];

/** Config yang tidak boleh diubah dari aplikasi */
const API_CFG_DENY = ['pinHash'];

function apiEnsure_() {
  const add = function (sch) { if (sch && typeof sch === 'object') Object.keys(sch).forEach(function (k) { if (!SCHEMA[k]) SCHEMA[k] = sch[k]; }); };
  try { add(typeof FEAT_SCHEMA === 'object' ? FEAT_SCHEMA : null); } catch (e) {}
  try { add(typeof INS_SCHEMA === 'object' ? INS_SCHEMA : null); } catch (e) {}
  add(API_SCHEMA);
}
try { apiEnsure_(); } catch (e) { /* Code.gs belum dimuat pada urutan ini — dipanggil lagi di setiap permintaan */ }

/* =========================== SETUP =========================== */
/** Jalankan SEKALI dari editor. Membuat sheet baru + TOKEN rahasia. */
function setupApi() {
  apiEnsure_();
  setup();
  Object.keys(API_SCHEMA).forEach(sheet_);
  const p = PropertiesService.getScriptProperties();
  let tok = p.getProperty('LTA_TOKEN');
  if (!tok) {
    tok = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);
    p.setProperty('LTA_TOKEN', tok);
  }
  Logger.log('✅ API Life Timeline ' + API_VERSION + ' siap.');
  Logger.log('🔑 TOKEN (rahasiakan, tempel di aplikasi): ' + tok);
  Logger.log('➡ Lanjut: Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone → salin URL /exec.');
  return tok;
}

/** Buat token baru (token lama tidak berlaku lagi — semua perangkat harus disambungkan ulang). */
function resetApiToken() {
  PropertiesService.getScriptProperties().deleteProperty('LTA_TOKEN');
  return setupApi();
}

/* =========================== DOGET (dashboard lama, khusus pemilik) =========================== */
function doGet(e) {
  let owner = false;
  try {
    const me = Session.getEffectiveUser().getEmail();
    const who = Session.getActiveUser().getEmail();
    owner = !!who && who === me;
  } catch (err) {}
  if (!owner) {
    return HtmlService.createHtmlOutput(
      '<div style="font-family:Arial,sans-serif;max-width:520px;margin:60px auto;text-align:center;color:#333">' +
      '<h2>🧭 Life Timeline API ' + API_VERSION + ' aktif</h2>' +
      '<p>Link ini dipakai oleh aplikasi Life Timeline untuk sinkronisasi.</p>' +
      '<p style="color:#888;font-size:13px">Dashboard hanya bisa dibuka oleh pemilik, dari link deployment pribadi atau menu di Google Sheet.</p></div>'
    ).setTitle('Life Timeline API');
  }
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Life Timeline')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/* ====================== CADANGAN includeMod (Index V3.1) ======================
 * Index V3.1 memanggil includeMod('Patch'|'Features'|'Insights'|'DevTools').
 * Aslinya fungsi ini ada di DevTools V3.0. Kalau file DevTools tidak ada, dashboard error
 * "includeMod is not defined". Cadangan ini hanya dipakai bila includeMod belum ada.
 * Modul yang filenya tidak ada dilewati tanpa membuat error. */
var includeMod = (typeof includeMod === 'function') ? includeMod : function (name) {
  var MAP = { Patch: 'LT_PATCH_', Features: 'LT_FEAT_', Insights: 'LT_INSIGHTS_', DevTools: 'LT_DEVTOOLS_' };
  var fnName = MAP[name] || ('LT_' + String(name).toUpperCase() + '_');
  var fn = null;
  try { fn = globalThis[fnName]; } catch (e) {}
  if (typeof fn !== 'function') return '<!-- modul ' + name + ' tidak ada, dilewati -->';
  var t = fn.toString();
  var src = t.slice(t.indexOf('{') + 1, t.lastIndexOf('}'));
  var b64 = Utilities.base64EncodeWebSafe(src, Utilities.Charset.UTF_8);
  return '<script>(function () {' +
    'var b = "' + b64 + '".split("-").join("+").split("_").join(String.fromCharCode(47));' +
    'var bin = atob(b), u = new Uint8Array(bin.length);' +
    'for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);' +
    'var code = new TextDecoder("utf-8").decode(u);' +
    'try { new Function(code); } catch (err) { console.error("Modul ' + name + ' rusak: " + err.message); return; }' +
    'code += String.fromCharCode(10, 47, 47) + "# sourceURL=' + name + '.js";' +
    'var s = document.createElement("script"); s.text = code; document.body.appendChild(s);' +
    '})();</script>';
};

/* =========================== DOPOST (API aplikasi) =========================== */
function doPost(e) {
  let res;
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const tok = PropertiesService.getScriptProperties().getProperty('LTA_TOKEN');
    if (!tok) throw apiErr_('NO_SETUP', 'API belum di-setup. Jalankan fungsi setupApi sekali dari editor Apps Script.');
    if (String(body.token || '') !== tok) throw apiErr_('BAD_TOKEN', 'Token salah. Cek lagi token di Pengaturan → Sinkronisasi.');
    apiEnsure_();
    res = { ok: true, version: API_VERSION, data: apiRoute_(String(body.action || ''), body) };
  } catch (err) {
    res = { ok: false, version: API_VERSION, code: err.code || 'ERROR', error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function apiErr_(code, msg) { const e = new Error(msg); e.code = code; return e; }

function apiRoute_(action, b) {
  switch (action) {
    case 'ping': return { now: new Date().toISOString(), tz: Session.getScriptTimeZone(), name: cfg_().name };
    case 'pull': return apiPull_(b.since || '', !!b.full);
    case 'push': return apiPush_(b.ops || []);
    case 'upload': return apiUpload(String(b.name || 'foto.jpg'), String(b.mime || 'image/jpeg'), String(b.b64 || ''), String(b.date || ''));
    case 'thumb': return apiThumb_(String(b.id || ''), Number(b.w) || 600);
    case 'checkPin': return { ok: apiCheckPin(String(b.pin || '')) };
    default: throw apiErr_('BAD_ACTION', 'Aksi tidak dikenal: ' + action);
  }
}

/* =========================== PULL =========================== */
/**
 * since kosong / full=true → semua baris. Selain itu hanya baris dengan updatedAt > since.
 * Selalu mengirim daftar semua kunci per tabel, supaya aplikasi tahu baris yang sudah dihapus.
 */
function apiPull_(since, full) {
  const now = new Date().toISOString();
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const out = { now: now, today: today, tables: {}, cfg: cfg_() };
  API_TABLES.forEach(function (t) {
    if (!SCHEMA[t]) return;
    const cols = SCHEMA[t], key = cols[0], hasU = cols.indexOf('updatedAt') >= 0;
    let rows = rows_(t).filter(function (r) { return String(r[key] || '') !== ''; });
    const keys = rows.map(function (r) { return String(r[key]); });
    if (!full && since && hasU) rows = rows.filter(function (r) { return !r.updatedAt || String(r.updatedAt) > since; });
    out.tables[t] = { keys: keys, rows: rows.map(function (r) { return apiOut_(t, r, today); }), incremental: !full && !!since && hasU };
  });
  return out;
}

function apiOut_(t, r, today) {
  const o = strip_(r);
  if (t === 'Letters' && String(o.openAt) > today && String(o.opened) !== 'true') { o.text = ''; o.sealed = true; }
  return o;
}

/* =========================== PUSH =========================== */
/** ops: [{ t:'Diary', op:'put', row:{...} } | { t:'Diary', op:'del', k:'2026-01-01' } | { t:'Config', op:'put', row:{key,value} }] */
function apiPush_(ops) {
  if (!Array.isArray(ops)) throw apiErr_('BAD_OPS', 'Format data salah');
  if (ops.length > 500) throw apiErr_('TOO_MANY', 'Terlalu banyak perubahan sekaligus (maks 500)');
  const now = new Date().toISOString();
  const byT = {}, results = [];
  ops.forEach(function (o, i) {
    const t = String((o && o.t) || '');
    if (t === 'Config') {
      try {
        const k = String((o.row && o.row.key) || '');
        if (!k || API_CFG_DENY.indexOf(k) >= 0) throw new Error('Config tidak boleh diubah: ' + k);
        setCfg_(k, String(o.row.value == null ? '' : o.row.value));
        results.push({ i: i, ok: true });
      } catch (err) { results.push({ i: i, ok: false, error: String(err.message || err) }); }
      return;
    }
    if (API_TABLES.indexOf(t) < 0 || !SCHEMA[t]) { results.push({ i: i, ok: false, error: 'Tabel tidak dikenal: ' + t }); return; }
    (byT[t] = byT[t] || []).push({ i: i, o: o });
  });
  Object.keys(byT).forEach(function (t) { apiApplyTable_(t, byT[t], now, results); });
  results.sort(function (a, b) { return a.i - b.i; });
  return { now: now, results: results };
}

function apiApplyTable_(t, list, now, results) {
  const s = sheet_(t), cols = SCHEMA[t], n = cols.length, key = cols[0], hasU = cols.indexOf('updatedAt') >= 0;
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const last = s.getLastRow();
    const data = last < 2 ? [] : s.getRange(2, 1, last - 1, n).getDisplayValues();
    const idx = {};
    data.forEach(function (r, j) { const k = uncell_(r[0]); if (k !== '' && idx[k] == null) idx[k] = j; });
    let next = Math.max(last, 1) + 1;
    const dels = [];
    list.forEach(function (it) {
      const o = it.o;
      try {
        if (o.op === 'del') {
          const k = String(o.k == null ? '' : o.k);
          if (idx[k] != null) { dels.push(idx[k] + 2); delete idx[k]; }
          results.push({ i: it.i, ok: true });
          return;
        }
        if (o.op !== 'put' || !o.row) throw new Error('Operasi tidak dikenal');
        const k = String(o.row[key] == null ? '' : o.row[key]).trim();
        if (!k) throw new Error('Kunci kosong (' + key + ')');
        const j = idx[k];
        const old = j != null ? data[j] : null;
        const oldObj = {};
        if (old) cols.forEach(function (c, ci) { oldObj[c] = uncell_(old[ci]); });
        if (t === 'Letters' && old && String(oldObj.openAt) > today) throw new Error('Surat masih tersegel — tidak bisa diubah');
        const row = {};
        cols.forEach(function (c) {
          const v = o.row[c];
          row[c] = (v === undefined) ? (old ? oldObj[c] : '') : v;
        });
        row[key] = k;
        if (hasU) row.updatedAt = now;
        const vals = [cols.map(function (c) { return cell_(row[c]); })];
        if (j != null) {
          s.getRange(j + 2, 1, 1, n).setValues(vals);
          data[j] = vals[0];
        } else {
          s.getRange(next, 1, 1, n).setValues(vals);
          data.push(vals[0]);
          idx[k] = next - 2;
          next++;
        }
        const back = {}; cols.forEach(function (c, ci) { back[c] = uncell_(vals[0][ci]); });
        results.push({ i: it.i, ok: true, row: back });
      } catch (err) {
        results.push({ i: it.i, ok: false, error: String(err.message || err) });
      }
    });
    dels.sort(function (a, b) { return b - a; }).forEach(function (r) { s.deleteRow(r); });
  } finally {
    invalidate_(t);
    lock.releaseLock();
  }
}

/* =========================== FOTO =========================== */
function apiThumb_(id, w) {
  if (!id) throw apiErr_('BAD_ID', 'ID foto kosong');
  w = Math.max(100, Math.min(1600, Math.round(w)));
  let blob = null;
  try {
    const meta = JSON.parse(UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?fields=thumbnailLink', {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
    }).getContentText());
    if (meta.thumbnailLink) blob = UrlFetchApp.fetch(meta.thumbnailLink.replace(/=s\d+$/, '=s' + w), { muteHttpExceptions: true }).getBlob();
  } catch (e) {}
  if (!blob) { try { blob = DriveApp.getFileById(id).getThumbnail(); } catch (e) {} }
  if (!blob) throw apiErr_('NO_THUMB', 'Pratinjau foto tidak tersedia');
  return { mime: blob.getContentType() || 'image/jpeg', b64: Utilities.base64Encode(blob.getBytes()) };
}

/* =========================== TES (jalankan manual dari editor) =========================== */
function runApiTests() {
  const out = [];
  const t = function (n, f) { try { f(); out.push('✅ ' + n); } catch (e) { out.push('❌ ' + n + ' — ' + e.message); } };
  apiEnsure_();
  const K = '1800-01-02';
  t('push Ibadah', function () { const r = apiPush_([{ t: 'Ibadah', op: 'put', row: { date: K, data: { subuh: 2 } } }]); if (!r.results[0].ok) throw new Error(r.results[0].error); });
  t('pull Ibadah', function () { const p = apiPull_('', true); if (p.tables.Ibadah.keys.indexOf(K) < 0) throw new Error('tidak ketemu'); });
  t('pull incremental', function () { const p = apiPull_(new Date(Date.now() + 864e5).toISOString(), false); if (p.tables.Ibadah.rows.length) throw new Error('harusnya kosong'); });
  t('hapus Ibadah', function () { apiPush_([{ t: 'Ibadah', op: 'del', k: K }]); if (getRow_('Ibadah', K)) throw new Error('masih ada'); });
  t('tolak pinHash', function () { const r = apiPush_([{ t: 'Config', op: 'put', row: { key: 'pinHash', value: 'x' } }]); if (r.results[0].ok) throw new Error('harusnya ditolak'); });
  Logger.log(out.join('\n'));
  return out;
}
