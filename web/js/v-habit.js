/* LIFE TIMELINE V4.0 — v-habit.js : daftar habit, detail + statistik, editor */
'use strict';
function heatHTML(h, weeks) {
  weeks = weeks || 26;
  const end = today(), start = addD(mondayOf(end), -7 * (weeks - 1));
  let out = '', d = start;
  while (d <= addD(mondayOf(end), 6)) {
    if (d > end) out += '<s></s>';
    else if (!habitScheduled(h, d)) out += '<i title="' + fmtD(d) + ' (libur)" style="opacity:.35"></i>';
    else {
      const v = h.type === 'count' ? habitVal(h, d) / h.target : (habitDone(h, d) ? 1 : 0);
      const l = v >= 1 ? 3 : v >= .5 ? 2 : v > 0 ? 1 : 0;
      out += '<i class="' + (l ? 'l' + l : '') + (d === end ? ' t' : '') + '" title="' + fmtD(d) + (h.type === 'count' ? ': ' + habitVal(h, d) + ' ' + h.unit : (l ? ' ✓' : '')) + '"></i>';
    }
    d = addD(d, 1);
  }
  return '<div class="heat" style="--hc:' + esc(h.color) + '">' + out + '</div>';
}
function dots7(h) {
  let o = ''; for (let i = 6; i >= 0; i--) { const d = addD(today(), -i); o += '<i class="' + (!habitScheduled(h, d) ? 'na' : habitDone(h, d) ? 'on' : '') + '"></i>'; }
  return '<div class="dots7">' + o + '</div>';
}

VIEWS.habit = function (arg) {
  if (arg) return habitDetail(arg);
  const hs = habitDefs(), td = today(), arch = habitDefs(true).filter(h => h.archived);
  const sum = dayHabitSummary(td);
  const rate30 = hs.length ? Math.round(hs.reduce((a, h) => a + habitRate(h, 30), 0) / hs.length * 100) : 0;
  const bestNow = hs.reduce((m, h) => Math.max(m, habitStreak(h)), 0);
  $('#view').innerHTML =
    '<div class="ph"><div class="sp"><h1>Habit</h1><div class="sub">Bangun kebiasaan baik, satu hari dalam satu waktu.</div></div><button class="btn p" data-act="new">' + svg('plus', 18) + 'Habit baru</button></div>' +
    '<div class="kpis"><div class="kpi"><b>' + sum.done + '/' + sum.total + '</b><span>selesai hari ini</span></div><div class="kpi"><b>' + rate30 + '%</b><span>konsistensi 30 hari</span></div><div class="kpi"><b>🔥 ' + bestNow + '</b><span>streak habit terbaik</span></div><div class="kpi"><b>' + stats().perfect + '</b><span>hari sempurna</span></div></div>' +
    (hs.length ? '<div class="sec"><h2>Hari ini</h2></div><div class="list" id="hToday">' + hs.filter(h => habitScheduled(h, td)).map(h => habitRow(h, td)).join('') + '</div>' : '') +
    '<div class="sec"><h2>Semua habit</h2><span class="sp"></span>' + (hs.length ? '<button class="btn sm ghost" data-act="tpl">+ Dari template</button>' : '') + '</div>' +
    (hs.length ? '<div class="list">' + hs.map(h => '<button class="li" data-open="' + h.id + '" style="--hc:' + esc(h.color) + '"><span class="ic">' + esc(h.ic) + '</span><span class="sp"><b>' + esc(h.name) + '</b><small>' + (h.type === 'count' ? h.target + ' ' + esc(h.unit) + '/hari' : 'Cek harian') + (h.days.length ? ' · ' + h.days.map(x => DNS[x]).join(', ') : '') + (h.time ? ' · ⏰ ' + h.time : '') + ' · 🔥 ' + habitStreak(h) + ' · ' + Math.round(habitRate(h, 30) * 100) + '%</small>' + dots7(h) + '</span>' + svg('right', 18) + '</button>').join('') + '</div>'
      : '<div class="card empty"><div class="big">🌱</div><h3>Belum ada habit</h3><p>Mulai dari template atau buat sendiri.</p><div class="row mt" style="justify-content:center"><button class="btn p" data-act="tpl">Pilih template</button><button class="btn" data-act="new">Buat sendiri</button></div></div>') +
    (arch.length ? '<div class="sec"><h2 class="mut">Diarsipkan</h2></div><div class="list">' + arch.map(h => '<button class="li" data-open="' + h.id + '" style="opacity:.6"><span class="ic">' + esc(h.ic) + '</span><span class="sp"><b>' + esc(h.name) + '</b><small>Diarsipkan</small></span></button>').join('') + '</div>' : '');
  if ($('#hToday')) bindHabits($('#hToday'), td, () => UI.render());
  $('#view').onclick = e => {
    const a = e.target.closest('[data-act]'), o = e.target.closest('[data-open]');
    if (a && a.dataset.act === 'new') habitEditor();
    if (a && a.dataset.act === 'tpl') templatePicker();
    if (o) UI.go('habit', o.dataset.open);
  };
};

function habitDetail(id) {
  const h = habitDefs(true).find(x => x.id === id);
  if (!h) { UI.go('habit'); return; }
  const td = today(), st = habitStreak(h), best = habitBest(h);
  let bars = '', mx = 1; const wk = [];
  for (let i = 11; i >= 0; i--) { const mon = addD(mondayOf(td), -7 * i); let sch = 0, dn = 0; for (let j = 0; j < 7; j++) { const d = addD(mon, j); if (d > td) break; if (habitScheduled(h, d)) { sch++; if (habitDone(h, d)) dn++; } } wk.push([mon, sch ? dn / sch : 0]); }
  bars = wk.map(([m, r]) => '<div title="Minggu ' + fmtD(m) + ': ' + Math.round(r * 100) + '%"><em>' + Math.round(r * 100) + '</em><i style="height:' + Math.max(3, r * 100) + '%"></i><span>' + pd(m).getDate() + '/' + (pd(m).getMonth() + 1) + '</span></div>').join('');
  const total = Object.keys(DB.t.Habits).filter(k => habitDone(h, k)).length;
  const sumv = h.type === 'count' ? Object.keys(DB.t.Habits).reduce((s, k) => s + habitVal(h, k), 0) : 0;
  $('#view').innerHTML =
    '<div class="ph"><button class="ib" data-go="habit" aria-label="Kembali">' + svg('left') + '</button><div class="sp row"><span class="li" style="padding:0;border:0;background:none;width:auto;--hc:' + esc(h.color) + '"><span class="ic">' + esc(h.ic) + '</span></span><div><h1>' + esc(h.name) + '</h1><div class="sub">' + (h.type === 'count' ? 'Target ' + h.target + ' ' + esc(h.unit) + '/hari' : 'Cek harian') + (h.cat ? ' · ' + esc(h.cat) : '') + '</div></div></div><button class="btn" data-act="edit">' + svg('edit', 18) + 'Ubah</button></div>' +
    (habitScheduled(h, td) ? '<div class="list mb" id="hdRow">' + habitRow(h, td) + '</div>' : '<div class="card mb mut sm">Hari ini bukan jadwal habit ini.</div>') +
    '<div class="kpis"><div class="kpi"><b>🔥 ' + st + '</b><span>streak sekarang</span></div><div class="kpi"><b>🏆 ' + best + '</b><span>streak terbaik</span></div><div class="kpi"><b>' + Math.round(habitRate(h, 30) * 100) + '%</b><span>30 hari terakhir</span></div><div class="kpi"><b>' + (h.type === 'count' ? fmtNum(sumv) : total) + '</b><span>' + (h.type === 'count' ? 'total ' + esc(h.unit) : 'hari selesai') + '</span></div></div>' +
    '<div class="card mt"><b>26 minggu terakhir</b><div class="mt">' + heatHTML(h, 26) + '</div></div>' +
    '<div class="card mt" style="--hc:' + esc(h.color) + '"><b>Persentase per minggu</b><div class="bars mt">' + bars + '</div></div>' +
    '<div class="card mt"><b>Isi hari lain</b><p class="mut sm">Lupa mencentang? Pilih tanggal untuk mengisi.</p><div class="row mt"><input type="date" class="inp" id="hdDate" max="' + td + '" value="' + addD(td, -1) + '" style="max-width:220px"><button class="btn" data-act="fill">Buka</button></div><div id="hdFill" class="list mt"></div></div>';
  if ($('#hdRow')) bindHabits($('#hdRow'), td, () => UI.render());
  const fillBox = $('#hdFill');
  const showFill = d => { fillBox.innerHTML = habitScheduled(h, d) ? habitRow(h, d) : '<p class="mut sm">Bukan jadwal habit ini.</p>'; fillBox.dataset.d = d; };
  $('#view').onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'edit') habitEditor(h);
    if (a.dataset.act === 'fill') { const d = $('#hdDate').value; if (d && d <= td) showFill(d); }
  };
  fillBox.addEventListener('click', e => {
    const d = fillBox.dataset.d; if (!d) return;
    const p = e.target.closest('[data-hp]'), m = e.target.closest('[data-hm]'), t = e.target.closest('[data-ht]');
    if (!(p || m || t)) return;
    e.stopPropagation();
    if (p || m) setHabitVal(h, d, habitVal(h, d) + (p ? habitStep(h) : -habitStep(h)));
    else if (h.type === 'check') setHabitVal(h, d, !habitDone(h, d));
    Rewards.silent(); showFill(d);
  });
}

function habitEditor(h0) {
  const isNew = !h0;
  const h = Object.assign({ id: uid().slice(-8), name: '', ic: '✅', type: 'check', target: 1, unit: '', days: [], time: '', color: HABIT_COLORS[habitDefs(true).length % HABIT_COLORS.length], cat: '', archived: false, created: today() }, h0 || {});
  h.days = h.days.slice();
  UI.sheet(isNew ? 'Habit baru' : 'Ubah habit', () =>
    '<div class="fgrid">' +
    '<label class="f">Nama habit<input class="inp" id="heName" maxlength="40" value="' + esc(h.name) + '" placeholder="Contoh: Baca buku"></label>' +
    '<div class="f"><span>Ikon</span><div class="picker">' + HABIT_ICONS.map(ic => '<button data-ic="' + ic + '" class="' + (h.ic === ic ? 'on' : '') + '">' + ic + '</button>').join('') + '</div></div>' +
    '<div class="f"><span>Warna</span><div class="colors">' + HABIT_COLORS.map(c => '<button data-col="' + c + '" class="' + (h.color === c ? 'on' : '') + '" style="--c:' + c + '" aria-label="Warna ' + c + '"></button>').join('') + '</div></div>' +
    '<div class="f"><span>Jenis</span><div class="seg"><button data-ty="check" class="' + (h.type === 'check' ? 'on' : '') + '">Cek (ya/tidak)</button><button data-ty="count" class="' + (h.type === 'count' ? 'on' : '') + '">Jumlah (target)</button></div></div>' +
    (h.type === 'count' ? '<div class="fgrid two"><label class="f">Target per hari<input class="inp" id="heTarget" type="number" min="1" inputmode="numeric" value="' + h.target + '"></label><label class="f">Satuan<input class="inp" id="heUnit" maxlength="12" value="' + esc(h.unit) + '" placeholder="gelas, menit, halaman"></label></div>' : '') +
    '<div class="f"><span>Jadwal <small class="mut">(kosong = setiap hari)</small></span><div class="days">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<button data-dy="' + d + '" class="' + (h.days.includes(d) ? 'on' : '') + '">' + DNS[d] + '</button>').join('') + '</div></div>' +
    '<div class="fgrid two"><label class="f">Pengingat (opsional)<input class="inp" id="heTime" type="time" value="' + esc(h.time) + '"></label><label class="f">Kategori<input class="inp" id="heCat" maxlength="20" value="' + esc(h.cat) + '" placeholder="Ibadah, Kesehatan…" list="heCats"></label></div>' +
    '<datalist id="heCats"><option>Ibadah</option><option>Kesehatan</option><option>Belajar</option><option>Keuangan</option><option>Keluarga</option><option>Diri</option><option>Kerja</option></datalist>' +
    '</div><button class="btn p wide mt2" data-save>' + (isNew ? 'Tambah habit' : 'Simpan') + '</button>' +
    (isNew ? '' : '<div class="row mt"><button class="btn wide" data-arch>' + (h.archived ? 'Aktifkan lagi' : 'Arsipkan') + '</button><button class="btn bad wide" data-del>' + svg('trash', 18) + 'Hapus</button></div>'),
  { onDraw: s => {
    const keep = () => { h.name = $('#heName').value; if ($('#heTarget')) h.target = Math.max(1, num($('#heTarget').value)); if ($('#heUnit')) h.unit = $('#heUnit').value.trim(); h.time = $('#heTime').value; h.cat = $('#heCat').value.trim(); };
    s.onclick = async e => {
      const ic = e.target.closest('[data-ic]'), col = e.target.closest('[data-col]'), ty = e.target.closest('[data-ty]'), dy = e.target.closest('[data-dy]');
      if (ic) { keep(); h.ic = ic.dataset.ic; UI.sheetRender(); return; }
      if (col) { keep(); h.color = col.dataset.col; UI.sheetRender(); return; }
      if (ty) { keep(); h.type = ty.dataset.ty; if (h.type === 'count' && h.target < 2) { h.target = 8; h.unit = h.unit || 'kali'; } UI.sheetRender(); return; }
      if (dy) { keep(); const d = +dy.dataset.dy; h.days = h.days.includes(d) ? h.days.filter(x => x !== d) : h.days.concat(d); UI.sheetRender(); return; }
      if (e.target.closest('[data-save]')) {
        keep(); h.name = h.name.trim();
        if (!h.name) { UI.toast('Nama habit wajib diisi', 'err'); $('#heName').focus(); return; }
        if (h.type === 'check') { h.target = 1; h.unit = ''; }
        const list = habitDefs(true), i = list.findIndex(x => x.id === h.id);
        if (i >= 0) list[i] = h; else list.push(h);
        saveHabitDefs(list); UI.closeSheet(); Rewards.silent(); UI.toast(isNew ? '✅ Habit ditambahkan' : '✅ Tersimpan', 'ok');
        App.reminders(); UI.render(); return;
      }
      if (e.target.closest('[data-arch]')) { const list = habitDefs(true).map(x => x.id === h.id ? Object.assign({}, x, { archived: !x.archived }) : x); saveHabitDefs(list); UI.closeSheet(); Rewards.silent(); UI.render(); return; }
      if (e.target.closest('[data-del]')) {
        if (!await UI.ask('Hapus habit "' + esc(h.name) + '"?', 'Riwayat centang tetap tersimpan, tapi habit tidak tampil lagi. Lebih aman pilih Arsipkan.', 'Hapus', true)) return;
        saveHabitDefs(habitDefs(true).filter(x => x.id !== h.id)); UI.closeSheet(); Rewards.silent(); UI.go('habit');
      }
    };
  } });
  setTimeout(() => { const n = $('#heName'); if (n && isNew) n.focus(); }, 60);
}
