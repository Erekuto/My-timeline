/* LIFE TIMELINE V4.0 — v-today.js : halaman Hari ini + komponen bersama */
'use strict';
function greet() { const h = new Date().getHours(); return h < 4 ? 'Selamat malam' : h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; }
function syncPill() {
  const st = Sync.state, p = Sync.pending();
  const map = { off: ['', 'Lokal saja'], idle: ['ok', p ? p + ' menunggu' : 'Tersinkron'], busy: ['busy', 'Menyinkron…'], err: ['err', 'Gagal sinkron'], offline: ['err', 'Offline' + (p ? ' · ' + p : '')] };
  const m = map[st] || map.off;
  return '<button class="sync ' + m[0] + '" data-go="settings" title="' + esc(Sync.err || '') + '"><i></i>' + m[1] + '</button>';
}

/* ---------- komponen habit ---------- */
function habitRow(h, date) {
  const done = habitDone(h, date), v = habitVal(h, date);
  const st = habitStreak(h, date);
  const sub = h.type === 'count' ? fmtNum(v) + ' / ' + fmtNum(h.target) + ' ' + esc(h.unit) : (st ? '🔥 ' + st + ' hari' : (h.cat ? esc(h.cat) : 'Ketuk untuk selesai'));
  const right = h.type === 'count'
    ? '<div class="cnt"><button data-hm="' + h.id + '" aria-label="Kurangi">−</button><b>' + fmtNum(v) + '</b><button data-hp="' + h.id + '" aria-label="Tambah">+</button></div>'
    : '<span class="ck">' + svg('check') + '</span>';
  const prog = h.type === 'count' ? '<span class="prog"><i style="width:' + Math.min(100, v / h.target * 100) + '%"></i></span>' : '';
  return '<div class="hab' + (done ? ' done' : '') + '" style="--hc:' + esc(h.color) + '" data-ht="' + h.id + '" role="button" tabindex="0" aria-pressed="' + done + '">' +
    '<span class="ic">' + esc(h.ic) + '</span><span class="tx"><b>' + esc(h.name) + '</b><small>' + sub + (h.type === 'count' && st ? ' · 🔥 ' + st : '') + '</small></span>' + right + prog + '</div>';
}
function habitStep(h) { return h.unit === 'menit' ? 5 : h.unit === 'langkah' ? 500 : h.target >= 100 ? Math.round(h.target / 10) : 1; }
function bindHabits(root, date, rerender) {
  root.addEventListener('click', e => {
    const p = e.target.closest('[data-hp]'), m = e.target.closest('[data-hm]'), t = e.target.closest('[data-ht]');
    const H = id => habitDefs().find(x => x.id === id);
    if (p || m) {
      e.stopPropagation();
      const h = H((p || m).dataset.hp || (p || m).dataset.hm); if (!h) return;
      const was = habitDone(h, date);
      setHabitVal(h, date, habitVal(h, date) + (p ? habitStep(h) : -habitStep(h)));
      if (!was && habitDone(h, date)) Rewards.after('habit', p, 10); else Rewards.silent();
      rerender(); return;
    }
    if (t && !e.target.closest('.cnt')) {
      const h = H(t.dataset.ht); if (!h) return;
      if (h.type === 'count') { UI.go('habit', h.id); return; }
      const was = habitDone(h, date);
      setHabitVal(h, date, !was);
      if (!was) { Rewards.after('habit', t.querySelector('.ck'), 10); if (Math.random() < .35) UI.toast(pick(CHEERS.habit), 'ok'); } else Rewards.silent();
      rerender();
    }
  });
  root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-ht]')) { e.preventDefault(); e.target.click(); } });
}

/* ---------- komponen sholat ---------- */
function sholatRow(date) {
  const d = ibDay(date);
  return '<div class="sholat">' + SHOLAT.map(s => { const v = num(d[s[0]]); return '<button class="sb s' + v + '" data-sh="' + s[0] + '" aria-label="' + s[1] + ': ' + (v === 2 ? 'berjamaah' : v ? 'sudah' : 'belum') + '"><span class="d">' + (v ? '✓' : '') + '</span>' + s[1] + '<small class="xs mut">' + (v === 2 ? 'jamaah' : v ? 'sendiri' : '—') + '</small></button>'; }).join('') + '</div>';
}
function bindSholat(root, date, rerender) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-sh]'); if (!b) return;
    const k = b.dataset.sh, v = (num(ibDay(date)[k]) + 1) % 3;
    setIb(date, { [k]: v });
    if (v > 0) Rewards.after('sholat', b, v === 2 ? 15 : 10); else Rewards.silent();
    rerender();
  });
}

/* ---------- pilih habit template (untuk pengguna baru) ---------- */
function templatePicker() {
  const have = new Set(habitDefs(true).map(h => h.name.toLowerCase()));
  const chosen = new Set();
  UI.sheet('Pilih habit untuk dimulai', () =>
    '<p class="mut sm mb">Mulai dari 3–5 habit saja supaya mudah konsisten. Bisa diubah kapan saja.</p><div class="list">' +
    HABIT_TEMPLATES.map((t, i) => '<button class="li" data-tp="' + i + '" style="--hc:' + t.color + ';' + (chosen.has(i) ? 'border-color:var(--acc)' : '') + '"' + (have.has(t.name.toLowerCase()) ? ' disabled' : '') + '><span class="ic">' + t.ic + '</span><span class="sp"><b>' + esc(t.name) + '</b><small>' + (t.type === 'count' ? 'Target ' + t.target + ' ' + t.unit + '/hari' : 'Cek harian') + ' · ' + t.cat + (have.has(t.name.toLowerCase()) ? ' · sudah ada' : '') + '</small></span>' + (chosen.has(i) ? svg('check', 22) : '') + '</button>').join('') +
    '</div><button class="btn p wide mt2" data-tpok>Tambahkan ' + (chosen.size ? chosen.size + ' habit' : '') + '</button><button class="btn ghost wide mt" data-tpnew>+ Buat habit sendiri</button>',
    { onDraw: s => {
      s.onclick = e => {
        const b = e.target.closest('[data-tp]');
        if (b && !b.disabled) { const i = +b.dataset.tp; chosen.has(i) ? chosen.delete(i) : chosen.add(i); UI.sheetRender(); return; }
        if (e.target.closest('[data-tpnew]')) { UI.closeSheet(); habitEditor(); return; }
        if (e.target.closest('[data-tpok]')) {
          if (!chosen.size) { UI.toast('Pilih minimal 1 habit'); return; }
          const list = habitDefs(true);
          chosen.forEach(i => { const t = HABIT_TEMPLATES[i]; list.push({ id: uid().slice(-8), name: t.name, ic: t.ic, type: t.type || 'check', target: t.target || 1, unit: t.unit || '', days: [], time: '', color: t.color, cat: t.cat, archived: false, created: today() }); });
          saveHabitDefs(list); UI.closeSheet(); Rewards.silent(); UI.toast('✅ ' + chosen.size + ' habit ditambahkan. Bismillah!', 'ok'); UI.render();
        }
      };
    } });
}

/* =========================== HALAMAN HARI INI =========================== */
VIEWS.today = function () {
  const td = today(), s = stats(), L = s.lvl, hs = dayHabitSummary(td), sc = sholatCount(td);
  const tot = hs.total + 5, dn = hs.done + sc, pct = Math.round(dn / tot * 100);
  const xpT = dayXP(td).total, badgesOn = badgeState().filter(b => b.on).length;
  const pm = personalMessage(), ch = weekChallenge(td);
  const habits = habitDefs().filter(h => habitScheduled(h, td));
  let wk = '', mx = 1;
  const days = []; for (let i = 6; i >= 0; i--) { const d = addD(td, -i); const x = dayXP(d).total; mx = Math.max(mx, x); days.push([d, x]); }
  wk = days.map(([d, x]) => '<div title="' + fmtD(d) + ': ' + x + ' XP"><em class="xs mut">' + (x || '') + '</em><i class="' + (d === td ? 'today' : '') + '" style="height:' + Math.max(4, x / mx * 90) + '%"></i><span>' + DNS[pd(d).getDay()] + '</span></div>').join('');
  const he = hDay(td), hc = hCfg();
  $('#view').innerHTML =
    '<div class="hello"><div class="sp"><h1>' + greet() + ', ' + esc(cfg('name', 'kamu')) + '</h1><div class="sub">' + fmtDL(td) + ' · ' + esc(hijri()) + '</div></div>' + syncPill() + '</div>' +
    '<div class="g2"><div>' +
    '<section class="hero"><div class="hero-top"><div class="ring" style="--p:' + pct + '"><b>' + pct + '%</b><small>hari ini</small></div>' +
    '<div class="lvl"><div class="t">Level ' + L.L + ' · ' + L.title + '</div><div class="n">' + fmtNum(s.xp) + ' XP</div><div class="bar"><i style="width:' + (L.cur / L.need * 100) + '%"></i></div><div class="x">' + fmtNum(L.need - L.cur) + ' XP lagi ke level ' + (L.L + 1) + '</div></div></div>' +
    '<div class="stats3"><div><b>🔥 ' + s.streak + '</b><span>hari streak</span></div><div><b>+' + xpT + '</b><span>XP hari ini</span></div><button data-go="awards"><b>🏅 ' + badgesOn + '</b><span>lencana</span></button></div>' +
    '<div class="msg">' + esc(pm.m) + '</div></section>' +
    '<div class="quote mt"><p>“' + esc(pm.q.t) + '”</p><small>' + esc(pm.q.s) + '</small></div>' +
    '<div class="sec"><h2>Sholat hari ini</h2><span class="sp"></span><button class="btn sm ghost" data-go="ibadah">Ibadah lain ›</button></div><div id="tSh">' + sholatRow(td) + '</div>' +
    '<p class="xs mut mt">Ketuk sekali = sudah sholat, dua kali = berjamaah, tiga kali = batal.</p>' +
    '</div><div>' +
    '<div class="sec" style="margin-top:4px"><h2>Habit hari ini</h2><span class="mut sm">' + hs.done + '/' + hs.total + '</span><span class="sp"></span><button class="btn sm ghost" data-go="habit">Kelola ›</button></div>' +
    '<div class="list" id="tHab">' + (habits.length ? habits.map(h => habitRow(h, td)).join('') : '<div class="card empty"><div class="big">🌱</div><h3>Belum ada habit</h3><p>Pilih beberapa kebiasaan baik untuk dibangun.</p><button class="btn p mt" data-act="tpl">Pilih habit</button></div>') + '</div>' +
    '<div class="sec"><h2>Cepat</h2></div><div class="quick">' +
    '<button class="qa" data-go="diary"><span class="ic">✍️</span>Diary</button>' +
    '<button class="qa" data-go="focus"><span class="ic">🎯</span>Fokus</button>' +
    '<button class="qa" data-act="water"><span class="ic">💧</span>Minum ' + num(he.water) + '/' + hc.water + '</button>' +
    '<button class="qa" data-go="reflect"><span class="ic">🤲</span>Syukur</button></div>' +
    '<div class="card mt"><div class="chal"><span class="ic">' + ch.c.ic + '</span><div class="sp"><div class="xs mut">TANTANGAN MINGGU INI · +100 XP</div><b>' + esc(ch.c.t) + '</b><div class="bar ' + (ch.done ? 'ok' : '') + ' mt"><i style="width:' + Math.min(100, ch.v / ch.c.goal * 100) + '%"></i></div><div class="xs mut mt">' + (ch.done ? '✅ Selesai! Bonus didapat' : (ch.c.fmt ? ch.c.fmt(ch.v) + ' / ' + ch.c.fmt(ch.c.goal) : ch.v + ' / ' + ch.c.goal)) + '</div></div></div></div>' +
    '<div class="card mt"><div class="row"><b>XP 7 hari terakhir</b><span class="sp"></span><button class="btn sm ghost" data-go="report">Laporan ›</button></div><div class="week mt">' + wk + '</div></div>' +
    '</div></div>';
  const v = $('#view');
  bindHabits($('#tHab'), td, () => UI.render());
  bindSholat($('#tSh'), td, () => UI.render());
  v.onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'tpl') templatePicker();
    if (a.dataset.act === 'water') { const w = num(hDay(td).water) + 1; setH(td, { water: w }); if (w === hCfg().water) { Rewards.after('water', a, 10); UI.toast('💧 Target minum hari ini tercapai!', 'ok'); } else { FX.small(a); Rewards.silent(); } UI.render(); }
  };
};
