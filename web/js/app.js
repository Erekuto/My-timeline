/* LIFE TIMELINE V4.0 — app.js : boot, pengingat, notifikasi, QR, ekspor/impor, service worker */
'use strict';
const App = {
  remCfg() { return Object.assign({ habit: true, morning: '06:30', evening: '21:00' }, jparse(lsGet('lta_rem', ''), {})); },
  setRem(r) { lsSet('lta_rem', JSON.stringify(r)); App.reminders(); },
  /* daftar pengingat: dipakai Android (terjadwal native) & web (dicek tiap 30 detik) */
  remList() {
    const r = App.remCfg(), out = [], name = cfg('name', '');
    if (r.habit) habitDefs().forEach(h => { if (/^\d{2}:\d{2}$/.test(h.time)) out.push({ id: 'h_' + h.id, time: h.time, days: h.days, title: h.ic + ' ' + h.name, body: (habitStreak(h) ? 'Streak ' + habitStreak(h) + ' hari, jangan sampai putus! ' : '') + 'Ketuk untuk mencentang.', hash: 'today' }); });
    if (/^\d{2}:\d{2}$/.test(r.morning)) { const q = quote('morning'); out.push({ id: 'morning', time: r.morning, days: [], title: 'Selamat pagi' + (name ? ', ' + name : '') + ' ☀️', body: q.t + ' (' + q.s + ')', hash: 'today' }); }
    if (/^\d{2}:\d{2}$/.test(r.evening)) out.push({ id: 'evening', time: r.evening, days: [], title: 'Cek malam 🌙', body: 'Sudah centang habit, catat sholat, dan tulis 3 syukur hari ini?', hash: 'today', dynamic: true });
    return out;
  },
  reminders() {
    if (!NA) return;
    const td = today(), ev = App.eveningText();
    const list = App.remList().map(r => {
      if (r.dynamic) r.body = ev;
      if (r.id.startsWith('h_')) { const h = habitDefs().find(x => 'h_' + x.id === r.id); if (h && habitDone(h, td)) r.skip = td; }
      return r;
    });
    nativeCall('setReminders', JSON.stringify(list));
  },
  eveningText() {
    const td = today(), hs = dayHabitSummary(td), sc = sholatCount(td), left = hs.total - hs.done, parts = [];
    if (left > 0) parts.push(left + ' habit belum selesai');
    if (sc < 5) parts.push('sholat tercatat ' + sc + '/5');
    if (!get('Diary', td)) parts.push('diary belum diisi');
    return parts.length ? 'Hari ini: ' + parts.join(', ') + '. Masih ada waktu! 💪' : 'MasyaAllah, semua beres hari ini. Tutup dengan muhasabah & syukur 🤲';
  },
  webRemTick() {
    if (NA) return;
    const now = new Date(), hm = pad(now.getHours()) + ':' + pad(now.getMinutes()), td = today();
    App.remList().forEach(r => {
      if (r.time !== hm || (r.days.length && !r.days.includes(now.getDay()))) return;
      const k = 'lta_fired_' + r.id;
      if (lsGet(k, '') === td) return;
      lsSet(k, td);
      if (r.id.startsWith('h_')) { const h = habitDefs().find(x => 'h_' + x.id === r.id); if (h && habitDone(h, td)) return; }
      App.notify(r.title, r.dynamic ? App.eveningText() : r.body);
    });
  },
  async askNotify(force) {
    if (NA) { nativeCall('requestNotif'); return; }
    if (!window.Notification || Notification.permission !== 'default') return;
    if (!force && lsGet('lta_asked', '') === '1') return;
    lsSet('lta_asked', '1');
    try { await Notification.requestPermission(); } catch (e) {}
  },
  async notify(title, body) {
    if (NA) { nativeCall('notify', title, body); return; }
    if (!window.Notification || Notification.permission !== 'granted') { UI.toast('<b>' + esc(title) + '</b><br>' + esc(body)); return; }
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: title }); return; } } catch (e) {}
    try { new Notification(title, { body, icon: 'icons/icon-192.png' }); } catch (e) { UI.toast('<b>' + esc(title) + '</b><br>' + esc(body)); }
  },
  showConnect() {
    const code = connCode();
    const base = NA ? '' : location.origin + location.pathname;
    const link = base ? base + '#connect=' + code : '';
    UI.sheet('Sambungkan perangkat lain', '<p class="sm mut">Di HP/PC lain: ' + (link ? 'pindai QR ini dengan kamera, atau ' : '') + 'buka aplikasi → Pengaturan → Sinkronisasi → tempel kode.</p>' +
      (link ? '<div class="qr mt" id="qrBox"></div>' : '') +
      '<label class="f mt">Kode sambung<code class="k" id="cCode">' + esc(code) + '</code></label>' +
      '<div class="row mt"><button class="btn p wide" data-copy>Salin kode</button>' + (link ? '<button class="btn wide" data-copyl>Salin link</button>' : '') + '</div>' +
      '<div class="banner mt">⚠ Kode ini seperti kunci rumah: siapa pun yang memilikinya bisa membaca datamu. Jangan bagikan ke orang lain.</div>',
    { onDraw: s => {
      if (link) { try { const qr = qrcode(0, 'M'); qr.addData(link); qr.make(); $('#qrBox').innerHTML = qr.createImgTag(5, 0); } catch (e) { $('#qrBox').textContent = 'QR tidak tersedia'; } }
      s.onclick = async e => {
        const t = e.target.closest('[data-copy]') ? code : e.target.closest('[data-copyl]') ? link : null;
        if (t == null) return;
        try { if (NA && typeof NA.copy === 'function') nativeCall('copy', t); else await navigator.clipboard.writeText(t); UI.toast('✅ Tersalin', 'ok'); } catch (er) { UI.toast('Salin manual dari kotak di atas'); }
      };
    } });
  },
  exportJSON() {
    const data = { app: 'LifeTimeline', version: APP_VERSION, exportedAt: new Date().toISOString(), cfg: Object.assign({}, DB.cfg, { pinHash: undefined }), tables: DB.t };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lifetimeline-' + today() + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    UI.toast('✅ Cadangan diunduh', 'ok');
  },
  async importJSON(txt) {
    const d = JSON.parse(txt);
    let n = 0;
    if (d && d.tables) {
      if (!await UI.ask('Impor cadangan?', 'Baris dengan tanggal/ID yang sama akan ditimpa isi cadangan.', 'Impor')) return 0;
      Object.keys(d.tables).forEach(t => { if (!TABLES[t]) return; Object.values(d.tables[t] || {}).forEach(r => { put(t, norm(t, r)); n++; }); });
      Object.keys(d.cfg || {}).forEach(k => { if (k !== 'pinHash' && d.cfg[k] != null) setCfg(k, d.cfg[k]); });
    } else if (d && d.Diary) { // format backup dashboard lama (apiBackupNow)
      if (!await UI.ask('Impor backup dashboard lama?', 'Diary, event, habit, dan lainnya akan digabung.', 'Impor')) return 0;
      Object.keys(TABLES).forEach(t => { (d[t] || []).forEach(r => { if (r[TABLES[t]]) { put(t, norm(t, r)); n++; } }); });
    } else throw new Error('File bukan cadangan Life Timeline');
    Rewards.silent();
    return n;
  },
  themeColor() { const bg = getComputedStyle(document.body).backgroundColor || '#0b0e1a', m = document.querySelector('meta[name=theme-color]'); if (m) m.content = bg; nativeCall('setBars', document.documentElement.dataset.theme === 'light' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: light)').matches)); }
};
window.onNativeResume = () => { Sync.run(); App.reminders(); UI.render(); };
window.onNativePause = () => { diarySaveNow(); App.reminders(); };
window.onNativeEveningText = () => App.eveningText();
window.addEventListener('unhandledrejection', e => { console.error(e.reason); try { UI.toast('⚠ ' + esc((e.reason && e.reason.message) || e.reason), 'err'); } catch (x) {} });

(async function boot() {
  const msg = t => { const b = $('#bootMsg'); if (b) b.textContent = t; };
  try { await loadDB(); } catch (e) { console.error(e); msg('Penyimpanan perangkat tidak tersedia, data sementara.'); }
  // link sambung: #connect=...
  const hc = location.hash.indexOf('#connect=') === 0 ? parseConnCode(location.hash) : null;
  if (hc) history.replaceState(null, '', location.pathname + '#today');
  Lock.init();
  UI.nav();
  onChange(why => { UI.refresh(); });
  Rewards.init();
  if (!location.hash || location.hash === '#') history.replaceState(null, '', location.pathname + '#today');
  UI.render();
  $('#boot').hidden = true; $('#app').hidden = false;
  App.themeColor();
  addEventListener('hashchange', () => { UI.closeSheet(); UI.render(); window.scrollTo(0, 0); });
  if (hc) {
    if (await UI.ask('Sambungkan perangkat ini?', 'Data Life Timeline akan disinkronkan dengan Google Sheet yang sama seperti perangkat asal.', 'Sambungkan')) {
      try { await Sync.connect(hc.url, hc.token); Rewards.silent(); UI.toast('✅ Tersambung & tersinkron', 'ok'); } catch (e) { UI.toast('⚠ ' + esc(e.message), 'err'); }
      UI.render();
    }
  }
  // pengguna baru: sambut
  if (!cfg('name', '') && !Sync.connected() && !lsGet('lta_welcomed', '')) welcome();
  // sinkron berkala
  const doSync = async () => { const ok = await Sync.run(); if (ok) Rewards.silent(); };
  doSync();
  setInterval(() => { if (!document.hidden) doSync(); }, 60000);
  addEventListener('online', doSync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { doSync(); UI.render(); } });
  setInterval(focusTick, 1000);
  setInterval(() => App.webRemTick(), 30000);
  // ganti hari saat aplikasi terbuka melewati tengah malam
  let day = today(); setInterval(() => { if (today() !== day) { day = today(); Rewards.silent(); UI.render(); } }, 60000);
  App.reminders();
  if (!NA && 'serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
})();

function welcome() {
  const st = { name: '', birth: '' };
  UI.sheet('Selamat datang 👋', () =>
    '<p class="mut">Life Timeline membantu membangun habit, menjaga ibadah, menulis diary, dan melihat perjalanan hidupmu. Semua gratis, tanpa iklan.</p>' +
    '<div class="fgrid mt"><label class="f">Nama panggilan<input class="inp" id="wN" maxlength="30" value="' + esc(st.name) + '" placeholder="Nama kamu"></label><label class="f">Tanggal lahir (untuk timeline hidup)<input class="inp" id="wB" type="date" value="' + esc(st.birth) + '"></label></div>' +
    '<button class="btn p wide mt2" data-w="go">Mulai</button><button class="btn ghost wide mt" data-w="sync">Sudah punya data di Google Sheet? Sambungkan</button>',
  { onDraw: s => { s.onclick = e => {
    const b = e.target.closest('[data-w]'); if (!b) return;
    lsSet('lta_welcomed', '1');
    if (b.dataset.w === 'sync') { UI.closeSheet(); UI.go('settings'); return; }
    const n = $('#wN').value.trim(); if (n) setCfg('name', n); if ($('#wB').value) setCfg('birthDate', $('#wB').value);
    UI.closeSheet(); Rewards.silent(); UI.render();
    if (!habitDefs().length) setTimeout(templatePicker, 300);
  }; } });
}
