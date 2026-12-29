/* LIFE TIMELINE V4.0 — v-more.js : Lainnya, Hidup, Target, Fokus, Kesehatan, Refleksi, Pencapaian, Laporan, Pengaturan */
'use strict';
const back = (to) => '<button class="ib" data-go="' + (to || 'more') + '" aria-label="Kembali">' + svg('left') + '</button>';

/* =========================== LAINNYA =========================== */
VIEWS.more = function () {
  const s = stats(), L = s.lvl;
  const T = [['life', '🧭', 'Hidup', 'Timeline umur & ringkasan tahun'], ['targets', '🎯', 'Target & Milestone', 'Tujuan hidup dan momen penting'], ['focus', '⏱️', 'Fokus', 'Timer Pomodoro'], ['health', '💪', 'Kesehatan', 'Tidur, air, olahraga, berat'],
    ['reflect', '🤲', 'Refleksi', 'Syukur, muhasabah, review, Life Wheel'], ['awards', '🏅', 'Pencapaian', 'Level, XP, lencana'], ['report', '📊', 'Laporan mingguan', 'Kartu kemajuan untuk dibagikan'], ['settings', '⚙️', 'Pengaturan', 'Sinkron, pengingat, tema']];
  $('#view').innerHTML = '<div class="ph"><div class="sp"><h1>Lainnya</h1><div class="sub">Semua alat untuk bertumbuh</div></div>' + syncPill() + '</div>' +
    '<button class="hero" data-go="awards" style="width:100%;text-align:left"><div class="hero-top"><div class="boot-logo" style="width:56px;height:56px;font-size:28px;border-radius:18px">' + L.L + '</div><div class="lvl"><div class="t">' + esc(cfg('name', 'Profil')) + ' · ' + L.title + '</div><div class="n">' + fmtNum(s.xp) + ' XP</div><div class="bar"><i style="width:' + (L.cur / L.need * 100) + '%"></i></div><div class="x">🔥 ' + s.streak + ' hari · 🏅 ' + badgeState().filter(b => b.on).length + '/' + BADGES.length + ' lencana</div></div></div></button>' +
    '<div class="tiles mt">' + T.map(t => '<button class="tile" data-go="' + t[0] + '"><span class="ic">' + t[1] + '</span><b>' + t[2] + '</b><small>' + t[3] + '</small></button>').join('') + '</div>';
};

/* =========================== HIDUP =========================== */
function birthY() { return pd(cfg('birthDate', '1995-01-01')).getFullYear(); }
function maxAge() { return clamp(num(cfg('maxAge', 80)) || 80, 40, 120); }
function phaseOf(y) { return all('Phases').find(p => y >= num(p.start) && y <= num(p.end)); }
VIEWS.life = function () {
  const by = birthY(), n = maxAge(), ty = new Date().getFullYear(), bd = pd(cfg('birthDate', '1995-01-01'));
  const age = Math.floor((new Date() - bd) / (365.2425 * 864e5)), lived = clamp((new Date() - bd) / (n * 365.2425 * 864e5), 0, 1);
  const evY = new Set(all('Events').map(e => String(e.date).slice(0, 4)));
  const diaryY = {}; all('Diary').forEach(r => { const y = r.date.slice(0, 4); diaryY[y] = (diaryY[y] || 0) + 1; });
  let cells = '';
  for (let a = 0; a <= n; a++) {
    const y = by + a, ph = phaseOf(y), yr = get('Years', String(y));
    const f = y > ty ? 0 : yr ? 100 : Math.round(Math.min(1, (diaryY[y] || 0) / 365) * 100);
    cells += '<button class="yc' + (y === ty ? ' cur' : '') + (y > ty ? ' fut' : '') + (evY.has(String(y)) ? ' ev' : '') + '" style="--f:' + f + ';' + (ph ? '--pc:' + esc(ph.color) : '') + '" data-y="' + y + '" title="' + y + ' · umur ' + a + (ph ? ' · ' + esc(ph.name) : '') + '"><span>' + y + '</span><small>' + a + ' th</small></button>';
  }
  const phases = all('Phases').sort((a, b) => num(a.start) - num(b.start));
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Hidup</h1><div class="sub">1 kotak = 1 tahun · warna = fase hidup · isi = catatan / ringkasan</div></div><button class="btn" data-act="prof">' + svg('edit', 18) + 'Profil</button></div>' +
    '<div class="kpis"><div class="kpi"><b>' + age + ' th</b><span>umur sekarang</span></div><div class="kpi"><b>' + (lived * 100).toFixed(1) + '%</b><span>perjalanan hidup (s.d. ' + n + ' th)</span></div><div class="kpi"><b>' + all('Years').length + '</b><span>tahun diringkas</span></div><div class="kpi"><b>' + all('Events').filter(e => e.type !== 'target').length + '</b><span>milestone</span></div></div>' +
    '<div class="card mt"><div class="bar"><i style="width:' + lived * 100 + '%"></i></div><div class="row mt xs mut"><span>' + by + '</span><span class="sp"></span><span>Hari ini</span><span class="sp"></span><span>' + (by + n) + '</span></div></div>' +
    (phases.length ? '<div class="chips mt">' + phases.map(p => '<button class="pill" style="--pc:' + esc(p.color || '#7c8cff') + ';padding:6px 12px" data-ph="' + esc(p.id) + '">' + esc(p.name) + ' · ' + esc(p.start) + '–' + esc(p.end) + '</button>').join('') + '<button class="pill" data-ph="" style="padding:6px 12px">+ Fase</button></div>' : '<div class="row mt"><button class="btn sm" data-ph="">+ Tambah fase hidup (SD, kuliah, kerja…)</button></div>') +
    '<div class="life mt">' + cells + '</div>';
  $('#view').onclick = e => {
    const y = e.target.closest('[data-y]'), ph = e.target.closest('[data-ph]'), a = e.target.closest('[data-act]');
    if (y) yearSheet(+y.dataset.y);
    if (ph) phaseEditor(ph.dataset.ph);
    if (a && a.dataset.act === 'prof') profileSheet();
  };
};
function yearSheet(y) {
  const r = get('Years', String(y)) || { year: String(y), summary: '', highlight: '', mood: '', rating: 0, tags: '', media: [] };
  const st = { summary: r.summary || '', highlight: r.highlight || '', mood: r.mood || '', rating: num(r.rating) };
  const ev = all('Events').filter(e => String(e.date).startsWith(String(y))).sort((a, b) => a.date.localeCompare(b.date));
  const dd = all('Diary').filter(x => x.date.startsWith(String(y))).length;
  const ph = phaseOf(y);
  UI.sheet(y + ' · umur ' + (y - birthY()), () =>
    (ph ? '<span class="pill" style="--pc:' + esc(ph.color) + '">' + esc(ph.name) + '</span> ' : '') + '<span class="mut sm">' + dd + ' catatan diary · ' + ev.length + ' event</span>' +
    (ev.length ? '<div class="list mt">' + ev.map(e => '<div class="li"><span class="ic">' + (e.type === 'target' ? '🎯' : '⭐') + '</span><span class="sp"><b>' + esc(e.title) + '</b><small>' + fmtD(e.date) + '</small></span></div>').join('') + '</div>' : '') +
    '<div class="fgrid mt"><label class="f">Momen terbaik tahun ini<input class="inp" id="ysH" maxlength="120" value="' + esc(st.highlight) + '" placeholder="Contoh: lulus SMA, pindah ke Taiwan…"></label>' +
    '<label class="f">Ringkasan cerita<textarea class="inp" id="ysS" placeholder="Sekolah/kerja di mana? Siapa orang penting? Apa pelajarannya?">' + esc(st.summary) + '</textarea></label>' +
    '<div class="f"><span>Mood tahun ini</span><div class="moods">' + MOODS.map(m => '<button data-ym="' + m[0] + '" class="' + (st.mood === m[0] ? 'on' : '') + '">' + m[0] + '</button>').join('') + '</div></div>' +
    '<div class="f"><span>Rating</span><div class="chips">' + [1, 2, 3, 4, 5].map(i => '<button class="chip' + (st.rating >= i ? ' on' : '') + '" data-yr="' + i + '">★</button>').join('') + '</div></div></div>' +
    '<button class="btn p wide mt2" data-ysave>Simpan ringkasan</button>',
  { onDraw: s => {
    const keep = () => { st.highlight = $('#ysH').value; st.summary = $('#ysS').value; };
    s.onclick = e => {
      const m = e.target.closest('[data-ym]'), rt = e.target.closest('[data-yr]');
      if (m) { keep(); st.mood = st.mood === m.dataset.ym ? '' : m.dataset.ym; UI.sheetRender(); return; }
      if (rt) { keep(); const v = +rt.dataset.yr; st.rating = st.rating === v ? 0 : v; UI.sheetRender(); return; }
      if (e.target.closest('[data-ysave]')) {
        keep();
        const empty = !st.summary.trim() && !st.highlight.trim() && !st.mood && !st.rating;
        if (empty) { if (get('Years', String(y))) del('Years', String(y)); }
        else put('Years', { year: String(y), summary: st.summary, highlight: st.highlight.trim(), mood: st.mood, rating: st.rating, tags: r.tags || '', media: r.media || [] });
        UI.closeSheet(); if (!empty) Rewards.after('year', null, 0); else Rewards.silent(); UI.toast('✅ Ringkasan ' + y + ' tersimpan', 'ok'); UI.render();
      }
    };
  } });
}
function phaseEditor(id) {
  const p = id ? get('Phases', id) : { id: uid(), name: '', start: new Date().getFullYear() - 5, end: new Date().getFullYear(), color: HABIT_COLORS[all('Phases').length % HABIT_COLORS.length] };
  if (!p) return;
  UI.sheet(id ? 'Ubah fase hidup' : 'Fase hidup baru', '<div class="fgrid"><label class="f">Nama fase<input class="inp" id="pnN" maxlength="40" value="' + esc(p.name) + '" placeholder="Contoh: Kuliah, Kerja di Taiwan"></label><div class="fgrid two"><label class="f">Tahun mulai<input class="inp" id="pnS" type="number" value="' + esc(p.start) + '"></label><label class="f">Tahun selesai<input class="inp" id="pnE" type="number" value="' + esc(p.end) + '"></label></div><label class="f">Warna<input class="inp" id="pnC" type="color" value="' + esc(p.color || '#7c8cff') + '" style="height:46px"></label></div>' +
    '<button class="btn p wide mt2" data-ok>Simpan</button>' + (id ? '<button class="btn bad wide mt" data-del>Hapus fase</button>' : ''),
  { onDraw: s => { s.onclick = async e => {
    if (e.target.closest('[data-ok]')) { const nm = $('#pnN').value.trim(); if (!nm) { UI.toast('Nama wajib diisi', 'err'); return; } let a = num($('#pnS').value), b = num($('#pnE').value); if (b < a) [a, b] = [b, a]; put('Phases', { id: p.id, name: nm, start: String(a), end: String(b), color: $('#pnC').value }); UI.closeSheet(); UI.render(); }
    if (e.target.closest('[data-del]') && await UI.ask('Hapus fase ini?', '', 'Hapus', true)) { del('Phases', p.id); UI.closeSheet(); UI.render(); }
  }; } });
}
function profileSheet() {
  UI.sheet('Profil', '<div class="fgrid"><label class="f">Nama panggilan<input class="inp" id="prN" maxlength="30" value="' + esc(cfg('name', '')) + '"></label><label class="f">Tanggal lahir<input class="inp" id="prB" type="date" value="' + esc(cfg('birthDate', '')) + '"></label><label class="f">Timeline sampai umur<input class="inp" id="prM" type="number" min="40" max="120" value="' + maxAge() + '"></label></div><button class="btn p wide mt2" data-ok>Simpan</button>',
    { onDraw: s => { s.onclick = e => { if (!e.target.closest('[data-ok]')) return; const n = $('#prN').value.trim(); if (n) setCfg('name', n); if ($('#prB').value) setCfg('birthDate', $('#prB').value); setCfg('maxAge', String(clamp(num($('#prM').value) || 80, 40, 120))); UI.closeSheet(); UI.toast('✅ Profil disimpan', 'ok'); UI.render(); }; } });
}

/* =========================== TARGET & MILESTONE =========================== */
let TGT_TAB = 'target';
const STATUS = ['Plan', 'On progress', 'Done', 'Mundur', 'Batal'];
const STATUS_C = { 'Plan': '#8b93bd', 'On progress': '#7c8cff', 'Done': '#34d399', 'Mundur': '#fbbf24', 'Batal': '#f87171' };
function stepsOf(tid) { return all('Steps').filter(s => s.targetId === tid).sort((a, b) => a.ord - b.ord); }
function recalcTarget(tid) {
  const e = get('Events', tid); if (!e) return null;
  const st = stepsOf(tid); if (!st.length) return e;
  const p = Math.round(st.filter(s => s.done).length / st.length * 100);
  const o = Object.assign({}, e, { progress: p });
  if (p === 100) o.status = 'Done'; else if (o.status === 'Done' || (o.status === 'Plan' && p > 0)) o.status = 'On progress';
  return put('Events', o);
}
VIEWS.targets = function () {
  const td = today();
  const tg = all('Events').filter(e => e.type === 'target').sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || String(a.deadline || a.date).localeCompare(String(b.deadline || b.date)));
  const ms = all('Events').filter(e => e.type !== 'target').sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const body = TGT_TAB === 'target'
    ? (tg.length ? '<div class="g2">' + tg.map(e => { const dl = e.deadline || e.date, dd = daysBetween(td, dl), sc = STATUS_C[e.status] || '#8b93bd', st = stepsOf(e.id), nx = st.find(s => !s.done);
      return '<button class="tgt" data-ev="' + esc(e.id) + '"><div class="row"><span class="pill" style="--pc:' + sc + '">' + esc(e.status || 'Plan') + '</span><span class="sp"></span><span class="xs mut">' + (e.status === 'Done' ? '✅ Tercapai' : dd >= 0 ? '⏳ ' + dd + ' hari lagi' : '⚠ lewat ' + (-dd) + ' hari') + '</span></div><h3 class="mt" style="font-size:17px">' + esc(e.title) + '</h3><div class="row mt"><b style="color:' + sc + ';font-size:22px">' + num(e.progress) + '%</b><span class="sp"></span><span class="xs mut">🎯 ' + fmtD(dl) + '</span></div><div class="bar mt"><i style="width:' + num(e.progress) + '%;background:' + sc + '"></i></div>' + (st.length ? '<div class="xs mut mt">🪜 ' + st.filter(s => s.done).length + '/' + st.length + ' langkah' + (nx ? ' · berikutnya: <b>' + esc(nx.title) + '</b>' : '') + '</div>' : '') + '</button>'; }).join('') + '</div>'
      : '<div class="card empty"><div class="big">🎯</div><h3>Belum ada target</h3><p>Tulis tujuan hidupmu, lalu pecah menjadi langkah kecil.</p></div>')
    : (ms.length ? '<div class="list">' + ms.map(e => '<button class="li" data-ev="' + esc(e.id) + '"><span class="ic">⭐</span><span class="sp"><b>' + esc(e.title) + '</b><small>' + fmtD(e.date) + ' · umur ' + (pd(e.date).getFullYear() - birthY()) + (e.location ? ' · 📍 ' + esc(e.location) : '') + '</small></span></button>').join('') + '</div>'
      : '<div class="card empty"><div class="big">⭐</div><h3>Belum ada milestone</h3><p>Catat momen besar: lulus, kerja pertama, menikah, pindah negara…</p></div>');
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Target & Milestone</h1><div class="sub">' + tg.filter(e => e.status === 'Done').length + '/' + tg.length + ' target tercapai · ' + ms.length + ' milestone</div></div><button class="btn p" data-new>' + svg('plus', 18) + (TGT_TAB === 'target' ? 'Target' : 'Milestone') + '</button></div>' +
    '<div class="seg mb" style="max-width:360px"><button data-tab="target" class="' + (TGT_TAB === 'target' ? 'on' : '') + '">🎯 Target</button><button data-tab="ms" class="' + (TGT_TAB === 'ms' ? 'on' : '') + '">⭐ Milestone</button></div>' + body;
  $('#view').onclick = e => {
    const t = e.target.closest('[data-tab]'), ev = e.target.closest('[data-ev]');
    if (t) { TGT_TAB = t.dataset.tab; UI.render(); }
    if (ev) eventEditor(ev.dataset.ev);
    if (e.target.closest('[data-new]')) eventEditor('', TGT_TAB === 'target' ? 'target' : 'milestone');
  };
};
function eventEditor(id, type) {
  const e0 = id ? get('Events', id) : null;
  const e = Object.assign({ id: uid(), type: type || 'milestone', date: today(), title: '', status: type === 'target' ? 'Plan' : 'Done', progress: type === 'target' ? 0 : 100, deadline: '', desc: '', media: [], location: '', tags: '' }, e0 || {});
  const isT = e.type === 'target';
  const keep = () => { e.title = $('#evT').value; e.date = $('#evD').value || e.date; e.desc = $('#evDs').value; e.tags = $('#evTg').value; if ($('#evL')) e.location = $('#evL').value; if (isT) { e.deadline = $('#evDl').value; e.status = $('#evS').value; if ($('#evP') && !stepsOf(e.id).length) e.progress = num($('#evP').value); } };
  UI.sheet((id ? 'Ubah ' : '') + (isT ? 'Target' : 'Milestone'), () => {
    const st = stepsOf(e.id);
    return '<div class="fgrid"><label class="f">Judul<input class="inp" id="evT" maxlength="100" value="' + esc(e.title) + '" placeholder="' + (isT ? 'Contoh: Dapat APRC Taiwan' : 'Contoh: Mulai kerja di Taiwan') + '"></label>' +
      '<div class="fgrid two"><label class="f">' + (isT ? 'Tanggal mulai' : 'Tanggal') + '<input class="inp" id="evD" type="date" value="' + esc(e.date) + '"></label>' + (isT ? '<label class="f">Deadline<input class="inp" id="evDl" type="date" value="' + esc(e.deadline) + '"></label>' : '<label class="f">Lokasi<input class="inp" id="evL" value="' + esc(e.location) + '"></label>') + '</div>' +
      (isT ? '<label class="f">Status<select class="inp" id="evS">' + STATUS.map(s => '<option' + (e.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
        (st.length ? '<div class="f"><span>Progress ' + num(e.progress) + '% (otomatis dari langkah)</span><div class="bar"><i style="width:' + num(e.progress) + '%"></i></div></div>' : '<label class="f">Progress: <b>' + num(e.progress) + '%</b><input type="range" id="evP" min="0" max="100" step="5" value="' + num(e.progress) + '"></label>') : '') +
      '<label class="f">Cerita / deskripsi<textarea class="inp" id="evDs">' + esc(e.desc) + '</textarea></label><label class="f">Tag<input class="inp" id="evTg" value="' + esc(e.tags) + '" placeholder="Kerja, Keluarga"></label></div>' +
      (isT ? '<h3 class="mt2" style="font-size:16px">🪜 Langkah-langkah</h3>' + (id ? '<div class="list mt">' + st.map(s => '<label class="step' + (s.done ? ' done' : '') + '"><input type="checkbox" data-sd="' + esc(s.id) + '"' + (s.done ? ' checked' : '') + '><span class="sp">' + esc(s.title) + '</span><button class="ib" style="width:32px;height:32px" data-sx="' + esc(s.id) + '" aria-label="Hapus">' + svg('close', 14) + '</button></label>').join('') + '</div><div class="row mt"><input class="inp" id="evNs" placeholder="Tambah langkah, tekan Enter"><button class="btn" data-sadd>+</button></div>' : '<p class="xs mut">Simpan target dulu, lalu buka lagi untuk menambah langkah.</p>') : '') +
      '<button class="btn p wide mt2" data-save>Simpan</button>' + (id ? '<button class="btn bad wide mt" data-del>Hapus</button>' : '');
  }, { onDraw: s => {
    const ns = $('#evNs'); if (ns) ns.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); s.querySelector('[data-sadd]').click(); } };
    s.onclick = async ev => {
      const q = x => ev.target.closest(x);
      if (q('[data-sadd]')) { keep(); const t = $('#evNs').value.trim(); if (!t) return; put('Steps', { id: uid(), targetId: e.id, title: t, done: false, ord: Date.now() }); Object.assign(e, recalcTarget(e.id) || {}); UI.sheetRender(); setTimeout(() => { const n = $('#evNs'); if (n) n.focus(); }, 30); return; }
      if (q('[data-sd]')) { keep(); const sid = q('[data-sd]').dataset.sd, st = get('Steps', sid); if (!st) return; const was = e.status; put('Steps', Object.assign({}, st, { done: !st.done })); Object.assign(e, recalcTarget(e.id) || {}); if (!st.done) Rewards.after('step', q('[data-sd]'), 0); if (was !== 'Done' && e.status === 'Done') targetDone(e); UI.sheetRender(); return; }
      if (q('[data-sx]')) { keep(); del('Steps', q('[data-sx]').dataset.sx); Object.assign(e, recalcTarget(e.id) || {}); UI.sheetRender(); return; }
      if (q('[data-save]')) {
        keep(); e.title = e.title.trim();
        if (!e.title) { UI.toast('Judul wajib diisi', 'err'); return; }
        if (!isT) { e.status = 'Done'; e.progress = 100; e.deadline = ''; }
        else if (e.status === 'Done') e.progress = 100;
        const was = e0 ? e0.status : '';
        put('Events', e); if (stepsOf(e.id).length) recalcTarget(e.id);
        UI.closeSheet();
        if (isT && e.status === 'Done' && was !== 'Done') targetDone(e); else { Rewards.after(isT ? 'target' : 'milestone', null, 0); UI.toast('✅ Tersimpan', 'ok'); }
        UI.render(); return;
      }
      if (q('[data-del]') && await UI.ask('Hapus "' + esc(e.title) + '"?', 'Event dan langkah-langkahnya akan dihapus.', 'Hapus', true)) { stepsOf(e.id).forEach(s2 => del('Steps', s2.id)); del('Events', e.id); UI.closeSheet(); Rewards.silent(); UI.render(); }
    };
  } });
}
function targetDone(e) { Rewards.after('targetDone', null, 0); Rewards.push({ big: { ic: '🏁', title: 'Target tercapai!', text: e.title + ' · +100 XP', color: '#34d399' } }); Rewards.next(); }

/* =========================== FOKUS (POMODORO) =========================== */
const Timer = {
  st() { try { return JSON.parse(lsGet('lta_timer', '') || 'null') || { phase: 'focus', dur: 25, running: false, endAt: 0, left: 25 * 60, label: '', habit: '' }; } catch (e) { return { phase: 'focus', dur: 25, running: false, endAt: 0, left: 1500, label: '', habit: '' }; } },
  save(s) { lsSet('lta_timer', JSON.stringify(s)); },
  left(s) { return s.running ? Math.max(0, Math.round((s.endAt - Date.now()) / 1000)) : s.left; },
  start() { const s = this.st(); s.running = true; s.endAt = Date.now() + this.left(s) * 1000; this.save(s); nativeCall('timerNotify', String(s.endAt), s.phase === 'focus' ? 'Sesi fokus selesai 🎯' : 'Istirahat selesai, lanjut fokus?'); },
  pause() { const s = this.st(); s.left = this.left(s); s.running = false; this.save(s); nativeCall('timerCancel'); },
  reset(min, phase) { const s = this.st(); s.running = false; s.phase = phase || s.phase; s.dur = min || s.dur; s.left = s.dur * 60; this.save(s); nativeCall('timerCancel'); },
  tick() {
    const s = this.st();
    if (!s.running || this.left(s) > 0) return false;
    s.running = false;
    if (s.phase === 'focus') {
      const td = today(), mins = s.dur;
      put('Focus', { id: uid(), date: td, start: nowHM(), minutes: mins, label: s.label || 'Fokus', habit: s.habit || '' });
      const h = habitDefs().find(x => x.id === s.habit);
      if (h) { if (h.type === 'count' && /menit/i.test(h.unit)) setHabitVal(h, td, habitVal(h, td) + mins); else if (h.type === 'check') setHabitVal(h, td, true); }
      s.phase = 'break'; s.dur = mins >= 45 ? 10 : 5; s.left = s.dur * 60; this.save(s);
      Rewards.after('focus', null, 0); FX.mid('focus'); UI.toast('🎯 ' + esc(pick(CHEERS.focus)) + ' (+' + mins + ' menit)', 'ok');
      App.notify('Sesi fokus selesai 🎯', mins + ' menit ' + (s.label ? '"' + s.label + '" ' : '') + 'tercatat. Waktunya istirahat.');
    } else {
      s.phase = 'focus'; s.dur = s.lastFocus || 25; s.left = s.dur * 60; this.save(s);
      UI.toast('☕ Istirahat selesai. Siap fokus lagi?'); App.notify('Istirahat selesai', 'Siap untuk sesi fokus berikutnya?');
    }
    return true;
  }
};
VIEWS.focus = function () {
  const s = Timer.st(), left = Timer.left(s), td = today(), tot = s.dur * 60, prog = 1 - left / tot;
  const R = 130, C = 2 * Math.PI * R;
  const sess = all('Focus').filter(f => f.date === td).sort((a, b) => String(b.start).localeCompare(String(a.start)));
  let wk = '', mx = 30; const ds = []; for (let i = 6; i >= 0; i--) { const d = addD(td, -i), m = focusMin(d); mx = Math.max(mx, m); ds.push([d, m]); }
  wk = ds.map(([d, m]) => '<div title="' + fmtD(d) + ': ' + m + ' menit"><em>' + (m || '') + '</em><i style="height:' + Math.max(3, m / mx * 100) + '%"></i><span>' + DNS[pd(d).getDay()] + '</span></div>').join('');
  const habits = habitDefs();
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Fokus</h1><div class="sub">Pomodoro: fokus penuh, lalu istirahat sebentar.</div></div></div>' +
    '<div class="g2"><div class="card" style="text-align:center">' +
    '<div class="seg" style="max-width:340px;margin:0 auto">' + [15, 25, 45, 60].map(m => '<button data-min="' + m + '" class="' + (s.phase === 'focus' && s.dur === m ? 'on' : '') + '">' + m + ' m</button>').join('') + '<button data-brk class="' + (s.phase === 'break' ? 'on' : '') + '">Rehat</button></div>' +
    '<div class="timer"><svg viewBox="0 0 300 300"><circle cx="150" cy="150" r="' + R + '" fill="none" stroke="var(--line)" stroke-width="14"/><circle id="tmRing" cx="150" cy="150" r="' + R + '" fill="none" stroke="' + (s.phase === 'focus' ? 'url(#tg)' : 'var(--ok)') + '" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - prog)) + '"/><defs><linearGradient id="tg"><stop offset="0" stop-color="#7c8cff"/><stop offset="1" stop-color="#b07cff"/></linearGradient></defs></svg>' +
    '<div class="in"><div class="tm" id="tmT">' + pad(Math.floor(left / 60)) + ':' + pad(left % 60) + '</div><div class="lb">' + (s.phase === 'focus' ? '🎯 Fokus' : '☕ Istirahat') + '</div></div></div>' +
    '<div class="row" style="justify-content:center">' + (s.running ? '<button class="btn p" data-pause style="min-width:140px">Jeda</button>' : '<button class="btn p" data-start style="min-width:140px">' + (left < tot ? 'Lanjutkan' : 'Mulai') + '</button>') + '<button class="btn" data-reset>Ulang</button></div>' +
    '<div class="fgrid mt2" style="text-align:left"><label class="f">Sedang mengerjakan<input class="inp" id="fcL" maxlength="40" value="' + esc(s.label) + '" placeholder="Contoh: Belajar bahasa Mandarin"></label>' +
    '<label class="f">Hubungkan ke habit (otomatis tercentang)<select class="inp" id="fcH"><option value="">— Tidak —</option>' + habits.map(h => '<option value="' + h.id + '"' + (s.habit === h.id ? ' selected' : '') + '>' + esc(h.ic + ' ' + h.name) + '</option>').join('') + '</select></label></div>' +
    '</div><div>' +
    '<div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="kpi"><b>' + fmtMin(focusMin(td)) + '</b><span>fokus hari ini</span></div><div class="kpi"><b>' + fmtMin(stats().focus) + '</b><span>total fokus</span></div></div>' +
    '<div class="card mt"><b>7 hari terakhir (menit)</b><div class="bars mt">' + wk + '</div></div>' +
    '<div class="card mt"><b>Sesi hari ini</b>' + (sess.length ? '<div class="list mt">' + sess.map(f => '<div class="li"><span class="ic">🎯</span><span class="sp"><b>' + esc(f.label || 'Fokus') + '</b><small>' + esc(f.start) + ' · ' + f.minutes + ' menit</small></span><button class="ib" data-fx="' + esc(f.id) + '" aria-label="Hapus">' + svg('trash', 16) + '</button></div>').join('') + '</div>' : '<p class="mut sm mt">Belum ada sesi. Mulai satu sesi 25 menit!</p>') + '</div></div></div>';
  const persist = () => { const st = Timer.st(); st.label = $('#fcL').value.trim(); st.habit = $('#fcH').value; Timer.save(st); };
  $('#fcL').onchange = persist; $('#fcH').onchange = persist;
  $('#view').onclick = async e => {
    const q = x => e.target.closest(x);
    if (q('[data-min]')) { const st = Timer.st(); st.lastFocus = +q('[data-min]').dataset.min; Timer.save(st); Timer.reset(st.lastFocus, 'focus'); UI.render(); }
    if (q('[data-brk]')) { Timer.reset(5, 'break'); UI.render(); }
    if (q('[data-start]')) { persist(); App.askNotify(); Timer.start(); UI.render(); }
    if (q('[data-pause]')) { Timer.pause(); UI.render(); }
    if (q('[data-reset]')) { Timer.reset(); UI.render(); }
    if (q('[data-fx]') && await UI.ask('Hapus sesi ini?', '', 'Hapus', true)) { del('Focus', q('[data-fx]').dataset.fx); Rewards.silent(); UI.render(); }
  };
};
function focusTick() {
  if (Timer.tick()) { if (UI.route === 'focus') UI.render(); return; }
  if (UI.route !== 'focus') return;
  const s = Timer.st(), left = Timer.left(s), el = $('#tmT'), ring = $('#tmRing');
  if (el) el.textContent = pad(Math.floor(left / 60)) + ':' + pad(left % 60);
  if (ring) { const C = 2 * Math.PI * 130; ring.setAttribute('stroke-dashoffset', C * (left / (s.dur * 60))); }
}

/* =========================== KESEHATAN =========================== */
let H_DATE = '';
VIEWS.health = function () {
  const td = today(); if (!H_DATE || H_DATE > td) H_DATE = td;
  const date = H_DATE, d = hDay(date), c = hCfg();
  const row = (k, ic, t, unit, step, target) => '<div class="ibrow"><span class="ic">' + ic + '</span><span class="tx"><b>' + t + '</b><small>' + (target ? 'Target ' + target + ' ' + unit : unit) + '</small></span><div class="stepper"><button data-hs="' + k + '" data-v="-' + step + '" aria-label="Kurangi">−</button><b>' + (num(d[k]) || 0) + '</b><button data-hs="' + k + '" data-v="' + step + '" aria-label="Tambah">+</button></div></div>';
  const chart = (k, title, unit, target, color) => {
    let mx = target || 1, o = ''; const vals = [];
    for (let i = 13; i >= 0; i--) { const x = addD(td, -i), v = num(hDay(x)[k]); vals.push([x, v]); mx = Math.max(mx, v); }
    o = vals.map(([x, v]) => '<div title="' + fmtD(x) + ': ' + v + ' ' + unit + '"><em>' + (v || '') + '</em><i style="height:' + Math.max(3, v / mx * 100) + '%;' + (target && v >= target ? '' : 'opacity:.55') + '"></i><span>' + pd(x).getDate() + '</span></div>').join('');
    return '<div class="card mt" style="--hc:' + color + '"><b>' + title + '</b><span class="xs mut"> · 14 hari</span><div class="bars mt" style="height:110px">' + o + '</div></div>';
  };
  const wts = all('Health').filter(r => num(r.data && r.data.weight) > 0).sort((a, b) => a.date.localeCompare(b.date));
  const wLast = wts.length ? num(wts[wts.length - 1].data.weight) : 0, wFirst = wts.length ? num(wts[0].data.weight) : 0;
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Kesehatan</h1><div class="sub">Tubuh yang sehat membantu ibadah dan kerja.</div></div></div>' +
    '<div class="card"><div class="dnav"><button class="ib" data-hd="-1" aria-label="Sebelumnya">' + svg('left') + '</button><div class="t"><b>' + (date === td ? 'Hari ini' : fmtDL(date)) + '</b></div><button class="ib" data-hd="1" ' + (date >= td ? 'disabled style="opacity:.3"' : '') + ' aria-label="Berikutnya">' + svg('right') + '</button></div></div>' +
    '<div class="g2 mt"><div><div class="card">' + row('water', '💧', 'Minum air', 'gelas', 1, c.water) + row('sleep', '😴', 'Tidur', 'jam', 0.5, c.sleep) + row('exercise', '🏃', 'Olahraga', 'menit', 5, c.exercise) +
    '<div class="ibrow"><span class="ic">⚖️</span><span class="tx"><b>Berat badan</b><small>kg (opsional)</small></span><input class="inp" id="hW" type="number" step="0.1" min="0" inputmode="decimal" style="max-width:110px" value="' + (num(d.weight) || '') + '" placeholder="kg"></div></div>' +
    (wts.length > 1 ? '<div class="card mt"><b>Berat badan</b><p class="mt">' + wLast + ' kg <span class="mut sm">(' + (wLast - wFirst >= 0 ? '+' : '') + (wLast - wFirst).toFixed(1) + ' kg sejak ' + fmtD(wts[0].date) + ')</span></p></div>' : '') +
    '<button class="btn wide mt" data-hcfg>Atur target kesehatan</button></div><div>' +
    chart('water', '💧 Minum air', 'gelas', c.water, '#22d3ee') + chart('sleep', '😴 Tidur', 'jam', c.sleep, '#7c8cff') + chart('exercise', '🏃 Olahraga', 'menit', c.exercise, '#fb923c') + '</div></div>';
  $('#hW').onchange = e => { setH(date, { weight: Math.round(num(e.target.value) * 10) / 10 }); Rewards.silent(); UI.toast('✅ Berat tersimpan', 'ok'); };
  $('#view').onclick = e => {
    const q = x => e.target.closest(x);
    if (q('[data-hd]') && !q('[data-hd]').disabled) { H_DATE = addD(date, num(q('[data-hd]').dataset.hd)); if (H_DATE > td) H_DATE = td; UI.render(); return; }
    if (q('[data-hs]')) {
      const b = q('[data-hs]'), k = b.dataset.hs, before = num(hDay(date)[k]), v = Math.max(0, Math.round((before + num(b.dataset.v)) * 10) / 10), tgt = hCfg()[k];
      setH(date, { [k]: v });
      if (before < tgt && v >= tgt) { Rewards.after('health', b, 10); UI.toast({ water: '💧 Target minum tercapai!', sleep: '😴 Tidur cukup, alhamdulillah', exercise: '🏃 Target olahraga tercapai!' }[k], 'ok'); } else Rewards.silent();
      UI.render(); return;
    }
    if (q('[data-hcfg]')) {
      const c2 = hCfg();
      UI.sheet('Target kesehatan', '<div class="fgrid"><label class="f">Minum air (gelas/hari)<input class="inp" id="hcW" type="number" min="1" value="' + c2.water + '"></label><label class="f">Tidur (jam/malam)<input class="inp" id="hcS" type="number" min="1" step="0.5" value="' + c2.sleep + '"></label><label class="f">Olahraga (menit/hari)<input class="inp" id="hcE" type="number" min="5" step="5" value="' + c2.exercise + '"></label></div><button class="btn p wide mt2" data-ok>Simpan</button>',
        { onDraw: s => { s.onclick = ev => { if (!ev.target.closest('[data-ok]')) return; setCfg('healthCfg', { water: Math.max(1, num($('#hcW').value) || 8), sleep: Math.max(1, num($('#hcS').value) || 7), exercise: Math.max(5, num($('#hcE').value) || 30) }); UI.closeSheet(); UI.render(); }; } });
    }
  };
};

/* =========================== REFLEKSI =========================== */
let RF_TAB = 'today';
const AREAS = [['Karier', '💼'], ['Keuangan', '💰'], ['Kesehatan', '💪'], ['Keluarga', '👨‍👩‍👧'], ['Pasangan', '❤️'], ['Ibadah', '🕌'], ['Belajar', '📚'], ['Sosial', '🤝']];
function radar(vals, prev) {
  const n = AREAS.length, c = 150, R = 105;
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * R * v / 10, c + Math.sin(a) * R * v / 10]; };
  let g = '';
  for (let l = 2; l <= 10; l += 2) g += '<polygon points="' + AREAS.map((_, i) => pt(i, l).join(',')).join(' ') + '" fill="none" stroke="var(--line)"/>';
  AREAS.forEach((a, i) => { const [x, y] = pt(i, 10), [lx, ly] = pt(i, 12.6); g += '<line x1="' + c + '" y1="' + c + '" x2="' + x + '" y2="' + y + '" stroke="var(--line)"/><text x="' + lx + '" y="' + (ly + 4) + '" text-anchor="middle" font-size="11" fill="var(--mut)">' + a[1] + ' ' + a[0] + '</text>'; });
  if (prev) g += '<polygon points="' + AREAS.map((a, i) => pt(i, num(prev[a[0]])).join(',')).join(' ') + '" fill="none" stroke="var(--mut)" stroke-dasharray="4 4"/>';
  g += '<polygon points="' + AREAS.map((a, i) => pt(i, num(vals[a[0]])).join(',')).join(' ') + '" fill="rgba(124,140,255,.3)" stroke="var(--acc)" stroke-width="2"/>';
  return '<svg viewBox="-20 0 340 300" role="img" aria-label="Diagram Life Wheel">' + g + '</svg>';
}
VIEWS.reflect = function () {
  const td = today();
  let body = '';
  if (RF_TAB === 'today') {
    const m = muhDay(td), sy = String(m.syukur || '').split('\n'); while (sy.length < 3) sy.push('');
    body = '<div class="g2"><div class="card"><b>🤲 Jurnal syukur</b><p class="xs mut">Tulis 3 hal yang kamu syukuri hari ini, sekecil apa pun.</p>' + [0, 1, 2].map(i => '<input class="inp mt" data-sy="' + i + '" maxlength="120" value="' + esc(sy[i]) + '" placeholder="' + (i + 1) + '. Alhamdulillah untuk…">').join('') + '</div>' +
      '<div class="card"><b>🌙 Muhasabah malam</b><div class="ibrow"><span class="ic">🤲</span><span class="tx"><b>Istighfar hari ini</b></span><button class="tog' + (m.istighfar ? ' on' : '') + '" data-ist role="switch" aria-checked="' + !!m.istighfar + '" aria-label="Istighfar"></button></div>' +
      '<label class="f mt">Amal baik hari ini<input class="inp" data-mk="amal" maxlength="200" value="' + esc(m.amal || '') + '"></label><label class="f mt">Niat untuk besok<input class="inp" data-mk="niat" maxlength="200" value="' + esc(m.niat || '') + '"></label>' +
      '<div class="f mt"><span>Nilai ibadah hari ini</span><div class="chips">' + [1, 2, 3, 4, 5].map(i => '<button class="chip' + (num(m.ibadah) === i ? ' on' : '') + '" data-ib="' + i + '">' + '★'.repeat(i) + '</button>').join('') + '</div></div></div></div>' +
      '<p class="xs mut mt">Tersimpan otomatis · tersambung dengan kartu Muhasabah di dashboard lama.</p>';
  } else if (RF_TAB === 'week') {
    const id = weekId(td), r = get('Reviews', id), d = (r && r.data) || {}, mon = mondayOf(td);
    let xp = 0, hd = 0, ht = 0, sh = 0, dia = 0, fm = 0;
    for (let i = 0; i < 7; i++) { const x = addD(mon, i); if (x > td) break; xp += dayXP(x).total; const s = dayHabitSummary(x); hd += s.done; ht += s.total; sh += sholatCount(x); if (get('Diary', x)) dia++; fm += focusMin(x); }
    body = '<div class="card"><b>Minggu ini (' + fmtD(mon) + ' – ' + fmtD(addD(mon, 6)) + ')</b><div class="kpis mt"><div class="kpi"><b>' + (ht ? Math.round(hd / ht * 100) : 0) + '%</b><span>habit selesai</span></div><div class="kpi"><b>' + sh + '/35</b><span>sholat wajib</span></div><div class="kpi"><b>' + dia + '</b><span>hari diary</span></div><div class="kpi"><b>' + fmtMin(fm) + '</b><span>fokus</span></div></div></div>' +
      '<div class="card mt fgrid"><label class="f">Apa yang berjalan baik minggu ini?<textarea class="inp" data-rw="good" style="min-height:80px">' + esc(d.good || '') + '</textarea></label><label class="f">Apa yang ingin diperbaiki?<textarea class="inp" data-rw="improve" style="min-height:80px">' + esc(d.improve || '') + '</textarea></label><label class="f">Fokus utama minggu depan<input class="inp" data-rw="focus" value="' + esc(d.focus || '') + '"></label>' +
      '<div class="f"><span>Nilai minggu ini</span><div class="chips">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => '<button class="chip' + (num(d.score) === i ? ' on' : '') + '" data-rs="' + i + '">' + i + '</button>').join('') + '</div></div>' +
      '<button class="btn p" data-rsave>' + (r ? 'Perbarui review' : 'Simpan review (+50 XP)') + '</button></div>' +
      (all('Reviews').filter(x => x.type === 'week' && x.id !== id).length ? '<div class="sec"><h2>Review sebelumnya</h2></div><div class="list">' + all('Reviews').filter(x => x.type === 'week' && x.id !== id).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8).map(x => '<div class="li"><span class="ic">🔍</span><span class="sp"><b>' + esc(x.id.replace('W', 'Minggu ').replace('-', ' ke-')) + ' · ' + num(x.data.score) + '/10</b><small>' + esc(x.data.focus || x.data.good || '') + '</small></span></div>').join('') + '</div>' : '');
  } else {
    const mo = td.slice(0, 7), r = get('Wheel', mo), v = Object.assign({}, (r && r.data) || {});
    const pm = (() => { const d = pd(td); d.setDate(1); d.setMonth(d.getMonth() - 1); return ymd(d).slice(0, 7); })(), pr = get('Wheel', pm);
    AREAS.forEach(a => { if (!v[a[0]]) v[a[0]] = 5; });
    const low = AREAS.slice().sort((a, b) => num(v[a[0]]) - num(v[b[0]]))[0];
    body = '<div class="card wheel"><div id="rdr">' + radar(v, pr && pr.data) + '</div><div><b>Life Wheel ' + MN[pd(td).getMonth()] + '</b><p class="xs mut">Nilai 1–10 tiap area hidup. Garis putus-putus = bulan lalu.</p>' + AREAS.map(a => '<div class="rng"><span>' + a[1] + ' ' + a[0] + '</span><input type="range" min="1" max="10" data-wh="' + a[0] + '" value="' + num(v[a[0]]) + '" aria-label="' + a[0] + '"><b id="wv-' + a[0] + '">' + num(v[a[0]]) + '</b></div>').join('') +
      '<div class="msg">Area paling perlu perhatian: <b>' + low[1] + ' ' + low[0] + '</b>. Coba buat 1 habit kecil untuk area ini.</div><button class="btn p mt" data-wsave>Simpan Life Wheel</button></div></div>';
  }
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Refleksi</h1><div class="sub">Berhenti sejenak, lihat ke dalam, lalu melangkah lebih baik.</div></div></div>' +
    '<div class="seg mb" style="max-width:460px"><button data-rt="today" class="' + (RF_TAB === 'today' ? 'on' : '') + '">Hari ini</button><button data-rt="week" class="' + (RF_TAB === 'week' ? 'on' : '') + '">Review mingguan</button><button data-rt="wheel" class="' + (RF_TAB === 'wheel' ? 'on' : '') + '">Life Wheel</button></div>' + body;
  const v = $('#view');
  const saveSyukur = debounce(() => { const was = muhDay(td).syukur; const lines = $$('[data-sy]').map(i => i.value.trim()); while (lines.length && !lines[lines.length - 1]) lines.pop(); setMuh(td, { syukur: lines.join('\n') }); if (!was && lines.length) Rewards.after('syukur', null, 0); else Rewards.silent(); }, 700);
  $$('[data-sy]').forEach(i => { i.oninput = saveSyukur; });
  $$('[data-mk]').forEach(i => { i.onchange = () => { setMuh(td, { [i.dataset.mk]: i.value.trim() }); Rewards.after('muh', null, 0); }; });
  $$('[data-wh]').forEach(i => { i.oninput = () => { $('#wv-' + i.dataset.wh).textContent = i.value; const vals = {}; $$('[data-wh]').forEach(x => { vals[x.dataset.wh] = +x.value; }); const pm2 = get('Wheel', (() => { const d = pd(td); d.setDate(1); d.setMonth(d.getMonth() - 1); return ymd(d).slice(0, 7); })()); $('#rdr').innerHTML = radar(vals, pm2 && pm2.data); }; });
  const rv = {};
  v.onclick = e => {
    const q = x => e.target.closest(x);
    if (q('[data-rt]')) { RF_TAB = q('[data-rt]').dataset.rt; UI.render(); return; }
    if (q('[data-ist]')) { setMuh(td, { istighfar: !muhDay(td).istighfar }); Rewards.after('muh', q('[data-ist]'), 0); UI.render(); return; }
    if (q('[data-ib]')) { const n = +q('[data-ib]').dataset.ib; setMuh(td, { ibadah: num(muhDay(td).ibadah) === n ? 0 : n }); Rewards.after('muh', null, 0); UI.render(); return; }
    if (q('[data-rs]')) { rv.score = +q('[data-rs]').dataset.rs; $$('[data-rs]').forEach(b => b.classList.toggle('on', +b.dataset.rs === rv.score)); return; }
    if (q('[data-rsave]')) {
      const id = weekId(td), old = (get('Reviews', id) || {}).data || {};
      const data = { good: $('[data-rw=good]').value.trim(), improve: $('[data-rw=improve]').value.trim(), focus: $('[data-rw=focus]').value.trim(), score: rv.score || num(old.score) };
      if (!data.good && !data.improve && !data.focus && !data.score) { UI.toast('Isi minimal satu jawaban', 'err'); return; }
      const isNew = !get('Reviews', id);
      put('Reviews', { id, type: 'week', data });
      if (isNew) { Rewards.after('review', null, 0); FX.mid('review'); UI.toast('🔍 Review minggu ini tersimpan · +50 XP', 'ok'); } else { Rewards.silent(); UI.toast('✅ Review diperbarui', 'ok'); }
      UI.render(); return;
    }
    if (q('[data-wsave]')) { const vals = {}; $$('[data-wh]').forEach(x => { vals[x.dataset.wh] = +x.value; }); put('Wheel', { month: td.slice(0, 7), data: vals, note: '' }); Rewards.silent(); UI.toast('✅ Life Wheel disimpan', 'ok'); }
  };
};

/* =========================== PENCAPAIAN =========================== */
VIEWS.awards = function () {
  const s = stats(), L = s.lvl, bs = badgeState(), on = bs.filter(b => b.on).length, xd = dayXP(today()), ch = weekChallenge();
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Pencapaian</h1><div class="sub">Setiap kebaikan kecil dihitung.</div></div></div>' +
    '<section class="hero"><div class="hero-top"><div class="boot-logo" style="width:70px;height:70px;font-size:32px;border-radius:22px">' + L.L + '</div><div class="lvl"><div class="t">Level ' + L.L + ' · ' + L.title + '</div><div class="n">' + fmtNum(s.xp) + ' XP</div><div class="bar"><i style="width:' + (L.cur / L.need * 100) + '%"></i></div><div class="x">' + fmtNum(L.need - L.cur) + ' XP lagi ke level ' + (L.L + 1) + ' (' + (LEVEL_TITLES.find(t => t[0] > L.L) || ['', 'puncak'])[1] + ' di level ' + ((LEVEL_TITLES.find(t => t[0] > L.L) || [L.L])[0]) + ')</div></div></div>' +
    '<div class="stats3"><div><b>🔥 ' + s.streak + '</b><span>streak</span></div><div><b>🏆 ' + s.best + '</b><span>streak terbaik</span></div><div><b>⭐ ' + s.perfect + '</b><span>hari sempurna</span></div></div></section>' +
    '<div class="card mt"><div class="chal"><span class="ic">' + ch.c.ic + '</span><div class="sp"><div class="xs mut">TANTANGAN MINGGU INI · +100 XP</div><b>' + esc(ch.c.t) + '</b><div class="bar ' + (ch.done ? 'ok' : '') + ' mt"><i style="width:' + Math.min(100, ch.v / ch.c.goal * 100) + '%"></i></div></div></div><p class="xs mut mt">Tantangan berganti setiap Senin. Sudah selesai ' + s.chal + ' tantangan.</p></div>' +
    '<div class="sec"><h2>Lencana</h2><span class="mut sm">' + on + '/' + bs.length + '</span></div><div class="badges">' + bs.map(b => '<div class="bdg' + (b.on ? ' on' : '') + '" title="' + esc(b.desc) + '"><span class="ic">' + b.ic + '</span><b>' + esc(b.name) + '</b><small>' + esc(b.desc) + '</small>' + (b.on ? '<small style="color:var(--gold)">✓ Didapat</small>' : '<div class="bar"><i style="width:' + Math.min(100, b.v / b.goal * 100) + '%"></i></div><small>' + fmtNum(Math.min(b.v, b.goal)) + '/' + fmtNum(b.goal) + '</small>') + '</div>').join('') + '</div>' +
    '<div class="sec"><h2>XP hari ini: +' + xd.total + '</h2></div><div class="card"><div class="chips">' + (Object.keys(xd.p).map(k => '<span class="pill">' + k + ' +' + xd.p[k] + '</span>').join('') || '<span class="mut sm">Belum ada. Centang habit atau sholat untuk mulai!</span>') + '</div>' +
    '<details class="mt"><summary class="b">Cara mendapat XP</summary><ul class="sm mut"><li>Habit selesai +10, semua habit hari itu +30</li><li>Sholat wajib +10 (berjamaah +5), lengkap 5 waktu +25</li><li>Sunnah +5, tilawah +2/halaman (maks 40), dzikir pagi/petang +10</li><li>Puasa +30, sedekah +15</li><li>Diary +10 (≥20 kata +20), muhasabah +15, 3 syukur +10</li><li>Fokus +15 per 25 menit, target sehat +10 masing-masing</li><li>Review mingguan +50, tantangan mingguan +100, target tercapai +100, milestone +30, ringkasan tahun +20</li></ul></details></div>';
};

/* =========================== LAPORAN MINGGUAN =========================== */
let RP_OFF = 0;
function weekData(mon) {
  const td = today(); let xp = 0, hd = 0, ht = 0, sh = 0, sh5 = 0, dia = 0, fm = 0, til = 0, days = 0;
  for (let i = 0; i < 7; i++) { const x = addD(mon, i); if (x > td) break; days++; xp += dayXP(x).total; const s = dayHabitSummary(x); hd += s.done; ht += s.total; const c = sholatCount(x); sh += c; if (c === 5) sh5++; const r = get('Diary', x); if (r && (r.text || r.mood)) dia++; fm += focusMin(x); til += num(ibDay(x).tilawah); }
  return { mon, xp, hp: ht ? Math.round(hd / ht * 100) : 0, sh, sh5, dia, fm, til, days };
}
VIEWS.report = function () {
  const mon = addD(mondayOf(today()), -7 * RP_OFF), w = weekData(mon), p = weekData(addD(mon, -7));
  const diff = (a, b, u) => { const d = a - b; return d === 0 ? '<span class="mut">sama</span>' : '<span style="color:' + (d > 0 ? 'var(--ok)' : 'var(--bad)') + '">' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + (u || '') + '</span>'; };
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Laporan mingguan</h1><div class="sub">' + fmtD(mon) + ' – ' + fmtD(addD(mon, 6)) + '</div></div><button class="ib" data-w="1" aria-label="Minggu sebelumnya">' + svg('left') + '</button><button class="ib" data-w="-1" ' + (RP_OFF ? '' : 'disabled style="opacity:.3"') + ' aria-label="Minggu berikutnya">' + svg('right') + '</button></div>' +
    '<div class="g2"><div class="card"><canvas id="rpC" width="1080" height="1350" style="width:100%;height:auto;border-radius:16px"></canvas><div class="row mt"><button class="btn p wide" data-share>' + svg('share', 18) + 'Bagikan kartu</button></div></div>' +
    '<div><div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="kpi"><b>' + w.hp + '%</b><span>habit · ' + diff(w.hp, p.hp, '%') + '</span></div><div class="kpi"><b>' + w.sh + '/' + (w.days * 5) + '</b><span>sholat · ' + diff(w.sh, p.sh) + '</span></div><div class="kpi"><b>' + w.dia + '</b><span>hari diary · ' + diff(w.dia, p.dia) + '</span></div><div class="kpi"><b>' + fmtMin(w.fm) + '</b><span>fokus · ' + diff(Math.round(w.fm / 60), Math.round(p.fm / 60), ' j') + '</span></div><div class="kpi"><b>' + w.til + '</b><span>hlm tilawah · ' + diff(w.til, p.til) + '</span></div><div class="kpi"><b>+' + fmtNum(w.xp) + '</b><span>XP · ' + diff(w.xp, p.xp) + '</span></div></div>' +
    '<div class="quote mt"><p>' + (w.xp >= p.xp ? 'Minggu ini lebih baik dari minggu lalu. Pertahankan!' : 'Minggu ini sedikit turun. Tidak apa-apa, minggu depan kesempatan baru.') + '</p></div></div></div>';
  drawReport($('#rpC'), w, p);
  $('#view').onclick = async e => {
    const b = e.target.closest('[data-w]'); if (b && !b.disabled) { RP_OFF = Math.max(0, RP_OFF + num(b.dataset.w)); UI.render(); return; }
    if (e.target.closest('[data-share]')) shareCanvas($('#rpC'), 'laporan-minggu-' + mon + '.png');
  };
};
function drawReport(c, w, p) {
  const x = c.getContext('2d'), W = 1080, H = 1350, s = stats();
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#141a3d'); g.addColorStop(1, '#2a1b4d'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rg = x.createRadialGradient(W, 0, 0, W, 0, 700); rg.addColorStop(0, 'rgba(176,124,255,.45)'); rg.addColorStop(1, 'rgba(176,124,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
  const F = (sz, wt) => wt + ' ' + sz + 'px PJS, system-ui, sans-serif';
  x.fillStyle = '#9aa1c7'; x.font = F(34, 600); x.fillText('LAPORAN MINGGUAN · LIFE TIMELINE', 80, 120);
  x.fillStyle = '#fff'; x.font = F(72, 800); x.fillText(cfg('name', 'Saya'), 80, 210);
  x.fillStyle = '#c9cdf0'; x.font = F(38, 400); x.fillText(fmtD(w.mon) + ' – ' + fmtD(addD(w.mon, 6)), 80, 270);
  const box = (bx, by, val, lab, col) => { x.fillStyle = 'rgba(255,255,255,.07)'; rr(x, bx, by, 440, 190, 34); x.fill(); x.fillStyle = col; x.font = F(76, 800); x.fillText(val, bx + 36, by + 100); x.fillStyle = '#c9cdf0'; x.font = F(32, 600); x.fillText(lab, bx + 36, by + 150); };
  box(80, 340, w.hp + '%', 'habit tercapai', '#a5b4fc'); box(560, 340, w.sh + '/' + w.days * 5, 'sholat wajib', '#6ee7b7');
  box(80, 560, String(w.dia), 'hari menulis diary', '#f9a8d4'); box(560, 560, fmtMin(w.fm), 'waktu fokus', '#fcd34d');
  box(80, 780, String(w.til), 'halaman tilawah', '#67e8f9'); box(560, 780, '+' + fmtNum(w.xp), 'XP minggu ini', '#ffd166');
  x.fillStyle = '#fff'; x.font = F(44, 800); x.fillText('Level ' + s.lvl.L + ' · ' + s.lvl.title + '   🔥 ' + s.streak + ' hari', 80, 1060);
  const d = w.xp - p.xp; x.fillStyle = d >= 0 ? '#6ee7b7' : '#fca5a5'; x.font = F(36, 600); x.fillText((d >= 0 ? '▲ Naik ' : '▼ Turun ') + fmtNum(Math.abs(d)) + ' XP dari minggu lalu', 80, 1120);
  const q = quote('success', isoWeek(w.mon).w); x.fillStyle = '#e9ecff'; x.font = F(32, 600);
  wrapText(x, '“' + q.t + '”', 80, 1190, 920, 42); x.fillStyle = '#9aa1c7'; x.font = F(26, 400); x.fillText(q.s, 80, 1310);
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function wrapText(x, t, a, b, mw, lh) { const ws = t.split(' '); let line = '', y = b, n = 0; ws.forEach(w => { const test = line + w + ' '; if (x.measureText(test).width > mw && line) { if (n < 2) x.fillText(line, a, y); line = w + ' '; y += lh; n++; } else line = test; }); if (n < 3) x.fillText(line.length > 80 ? line.slice(0, 80) + '…' : line, a, y); }
async function shareCanvas(c, name) {
  const du = c.toDataURL('image/png');
  if (NA && typeof NA.shareImage === 'function') { nativeCall('shareImage', du.split(',')[1], name); return; }
  try {
    const blob = await (await fetch(du)).blob(), file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Laporan mingguan' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = du; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  UI.toast('Gambar diunduh');
}

/* =========================== PENGATURAN =========================== */
VIEWS.settings = function () {
  const conn = DB.meta.conn, theme = lsGet('lta_theme', 'auto');
  const rem = App.remCfg();
  const notifState = NA ? 'app' : (window.Notification ? Notification.permission : 'none');
  $('#view').innerHTML = '<div class="ph">' + back() + '<div class="sp"><h1>Pengaturan</h1></div></div><div class="g2">' +
    '<div class="card"><b>☁️ Sinkronisasi Google Sheet</b>' +
    (conn ? '<p class="sm mt">Status: <b>' + ({ idle: '✅ Tersinkron', busy: '⏳ Menyinkron…', err: '⚠ Gagal', offline: '📴 Offline', off: '—' }[Sync.state] || Sync.state) + '</b>' + (Sync.lastOk ? ' · terakhir ' + new Date(Sync.lastOk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '') + (Sync.pending() ? ' · ' + Sync.pending() + ' perubahan menunggu' : '') + '</p>' + (Sync.err ? '<div class="banner mt">' + esc(Sync.err) + '</div>' : '') +
      '<div class="row wrap mt"><button class="btn p" data-s="now">' + svg('sync', 18) + 'Sinkron sekarang</button><button class="btn" data-s="full">Sinkron penuh</button></div>' +
      '<div class="row wrap mt"><button class="btn" data-s="qr">📱 Sambungkan perangkat lain</button><button class="btn bad" data-s="off">Putuskan</button></div>'
      : '<p class="sm mut mt">Belum tersambung. Data hanya tersimpan di perangkat ini. Sambungkan supaya data sama di HP, web, dan Windows, sekaligus tercadang di Google Sheet.</p>' +
      '<div class="fgrid mt"><label class="f">URL Web App (berakhiran /exec)<input class="inp" id="cU" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></label><label class="f">Token<input class="inp" id="cT" type="password" autocomplete="off" placeholder="Token dari Log setupApi"></label><button class="btn p" data-s="conn">Sambungkan</button>' +
      '<details><summary class="sm b">Punya kode/link sambung dari perangkat lain?</summary><div class="row mt"><input class="inp" id="cC" placeholder="Tempel kode atau link"><button class="btn" data-s="code">Pakai</button></div></details>' +
      '<details><summary class="sm b">Cara mendapatkan URL & token</summary><ol class="sm mut"><li>Buka Google Sheet Life Timeline → Extensions → Apps Script.</li><li>Tambah file <b>Api</b> (isi dari paket), Simpan.</li><li>Jalankan fungsi <b>setupApi</b> → salin TOKEN dari Log.</li><li>Deploy → New deployment → Web app → Execute as: Me, Who has access: <b>Anyone</b> → salin URL.</li></ol></details></div>') +
    '</div>' +
    '<div class="card"><b>👤 Profil</b><p class="sm mut mt">' + esc(cfg('name', '—')) + ' · lahir ' + esc(cfg('birthDate', '—')) + '</p><button class="btn mt" data-s="prof">Ubah profil</button></div>' +
    '<div class="card"><b>🔔 Pengingat</b>' +
    (notifState === 'denied' ? '<div class="banner mt">Notifikasi diblokir browser. Izinkan dari pengaturan situs.</div>' : notifState === 'default' ? '<button class="btn mt" data-s="perm">Izinkan notifikasi</button>' : '') +
    '<div class="ibrow"><span class="tx"><b>Pengingat habit</b><small>Sesuai jam di tiap habit</small></span><button class="tog' + (rem.habit ? ' on' : '') + '" data-r="habit" role="switch" aria-checked="' + rem.habit + '" aria-label="Pengingat habit"></button></div>' +
    '<div class="ibrow"><span class="tx"><b>Motivasi pagi</b><small>Kata semangat + rencana hari ini</small></span><input class="inp" type="time" data-rt="morning" value="' + esc(rem.morning) + '" style="max-width:120px"></div>' +
    '<div class="ibrow"><span class="tx"><b>Cek malam</b><small>Ingatkan habit yang belum, diary & syukur</small></span><input class="inp" type="time" data-rt="evening" value="' + esc(rem.evening) + '" style="max-width:120px"></div>' +
    '<p class="xs mut">' + (NA ? 'Aplikasi Android mengirim pengingat walau aplikasi ditutup.' : 'Di browser, pengingat muncul selama aplikasi terbuka atau berjalan di latar. Untuk pengingat penuh, pakai aplikasi Android.') + ' Kosongkan jam untuk mematikan.</p></div>' +
    '<div class="card"><b>🎨 Tampilan & perayaan</b><div class="seg mt">' + [['auto', 'Otomatis'], ['dark', 'Gelap'], ['light', 'Terang']].map(t => '<button data-th="' + t[0] + '" class="' + (theme === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>' +
    [['lta_fx', 'Animasi perayaan'], ['lta_sound', 'Suara'], ['lta_vib', 'Getar']].map(t => '<div class="ibrow"><span class="tx"><b>' + t[1] + '</b></span><button class="tog' + (lsGet(t[0], '1') === '1' ? ' on' : '') + '" data-pf="' + t[0] + '" role="switch" aria-checked="' + (lsGet(t[0], '1') === '1') + '" aria-label="' + t[1] + '"></button></div>').join('') +
    '<button class="btn sm mt" data-s="test">Coba perayaan 🎉</button></div>' +
    lockCardHTML() +
    '<div class="card"><b>🔐 PIN catatan pribadi</b><p class="sm mut mt">' + (cfg('pinHash', '') ? (SESSION_PIN ? '🔓 Terbuka untuk sesi ini.' : 'PIN aktif. Masukkan untuk membuka catatan 🔒.') : 'Belum ada PIN. Buat dari dashboard lama (Settings → PIN).') + '</p>' + (cfg('pinHash', '') ? (SESSION_PIN ? '<button class="btn mt" data-s="lock">Kunci lagi</button>' : '<div class="row mt"><input class="inp" id="sPin" type="password" inputmode="numeric" placeholder="PIN"><button class="btn" data-s="pin">Buka</button></div>') : '') + '</div>' +
    '<div class="card"><b>💾 Data</b><p class="sm mut mt">Penyimpanan: ' + ({ idb: 'IndexedDB', ls: 'localStorage', mem: 'sementara (tidak tersimpan!)' }[KV.mode()]) + ' · ' + Object.keys(DB.t).reduce((a, t) => a + Object.keys(DB.t[t]).length, 0) + ' baris</p><div class="row wrap mt">' + (NA ? '' : '<button class="btn" data-s="exp">Ekspor cadangan</button>') + '<label class="btn">Impor cadangan<input type="file" accept=".json,application/json" id="sImp" hidden></label></div></div>' +
    '<div class="card"><b>ℹ️ Tentang</b><p class="sm mut mt">Life Timeline ' + APP_VERSION + '. Semua fitur gratis, tanpa iklan. Data milikmu: tersimpan di perangkat dan Google Sheet-mu sendiri.</p>' + (NA ? '' : '<p class="sm mut mt"><b>Pasang sebagai aplikasi:</b> di Chrome/Edge (Windows/Android) buka menu → “Install app” / “Tambahkan ke layar utama”. Di iPhone: Bagikan → Tambahkan ke Layar Utama.</p>' + (/github\.io$/.test(location.hostname) ? '<a class="btn mt" href="LifeTimeline.apk" download>📱 Unduh aplikasi Android (APK)</a>' : '')) + '</div></div>';
  const v = $('#view');
  $$('[data-rt]').forEach(i => { i.onchange = () => { const r = App.remCfg(); r[i.dataset.rt] = i.value; App.setRem(r); UI.toast('✅ Pengingat disimpan', 'ok'); }; });
  const imp = $('#sImp'); if (imp) imp.onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const n = await App.importJSON(await f.text()); UI.toast('✅ ' + n + ' baris diimpor', 'ok'); UI.render(); } catch (er) { UI.toast('⚠ ' + esc(er.message), 'err'); } };
  v.onclick = async e => {
    const q = x => e.target.closest(x), s = q('[data-s]');
    if (q('[data-th]')) { const t = q('[data-th]').dataset.th; lsSet('lta_theme', t); if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; App.themeColor(); UI.render(); return; }
    if (q('[data-pf]')) { const k = q('[data-pf]').dataset.pf; lsSet(k, lsGet(k, '1') === '1' ? '0' : '1'); UI.render(); return; }
    if (q('[data-r]')) { const r = App.remCfg(); r.habit = !r.habit; App.setRem(r); UI.render(); return; }
    if (q('[data-lock]')) { lockAction(q('[data-lock]').dataset.lock, q('[data-lock]')); return; }
    if (q('[data-lto]')) { const t = +q('[data-lto]').dataset.lto; if (Lock.native()) { const n = Lock.nativeCfg(); nativeCall('setLock', JSON.stringify({ on: n.on, timeout: t, flagSecure: n.flagSecure })); } else { const c = Lock.cfg(); c.timeout = t; Lock.save(c); } UI.render(); return; }
    if (!s) return;
    const a = s.dataset.s;
    if (a === 'conn') {
      const u = $('#cU').value, tk = $('#cT').value;
      s.disabled = true; s.textContent = 'Menghubungkan…';
      let fail = null;
      try { await Sync.connect(u, tk); Rewards.silent(); UI.toast('✅ Tersambung & tersinkron', 'ok'); } catch (er) { fail = er; UI.toast('⚠ ' + esc(er.message), 'err'); }
      UI.render();
      if (fail && $('#cU')) {
        $('#cU').value = u; $('#cT').value = tk; // jangan hapus ketikan
        const box = document.createElement('div'); box.className = 'banner mt'; box.id = 'connHelp';
        let link = ''; try { link = normUrl(u); } catch (e) {}
        box.innerHTML = '<div style="display:block;line-height:1.55"><b>Cara cek:</b> buka link /exec di browser mode Incognito.<br>• Muncul <b>"Life Timeline API aktif"</b> → server benar, cek token.<br>• Muncul <b>halaman login Google</b> → Deploy → Manage deployments → ✏️ → Who has access: <b>Anyone</b>.<br>• Muncul <b>dashboard lama / error</b> → ✏️ Edit → Version: <b>New version</b> → Deploy (dan pastikan file Api sudah ada).' +
          (link ? '<br><a class="btn sm mt" href="' + esc(link) + '" target="_blank" rel="noopener" style="display:inline-flex">🔗 Tes link di browser</a>' : '') + '</div>';
        $('#cU').closest('.fgrid').appendChild(box);
      }
    }
    if (a === 'code') { const c = parseConnCode($('#cC').value); if (!c) { UI.toast('Kode tidak valid', 'err'); return; } s.disabled = true; try { await Sync.connect(c.url, c.token); Rewards.silent(); UI.toast('✅ Tersambung', 'ok'); } catch (er) { UI.toast('⚠ ' + esc(er.message), 'err'); } UI.render(); }
    if (a === 'now') { await Sync.run(); Rewards.silent(); UI.toast(Sync.state === 'idle' ? '✅ Tersinkron' : '⚠ ' + esc(Sync.err), Sync.state === 'idle' ? 'ok' : 'err'); UI.render(); }
    if (a === 'full') { await Sync.run({ full: true }); Rewards.silent(); UI.toast(Sync.state === 'idle' ? '✅ Sinkron penuh selesai' : '⚠ ' + esc(Sync.err)); UI.render(); }
    if (a === 'off' && await UI.ask('Putuskan sinkronisasi?', 'Data tetap ada di perangkat ini dan di Google Sheet. Kamu bisa menyambung lagi kapan saja.', 'Putuskan', true)) { Sync.disconnect(); UI.render(); }
    if (a === 'qr') App.showConnect();
    if (a === 'prof') profileSheet();
    if (a === 'perm') { await App.askNotify(true); UI.render(); }
    if (a === 'test') { const k = pick(['fireworks', 'cannons', 'stars', 'balloons', 'streamers', 'hearts', 'crescent', 'emoji']); FX.size(); if (k === 'emoji') FX.E.emoji(); else FX.E[k](innerWidth / 2, innerHeight / 2); FX.start(); FX.sound('big'); }
    if (a === 'pin') { const p = $('#sPin').value; if (p && (await Crypt.pinHash(p)) === cfg('pinHash', '')) { SESSION_PIN = p; ED = null; UI.toast('🔓 Terbuka', 'ok'); UI.render(); } else UI.toast('⚠ PIN salah', 'err'); }
    if (a === 'lock') { SESSION_PIN = ''; ED = null; UI.toast('🔒 Terkunci'); UI.render(); }
    if (a === 'exp') App.exportJSON();
  };
};
