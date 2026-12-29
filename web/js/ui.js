/* LIFE TIMELINE V4.0 — ui.js : router, navigasi, sheet, toast, perayaan, deteksi pencapaian */
'use strict';
const TABS = [['today', 'Hari ini', 'today'], ['habit', 'Habit', 'habit'], ['ibadah', 'Ibadah', 'ibadah'], ['diary', 'Diary', 'diary'], ['more', 'Lainnya', 'more']];
const SUB = { life: 'more', targets: 'more', focus: 'more', health: 'more', reflect: 'more', awards: 'more', settings: 'more', report: 'more' };
const VIEWS = {};

const UI = {
  route: 'today', arg: '', sheetRender: null,
  nav() {
    const b = TABS.map(t => '<button data-go="' + t[0] + '" aria-label="' + t[1] + '">' + svg(t[2]) + '<span>' + t[1] + '</span></button>').join('');
    $('#tabs').innerHTML = b;
    $('#rail').innerHTML = '<div class="logo">∞</div>' + b + '<span class="sp"></span><button data-go="settings" aria-label="Pengaturan">' + svg('gear') + '<span>Atur</span></button>';
    document.addEventListener('click', e => {
      const g = e.target.closest('[data-go]');
      if (g) { e.preventDefault(); UI.go(g.dataset.go); }
    });
  },
  go(r, arg) { const h = '#' + r + (arg ? '/' + arg : ''); if (location.hash === h) UI.render(); else location.hash = h; },
  parse() {
    const h = decodeURIComponent(location.hash.slice(1));
    const [r, ...rest] = h.split('/');
    this.route = VIEWS[r] ? r : 'today';
    this.arg = rest.join('/');
  },
  render() {
    this.parse();
    const top = SUB[this.route] || this.route;
    $$('#tabs [data-go],#rail [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === top || (b.dataset.go === 'settings' && this.route === 'settings')));
    try { VIEWS[this.route](this.arg); }
    catch (e) { console.error(e); $('#view').innerHTML = '<div class="empty"><div class="big">⚠️</div><h3>Halaman gagal dimuat</h3><p>' + esc(e.message) + '</p></div>'; }
  },
  refresh: debounce(() => {
    const a = document.activeElement;
    if (a && $('#view').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
    UI.render();
  }, 120),

  /* ---------- sheet (pop-up bawah) ---------- */
  sheet(title, body, opts) {
    opts = opts || {};
    const s = $('#sheet');
    const draw = () => { s.innerHTML = '<div class="grab"></div><div class="sh-h"><h2>' + title + '</h2><button class="ib" data-close aria-label="Tutup">' + svg('close') + '</button></div>' + (typeof body === 'function' ? body() : body); if (opts.onDraw) opts.onDraw(s); };
    UI.sheetRender = typeof body === 'function' ? draw : null;
    draw();
    $('#sheetOv').hidden = false;
    document.body.style.overflow = 'hidden';
    UI._onClose = opts.onClose || null;
    return s;
  },
  closeSheet() { if ($('#sheetOv').hidden) return; $('#sheetOv').hidden = true; document.body.style.overflow = ''; UI.sheetRender = null; const f = UI._onClose; UI._onClose = null; if (f) f(); },
  ask(title, msg, ok, danger) {
    return new Promise(res => {
      $('#askBox').innerHTML = '<h3>' + title + '</h3><p>' + (msg || '') + '</p><div class="row mt2"><span class="sp"></span><button class="btn" data-a="0">Batal</button><button class="btn ' + (danger ? 'bad' : 'p') + '" data-a="1">' + (ok || 'OK') + '</button></div>';
      $('#askOv').hidden = false;
      UI._ask = v => { $('#askOv').hidden = true; UI._ask = null; res(v); };
    });
  },
  toast(msg, kind) {
    const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.innerHTML = msg;
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 3200);
    setTimeout(() => t.remove(), 3600);
  },
  /* ---------- layar perayaan besar ---------- */
  celebrate(o) {
    const q = o.quote || quote(o.qkind || 'success');
    const el = $('#celebrate');
    el.innerHTML = '<div class="celc" style="--cc:' + (o.color || 'var(--gold)') + '"><div class="ic">' + o.ic + '</div><h2>' + esc(o.title) + '</h2><p>' + esc(o.text || '') + '</p>' +
      '<div class="q">“' + esc(q.t) + '”<small>' + esc(q.s) + '</small></div><button class="btn p wide mt2" data-celok>' + (o.btn || 'Alhamdulillah') + '</button></div>';
    el.hidden = false;
    FX.big(o.fx);
  },
  closeCelebrate() { $('#celebrate').hidden = true; Rewards.next(); }
};

/* tutup overlay */
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]') || e.target.id === 'sheetOv') { UI.closeSheet(); return; }
  if (e.target.closest('[data-celok]') || e.target.id === 'celebrate') { UI.closeCelebrate(); return; }
  const a = e.target.closest('#askBox [data-a]'); if (a && UI._ask) { UI._ask(a.dataset.a === '1'); return; }
  if (e.target.id === 'askOv' && UI._ask) UI._ask(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (UI._ask) UI._ask(false); else if (!$('#celebrate').hidden) UI.closeCelebrate(); else UI.closeSheet();
});
window.onNativeBack = () => {
  if (UI._ask) { UI._ask(false); return true; }
  if (!$('#celebrate').hidden) { UI.closeCelebrate(); return true; }
  if (!$('#sheetOv').hidden) { UI.closeSheet(); return true; }
  if (UI.route !== 'today') { if (SUB[UI.route] && UI.route !== 'more') UI.go('more'); else UI.go('today'); return true; }
  return false;
};

/* =========================== PENCAPAIAN (deteksi & antrean perayaan) =========================== */
const Rewards = {
  last: null, q: [],
  snap() {
    const s = stats(), td = today();
    return { L: s.lvl.L, streak: s.streak, all: dayHabitSummary(td).all, sh5: sholatCount(td) === 5, chal: weekChallenge(td).done, xp: s.xp,
      badges: badgeState().filter(b => b.on).map(b => b.id) };
  },
  init() {
    this.last = this.snap();
    const seen = cfgJ('ltaBadges', null);
    if (!Array.isArray(seen)) setCfg('ltaBadges', this.last.badges);
  },
  /* dipanggil setelah aksi pengguna; el = tombol yang ditekan (untuk efek kecil) */
  after(kind, el, xp) {
    const prev = this.last || this.snap(), now = this.snap();
    this.last = now;
    const gained = now.xp - prev.xp;
    if (el && (xp || gained > 0)) FX.small(el, xp || gained);
    if (now.all && !prev.all) this.push({ mid: 'habit', msg: pick(CHEERS.allHabits) });
    if (now.sh5 && !prev.sh5) this.push({ mid: 'ibadah', msg: pick(CHEERS.sholat5) });
    if (now.chal && !prev.chal) this.push({ big: { ic: weekChallenge().c.ic, title: 'Tantangan minggu ini selesai!', text: weekChallenge().c.t + ' · +100 XP', fx: 'chal' } });
    if (now.streak > prev.streak && [3, 7, 14, 21, 30, 40, 50, 100, 200, 365].includes(now.streak)) this.push({ big: { ic: '🔥', title: 'Streak ' + now.streak + ' hari!', text: 'Kamu aktif ' + now.streak + ' hari berturut-turut. Jangan putus ya!', color: '#fb923c' } });
    if (now.L > prev.L) this.push({ big: { ic: '🚀', title: 'Naik ke level ' + now.L + '!', text: 'Gelar: ' + levelOf(now.xp).title + '. Total ' + fmtNum(now.xp) + ' XP.', fx: 'level', color: '#b07cff' } });
    const seen = new Set(cfgJ('ltaBadges', []));
    const fresh = now.badges.filter(id => !seen.has(id));
    if (fresh.length) {
      fresh.forEach(id => { const b = BADGES.find(x => x.id === id); if (b) this.push({ big: { ic: b.ic, title: 'Lencana baru: ' + b.name, text: b.desc, color: '#ffd166', qkind: id.indexOf('sholat') === 0 || id === 'khatam' || id === 'subuh20' || id === 'jamaah50' ? 'success' : 'success' } }); });
      setCfg('ltaBadges', Array.from(new Set([...seen, ...fresh])));
    }
    if (!this.q.length && kind && !el) { /* aksi tanpa tombol: toast singkat */ }
    this.next();
  },
  silent() { this.last = this.snap(); },
  push(x) { this.q.push(x); },
  busy: false,
  next() {
    if (!$('#celebrate').hidden) return;
    const x = this.q.shift();
    if (!x) return;
    if (x.big) { UI.celebrate(x.big); return; }
    if (x.mid) { FX.mid(x.mid); UI.toast(esc(x.msg), 'ok'); setTimeout(() => this.next(), 1600); }
  }
};
