/* LIFE TIMELINE V4.0 — data.js : logika habit, ibadah, kesehatan, XP, level, lencana, kutipan */
'use strict';

/* =========================== HABIT =========================== */
const HABIT_COLORS = ['#7c8cff', '#b07cff', '#f472b6', '#34d399', '#fbbf24', '#22d3ee', '#fb923c', '#f87171'];
const HABIT_ICONS = ['✅', '🕌', '📖', '🏃', '😴', '💧', '📚', '🧘', '🥗', '💪', '✍️', '🎯', '🚭', '📵', '💰', '🧹', '🙏', '🌅', '🚶', '🎨', '🎸', '🧠', '❤️', '🤲'];
const HABIT_TEMPLATES = [
  { name: 'Sholat 5 waktu', ic: '🕌', cat: 'Ibadah', color: '#22d3ee' },
  { name: 'Baca Al-Qur\'an', ic: '📖', cat: 'Ibadah', color: '#34d399' },
  { name: 'Olahraga', ic: '🏃', type: 'count', target: 30, unit: 'menit', cat: 'Kesehatan', color: '#fb923c' },
  { name: 'Minum air', ic: '💧', type: 'count', target: 8, unit: 'gelas', cat: 'Kesehatan', color: '#22d3ee' },
  { name: 'Tidur sebelum 23.00', ic: '😴', cat: 'Kesehatan', color: '#7c8cff' },
  { name: 'Belajar', ic: '📚', type: 'count', target: 30, unit: 'menit', cat: 'Belajar', color: '#b07cff' },
  { name: 'Jalan kaki', ic: '🚶', type: 'count', target: 6000, unit: 'langkah', cat: 'Kesehatan', color: '#34d399' },
  { name: 'Tanpa HP 1 jam sebelum tidur', ic: '📵', cat: 'Diri', color: '#f472b6' },
  { name: 'Menabung', ic: '💰', cat: 'Keuangan', color: '#fbbf24' },
  { name: 'Baca buku', ic: '📚', type: 'count', target: 10, unit: 'halaman', cat: 'Belajar', color: '#fb923c' },
  { name: 'Meditasi / tafakur', ic: '🧘', type: 'count', target: 10, unit: 'menit', cat: 'Diri', color: '#7c8cff' },
  { name: 'Makan sehat', ic: '🥗', cat: 'Kesehatan', color: '#34d399' }
];
let _hd = { ver: -1, raw: null, list: [] };
function habitDefs(includeArchived) {
  const raw = DB.cfg.habitList;
  if (_hd.raw !== raw || _hd.ver === -1) { _hd = { ver: 1, raw, list: parseHabitDefs() }; }
  return includeArchived ? _hd.list.slice() : _hd.list.filter(h => !h.archived);
}
function parseHabitDefs() {
  const l = cfgJ('habitList', null);
  const arr = Array.isArray(l) ? l : [];
  return arr.map((h, i) => ({
    id: String(h.id || 'h' + i), name: String(h.name || 'Habit'), ic: h.ic || '✅',
    type: h.type === 'count' ? 'count' : 'check', target: Math.max(1, num(h.target) || 1), unit: h.unit || '',
    days: Array.isArray(h.days) ? h.days.map(Number) : [], time: h.time || '', color: h.color || HABIT_COLORS[i % HABIT_COLORS.length],
    cat: h.cat || '', archived: !!h.archived, created: h.created || ''
  }));
}
function saveHabitDefs(list) {
  setCfg('habitList', list.map(h => ({ id: h.id, name: h.name, ic: h.ic, type: h.type, target: h.target, unit: h.unit, days: h.days, time: h.time, color: h.color, cat: h.cat, archived: h.archived, created: h.created })));
}
function habitDay(date) { const r = get('Habits', date); return (r && r.data && typeof r.data === 'object') ? r.data : {}; }
function habitVal(h, date) { const v = habitDay(date)[h.id]; if (v === true) return h.type === 'count' ? h.target : 1; return num(v); }
function habitDone(h, date) { const v = habitDay(date)[h.id]; if (v === true) return true; return h.type === 'count' ? num(v) >= h.target : num(v) > 0; }
function habitScheduled(h, date) { if (h.created && date < h.created) return false; return !h.days.length || h.days.includes(pd(date).getDay()); }
function setHabitVal(h, date, v) {
  const d = Object.assign({}, habitDay(date));
  if (h.type === 'check') { if (v) d[h.id] = true; else delete d[h.id]; }
  else { v = Math.max(0, Math.round(num(v))); if (v > 0) d[h.id] = v; else delete d[h.id]; }
  if (Object.keys(d).length) put('Habits', { date, data: d }); else if (get('Habits', date)) del('Habits', date);
}
function habitStreak(h, from) {
  let d = from || today(), n = 0, guard = 0;
  if (habitScheduled(h, d) && !habitDone(h, d)) d = addD(d, -1);
  while (guard++ < 3700) {
    if (habitScheduled(h, d)) { if (habitDone(h, d)) n++; else break; }
    d = addD(d, -1);
    if (h.created && d < h.created) break;
  }
  return n;
}
function habitBest(h) {
  const dates = Object.keys(DB.t.Habits).filter(k => habitDay(k)[h.id] != null).sort();
  if (!dates.length) return 0;
  let best = 0, run = 0, d = dates[0];
  const end = today();
  let guard = 0;
  while (d <= end && guard++ < 4000) {
    if (habitScheduled(h, d)) { if (habitDone(h, d)) { run++; best = Math.max(best, run); } else if (d !== end) run = 0; }
    d = addD(d, 1);
  }
  return best;
}
function habitRate(h, days) {
  let sch = 0, done = 0, d = today();
  for (let i = 0; i < days; i++) { if (habitScheduled(h, d)) { sch++; if (habitDone(h, d)) done++; } d = addD(d, -1); }
  return sch ? done / sch : 0;
}
function dayHabitSummary(date) {
  const hs = habitDefs().filter(h => habitScheduled(h, date));
  const done = hs.filter(h => habitDone(h, date)).length;
  return { total: hs.length, done, all: hs.length > 0 && done === hs.length };
}

/* =========================== IBADAH =========================== */
const SHOLAT = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];
const SUNNAH = [['dhuha', 'Dhuha', '☀️'], ['tahajud', 'Tahajud', '🌌'], ['witir', 'Witir', '🌙'], ['rawatib', 'Rawatib', '🕌']];
const PUASA = [['', 'Tidak'], ['senin-kamis', 'Senin/Kamis'], ['ayyamul-bidh', 'Ayyamul Bidh'], ['ramadhan', 'Ramadhan'], ['lainnya', 'Lainnya']];
function ibCfg() { return Object.assign({ tilawahTarget: 4, khatamStart: '', istighfarTarget: 100, sholawatTarget: 100 }, cfgJ('ibadahCfg', {})); }
function ibDay(date) { const r = get('Ibadah', date); return (r && r.data && typeof r.data === 'object') ? r.data : {}; }
function setIb(date, patch) {
  const d = Object.assign({}, ibDay(date), patch);
  Object.keys(d).forEach(k => { if (d[k] === '' || d[k] === 0 || d[k] === false || d[k] == null) delete d[k]; });
  if (Object.keys(d).length) put('Ibadah', { date, data: d }); else if (get('Ibadah', date)) del('Ibadah', date);
}
function sholatCount(date) { const d = ibDay(date); return SHOLAT.filter(s => num(d[s[0]]) > 0).length; }
function tilawahTotal(since) { return Object.keys(DB.t.Ibadah).filter(k => !since || k >= since).reduce((s, k) => s + num(ibDay(k).tilawah), 0); }

/* =========================== KESEHATAN =========================== */
function hCfg() { return Object.assign({ water: 8, sleep: 7, exercise: 30 }, cfgJ('healthCfg', {})); }
function hDay(date) { const r = get('Health', date); return (r && r.data && typeof r.data === 'object') ? r.data : {}; }
function setH(date, patch) {
  const d = Object.assign({}, hDay(date), patch);
  Object.keys(d).forEach(k => { if (d[k] === '' || d[k] == null || (typeof d[k] === 'number' && !(d[k] > 0))) delete d[k]; });
  if (Object.keys(d).length) put('Health', { date, data: d }); else if (get('Health', date)) del('Health', date);
}
function muhDay(date) { const r = get('Muhasabah', date); return (r && r.data && typeof r.data === 'object') ? r.data : {}; }
function setMuh(date, patch) {
  const d = Object.assign({}, muhDay(date), patch);
  Object.keys(d).forEach(k => { if (d[k] === '' || d[k] === false || d[k] == null || d[k] === 0) delete d[k]; });
  if (Object.keys(d).length) put('Muhasabah', { date, data: d }); else if (get('Muhasabah', date)) del('Muhasabah', date);
}
function focusMin(date) { return all('Focus').filter(f => f.date === date).reduce((s, f) => s + num(f.minutes), 0); }

/* =========================== XP & LEVEL =========================== */
function dayXP(date) {
  const p = {};
  const add = (k, v) => { if (v > 0) p[k] = (p[k] || 0) + v; };
  const hs = dayHabitSummary(date);
  habitDefs().forEach(h => { if (habitScheduled(h, date) && habitDone(h, date)) add('Habit', 10); });
  if (hs.all && hs.total >= 2) add('Habit', 30);
  const ib = ibDay(date);
  let sc = 0;
  SHOLAT.forEach(s => { const v = num(ib[s[0]]); if (v > 0) { sc++; add('Ibadah', 10 + (v >= 2 ? 5 : 0)); } });
  if (sc === 5) add('Ibadah', 25);
  SUNNAH.forEach(s => { if (num(ib[s[0]]) > 0) add('Ibadah', 5); });
  add('Ibadah', Math.min(40, num(ib.tilawah) * 2));
  if (ib.dzikirPagi) add('Ibadah', 10);
  if (ib.dzikirPetang) add('Ibadah', 10);
  if (num(ib.istighfar) >= 100) add('Ibadah', 5);
  if (num(ib.sholawat) >= 100) add('Ibadah', 5);
  if (ib.puasa) add('Ibadah', 30);
  if (ib.sedekah) add('Ibadah', 15);
  const dr = get('Diary', date);
  if (dr && (dr.text || dr.mood)) add('Diary', (dr.locked || words(dr.text) >= 20) ? 20 : 10);
  const mu = muhDay(date);
  if (Object.keys(mu).length) add('Refleksi', 15);
  if (String(mu.syukur || '').split('\n').filter(s => s.trim()).length >= 3) add('Refleksi', 10);
  add('Fokus', Math.min(120, Math.floor(focusMin(date) / 25) * 15));
  const he = hDay(date), hc = hCfg();
  if (num(he.water) >= hc.water) add('Sehat', 10);
  if (num(he.sleep) >= hc.sleep && num(he.sleep) <= 10) add('Sehat', 10);
  if (num(he.exercise) >= hc.exercise) add('Sehat', 10);
  const total = Object.values(p).reduce((a, b) => a + b, 0);
  return { total, p };
}
function activeDates() {
  const s = new Set();
  ['Habits', 'Ibadah', 'Diary', 'Muhasabah', 'Health'].forEach(t => Object.keys(DB.t[t]).forEach(k => s.add(k)));
  all('Focus').forEach(f => s.add(f.date));
  return Array.from(s).filter(Boolean).sort();
}
const LEVEL_TITLES = [[1, 'Pemula'], [5, 'Penjelajah'], [10, 'Pejuang'], [15, 'Istiqomah'], [20, 'Tangguh'], [25, 'Teladan'], [30, 'Inspirator'], [40, 'Legenda']];
const xpFor = L => 50 * L * (L - 1);
function levelOf(xp) {
  let L = 1; while (xpFor(L + 1) <= xp && L < 200) L++;
  const title = LEVEL_TITLES.filter(t => L >= t[0]).pop()[1];
  return { L, title, cur: xp - xpFor(L), need: xpFor(L + 1) - xpFor(L), xp };
}

/* =========================== TANTANGAN MINGGUAN =========================== */
const CHALLENGES = [
  { id: 'jamaah', ic: '🤝', t: 'Sholat berjamaah 15 kali', goal: 15, f: d => SHOLAT.filter(s => num(ibDay(d)[s[0]]) >= 2).length },
  { id: 'diary5', ic: '✍️', t: 'Tulis diary 5 hari', goal: 5, f: d => { const r = get('Diary', d); return r && (r.text || r.mood) ? 1 : 0; } },
  { id: 'focus5', ic: '🎯', t: 'Fokus total 5 jam', goal: 300, f: d => focusMin(d), fmt: v => fmtMin(v) },
  { id: 'water', ic: '💧', t: 'Capai target minum 5 hari', goal: 5, f: d => num(hDay(d).water) >= hCfg().water ? 1 : 0 },
  { id: 'tilawah', ic: '📖', t: 'Tilawah 30 halaman', goal: 30, f: d => num(ibDay(d).tilawah) },
  { id: 'perfect', ic: '⭐', t: '3 hari habit sempurna', goal: 3, f: d => dayHabitSummary(d).all ? 1 : 0 },
  { id: 'syukur', ic: '🤲', t: 'Tulis syukur 5 hari', goal: 5, f: d => muhDay(d).syukur ? 1 : 0 },
  { id: 'subuh', ic: '🌅', t: 'Subuh tepat waktu 5 hari', goal: 5, f: d => num(ibDay(d).subuh) > 0 ? 1 : 0 },
  { id: 'move', ic: '🏃', t: 'Olahraga 4 hari', goal: 4, f: d => num(hDay(d).exercise) >= hCfg().exercise ? 1 : 0 }
];
function weekChallenge(dateInWeek) {
  const mon = mondayOf(dateInWeek || today());
  const w = isoWeek(mon);
  const c = CHALLENGES[(w.y * 53 + w.w) % CHALLENGES.length];
  let v = 0;
  for (let i = 0; i < 7; i++) { const d = addD(mon, i); if (d > today()) break; v += c.f(d); }
  return { c, v, done: v >= c.goal, mon };
}

/* =========================== STATISTIK & LENCANA =========================== */
let _statsCache = { ver: -1, s: null };
function stats() {
  if (_statsCache.ver === DB.ver && _statsCache.s) return _statsCache.s;
  const dates = activeDates(), td = today();
  let xp = 0, perfect = 0, jamaah = 0, subuhJ = 0, sholatFullDays = 0, puasa = 0, sedekah = 0, water = 0, sleep = 0, move = 0, syukur = 0, muh = 0;
  const xpByDay = {};
  dates.forEach(d => {
    if (d > td) return;
    const x = dayXP(d).total; xpByDay[d] = x; xp += x;
    if (dayHabitSummary(d).all) perfect++;
    const ib = ibDay(d);
    SHOLAT.forEach(s => { if (num(ib[s[0]]) >= 2) jamaah++; });
    if (num(ib.subuh) >= 2) subuhJ++;
    if (sholatCount(d) === 5) sholatFullDays++;
    if (ib.puasa) puasa++;
    if (ib.sedekah) sedekah++;
    const h = hDay(d), hc = hCfg();
    if (num(h.water) >= hc.water) water++;
    if (num(h.sleep) >= hc.sleep) sleep++;
    if (num(h.exercise) >= hc.exercise) move++;
    const m = muhDay(d); if (m.syukur) syukur++; if (Object.keys(m).length) muh++;
  });
  // streak aktif (ada XP)
  let streak = 0, d = xpByDay[td] ? td : addD(td, -1), g = 0;
  while (xpByDay[d] && g++ < 4000) { streak++; d = addD(d, -1); }
  let best = 0, run = 0, prev = null;
  Object.keys(xpByDay).filter(k => xpByDay[k] > 0).sort().forEach(k => { run = prev && addD(prev, 1) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; });
  let sholatStreakBest = 0, ss = 0, pv = null;
  dates.filter(k => k <= td && sholatCount(k) === 5).forEach(k => { ss = pv && addD(pv, 1) === k ? ss + 1 : 1; sholatStreakBest = Math.max(sholatStreakBest, ss); pv = k; });
  // review & event
  const reviews = all('Reviews').filter(r => r.type === 'week').length;
  xp += reviews * 50;
  const ev = all('Events');
  const targetsDone = ev.filter(e => e.type === 'target' && e.status === 'Done').length;
  const milestones = ev.filter(e => e.type !== 'target').length;
  xp += targetsDone * 100 + milestones * 30 + all('Years').length * 20;
  // tantangan mingguan selesai
  let chal = 0;
  if (dates.length) { let m = mondayOf(dates[0]); const end = mondayOf(td); let gg = 0; while (m <= end && gg++ < 600) { if (weekChallenge(m).done) chal++; m = addD(m, 7); } }
  xp += chal * 100;
  const diaryDays = all('Diary').filter(r => r.text || r.mood).length;
  const focus = all('Focus').reduce((s, f) => s + num(f.minutes), 0);
  const tilawah = tilawahTotal();
  let habitBestAll = 0; habitDefs().forEach(h => { habitBestAll = Math.max(habitBestAll, habitBest(h)); });
  const s = { xp, lvl: levelOf(xp), streak, best, perfect, jamaah, subuhJ, sholatFullDays, sholatStreakBest, puasa, sedekah, water, sleep, move, syukur, muh, reviews, targetsDone, milestones, chal, diaryDays, focus, tilawah, habitBestAll, activeDays: Object.keys(xpByDay).filter(k => xpByDay[k] > 0).length, xpByDay };
  _statsCache = { ver: DB.ver, s };
  return s;
}
const BADGES = [
  ['first', '🌱', 'Langkah pertama', 'Aktif 1 hari', s => s.activeDays, 1],
  ['streak7', '🔥', 'Seminggu konsisten', 'Aktif 7 hari berturut-turut', s => s.best, 7],
  ['streak30', '⚡', '30 hari istiqomah', 'Aktif 30 hari berturut-turut', s => s.best, 30],
  ['streak100', '💎', 'Seratus hari', 'Aktif 100 hari berturut-turut', s => s.best, 100],
  ['habit21', '🧱', 'Kebiasaan terbentuk', 'Satu habit 21 hari berturut-turut', s => s.habitBestAll, 21],
  ['perfect1', '⭐', 'Hari sempurna', 'Semua habit selesai dalam sehari', s => s.perfect, 1],
  ['perfect10', '🌟', '10 hari sempurna', 'Semua habit selesai, 10 hari', s => s.perfect, 10],
  ['sholat7', '🕌', 'Sholat lengkap 7 hari', '5 waktu, 7 hari berturut-turut', s => s.sholatStreakBest, 7],
  ['sholat40', '🕋', '40 hari terjaga', '5 waktu, 40 hari berturut-turut', s => s.sholatStreakBest, 40],
  ['jamaah50', '🤝', 'Rajin berjamaah', '50 kali sholat berjamaah', s => s.jamaah, 50],
  ['subuh20', '🌅', 'Pejuang Subuh', '20 kali Subuh berjamaah', s => s.subuhJ, 20],
  ['tilawah100', '📖', '100 halaman', 'Tilawah total 100 halaman', s => s.tilawah, 100],
  ['khatam', '🏆', 'Khatam Al-Qur\'an', 'Tilawah total 604 halaman', s => s.tilawah, 604],
  ['puasa10', '🌙', 'Ahli puasa', '10 hari puasa', s => s.puasa, 10],
  ['sedekah30', '💝', 'Dermawan', 'Sedekah 30 hari', s => s.sedekah, 30],
  ['diary7', '✍️', 'Mulai menulis', '7 hari menulis diary', s => s.diaryDays, 7],
  ['diary100', '📚', 'Penulis kisah', '100 catatan diary', s => s.diaryDays, 100],
  ['syukur30', '🤲', 'Hati bersyukur', 'Menulis syukur 30 hari', s => s.syukur, 30],
  ['focus10', '🎯', '10 jam fokus', 'Total fokus 10 jam', s => s.focus, 600],
  ['focus100', '🧠', '100 jam fokus', 'Total fokus 100 jam', s => s.focus, 6000],
  ['water7', '💧', 'Terhidrasi', 'Target minum tercapai 7 hari', s => s.water, 7],
  ['sleep7', '😴', 'Tidur berkualitas', 'Tidur cukup 7 hari', s => s.sleep, 7],
  ['move20', '🏃', 'Aktif bergerak', 'Olahraga 20 hari', s => s.move, 20],
  ['review4', '🔍', 'Rajin evaluasi', '4 review mingguan', s => s.reviews, 4],
  ['chal4', '🏅', 'Penakluk tantangan', '4 tantangan mingguan selesai', s => s.chal, 4],
  ['target1', '🏁', 'Target tercapai', 'Menyelesaikan 1 target hidup', s => s.targetsDone, 1],
  ['lvl5', '🥉', 'Level 5', 'Mencapai level 5', s => s.lvl.L, 5],
  ['lvl10', '🥈', 'Level 10', 'Mencapai level 10', s => s.lvl.L, 10],
  ['lvl20', '🥇', 'Level 20', 'Mencapai level 20', s => s.lvl.L, 20],
  ['lvl30', '👑', 'Level 30', 'Mencapai level 30', s => s.lvl.L, 30]
].map(b => ({ id: b[0], ic: b[1], name: b[2], desc: b[3], f: b[4], goal: b[5] }));
function badgeState() { const s = stats(); return BADGES.map(b => { const v = b.f(s); return Object.assign({}, b, { v, on: v >= b.goal }); }); }

/* =========================== KUTIPAN & PESAN =========================== */
const Q = {
  success: [
    ['Amalan yang paling dicintai Allah adalah yang terus-menerus walaupun sedikit.', 'HR. Bukhari & Muslim'],
    ['Dan bahwa manusia hanya memperoleh apa yang telah diusahakannya.', 'QS An-Najm: 39'],
    ['Maka apabila engkau telah selesai (dari suatu urusan), tetaplah bekerja keras (untuk urusan yang lain).', 'QS Al-Insyirah: 7'],
    ['Mukmin yang kuat lebih baik dan lebih dicintai Allah daripada mukmin yang lemah.', 'HR. Muslim'],
    ['Dan sungguh, Allah bersama orang-orang yang berbuat baik.', 'QS Al-\'Ankabut: 69']
  ],
  comeback: [
    ['Maka sesungguhnya bersama kesulitan ada kemudahan.', 'QS Al-Insyirah: 5'],
    ['Janganlah kamu berputus asa dari rahmat Allah.', 'QS Az-Zumar: 53'],
    ['Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.', 'QS Al-Baqarah: 286'],
    ['Dan janganlah kamu (merasa) lemah, dan jangan (pula) bersedih hati, sebab kamu paling tinggi (derajatnya), jika kamu orang beriman.', 'QS Ali \'Imran: 139'],
    ['Dan sungguh, yang kemudian itu lebih baik bagimu daripada yang permulaan.', 'QS Ad-Duha: 4']
  ],
  morning: [
    ['Sesungguhnya Allah tidak mengubah keadaan suatu kaum sebelum mereka mengubah keadaan diri mereka sendiri.', 'QS Ar-Ra\'d: 11'],
    ['Mohonlah pertolongan (kepada Allah) dengan sabar dan salat. Sungguh, Allah beserta orang-orang yang sabar.', 'QS Al-Baqarah: 153'],
    ['Manfaatkan lima perkara sebelum lima perkara: masa mudamu sebelum tua, sehatmu sebelum sakit, kayamu sebelum miskin, luangmu sebelum sibuk, dan hidupmu sebelum mati.', 'HR. Al-Hakim'],
    ['Ya Tuhanku, tambahkanlah ilmu kepadaku.', 'QS Taha: 114']
  ],
  night: [
    ['Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.', 'QS Ar-Ra\'d: 28'],
    ['Sesungguhnya jika kamu bersyukur, niscaya Aku akan menambah (nikmat) kepadamu.', 'QS Ibrahim: 7'],
    ['Maka ingatlah kepada-Ku, Aku pun akan ingat kepadamu. Bersyukurlah kepada-Ku, dan janganlah kamu ingkar kepada-Ku.', 'QS Al-Baqarah: 152']
  ],
  general: [
    ['Barangsiapa bertawakal kepada Allah, niscaya Allah akan mencukupkan (keperluan)nya.', 'QS At-Talaq: 3'],
    ['Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia.', 'HR. Ahmad & Ath-Thabrani'],
    ['Sesungguhnya Allah tidak melihat rupa dan harta kalian, tetapi Dia melihat hati dan amal kalian.', 'HR. Muslim'],
    ['Barangsiapa menempuh jalan untuk mencari ilmu, Allah akan memudahkan baginya jalan menuju surga.', 'HR. Muslim'],
    ['Dan hanya kepada Tuhanmulah engkau berharap.', 'QS Al-Insyirah: 8']
  ]
};
function quote(kind, seed) {
  const l = Q[kind] || Q.general;
  const i = seed == null ? Math.floor(Math.random() * l.length) : Math.abs(seed) % l.length;
  return { t: l[i][0], s: l[i][1] };
}
const CHEERS = {
  habit: ['Mantap!', 'Satu langkah lagi ✓', 'Konsisten itu keren', 'Terus begitu!', 'Bagus sekali', 'Hebat, lanjutkan!', 'Kamu bisa!', 'Selesai ✓'],
  allHabits: ['Hari sempurna! Semua habit selesai', 'Luar biasa! Semua target hari ini tercapai', 'MasyaAllah, semua habit beres hari ini', 'Hari ini kamu menang 🏆'],
  sholat5: ['Alhamdulillah, 5 waktu lengkap hari ini', 'MasyaAllah, sholat hari ini lengkap', 'Sholat terjaga, hati tenang'],
  diary: ['Cerita hari ini tersimpan', 'Hari ini sudah tercatat dalam kisah hidupmu', 'Terima kasih sudah menulis hari ini'],
  focus: ['Sesi fokus selesai, waktunya rehat', 'Fokus tuntas! Otakmu makin kuat', 'Satu sesi produktif selesai'],
  ibadah: ['Semoga berkah', 'Alhamdulillah', 'Barakallahu fiik', 'Semoga istiqomah']
};
const pick = a => a[Math.floor(Math.random() * a.length)];

function personalMessage() {
  const name = cfg('name', 'Kamu'), td = today(), h = new Date().getHours();
  const s = stats(), hs = dayHabitSummary(td), sc = sholatCount(td);
  const left = hs.total - hs.done;
  const lastActive = Object.keys(s.xpByDay).filter(k => s.xpByDay[k] > 0 && k < td).sort().pop();
  const gap = lastActive ? daysBetween(lastActive, td) : 0;
  if (lastActive && gap >= 3 && !s.xpByDay[td]) return { m: 'Selamat datang kembali, ' + name + '! Tidak apa-apa sempat berhenti ' + gap + ' hari. Mulai lagi dari satu habit kecil hari ini.', q: quote('comeback') };
  if (hs.all) return { m: 'Semua habit hari ini selesai. ' + (s.streak > 1 ? 'Streak ' + s.streak + ' hari terus menyala 🔥' : 'Pertahankan besok!'), q: quote('success') };
  if (s.streak >= 2 && !s.xpByDay[td]) return { m: 'Streak ' + s.streak + ' hari menunggumu. Centang satu kegiatan hari ini supaya tidak putus 🔥', q: quote('success') };
  if (left > 0 && left <= 2 && hs.done > 0) return { m: 'Tinggal ' + left + ' habit lagi untuk hari sempurna, ' + name + '!', q: quote('success') };
  if ([7, 30, 100].includes(s.streak + 1) && !s.xpByDay[td]) return { m: 'Besok streak-mu ' + (s.streak + 1) + ' hari kalau hari ini aktif. Ayo!', q: quote('success') };
  if (h < 11) return { m: 'Selamat pagi, ' + name + '. ' + (hs.total ? hs.total + ' habit menunggu hari ini.' : 'Tambahkan habit pertamamu untuk mulai.'), q: quote('morning') };
  if (h >= 20) return { m: sc < 5 ? 'Sudah ' + sc + '/5 sholat tercatat hari ini. Jangan lupa catat sebelum tidur.' : 'Waktunya muhasabah: apa 3 hal yang kamu syukuri hari ini?', q: quote('night') };
  return { m: hs.total ? hs.done + ' dari ' + hs.total + ' habit selesai. Terus melangkah, ' + name + '!' : 'Tambahkan habit untuk mulai mengumpulkan XP.', q: quote('general') };
}
