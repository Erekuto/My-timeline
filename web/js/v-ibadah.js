/* LIFE TIMELINE V4.0 — v-ibadah.js : tracker ibadah harian */
'use strict';
VIEWS.ibadah = function (arg) {
  const td = today();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(arg) && arg <= td ? arg : td;
  const d = ibDay(date), c = ibCfg(), sc = sholatCount(date);
  const tog = (k, ic, t, sub) => '<div class="ibrow"><span class="ic">' + ic + '</span><span class="tx"><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><button class="tog' + (d[k] ? ' on' : '') + '" data-tg="' + k + '" role="switch" aria-checked="' + !!d[k] + '" aria-label="' + t + '"></button></div>';
  const stp = (k, ic, t, sub, step) => '<div class="ibrow"><span class="ic">' + ic + '</span><span class="tx"><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><div class="stepper"><button data-st="' + k + '" data-v="-' + step + '" aria-label="Kurangi">−</button><b>' + fmtNum(num(d[k])) + '</b><button data-st="' + k + '" data-v="' + step + '" aria-label="Tambah">+</button></div></div>';
  // khatam
  const ks = c.khatamStart || '';
  const pages = tilawahTotal(ks), done = Math.floor(pages / 604), cur = pages % 604, juz = Math.min(30, Math.floor(cur / 20.13) + 1);
  // 30 hari sholat
  let last30 = 0, jam30 = 0; for (let i = 0; i < 30; i++) { const x = addD(td, -i); last30 += sholatCount(x); SHOLAT.forEach(s => { if (num(ibDay(x)[s[0]]) >= 2) jam30++; }); }
  let wk = ''; for (let i = 6; i >= 0; i--) { const x = addD(td, -i), n = sholatCount(x); wk += '<div title="' + fmtD(x) + ': ' + n + '/5"><em>' + n + '</em><i style="height:' + Math.max(3, n / 5 * 100) + '%;' + (n === 5 ? '' : 'opacity:.6') + '"></i><span>' + DNS[pd(x).getDay()] + '</span></div>'; }
  $('#view').innerHTML =
    '<div class="ph"><div class="sp"><h1>Ibadah</h1><div class="sub">Catat amalan harian dengan jujur. Yang penting istiqomah, bukan sempurna.</div></div></div>' +
    '<div class="card"><div class="dnav"><button class="ib" data-day="' + addD(date, -1) + '" aria-label="Hari sebelumnya">' + svg('left') + '</button><div class="t"><b>' + (date === td ? 'Hari ini' : fmtDL(date)) + '</b><small>' + (date === td ? fmtDL(date) + ' · ' : '') + esc(hijri(pd(date))) + '</small></div><button class="ib" data-day="' + addD(date, 1) + '" ' + (date >= td ? 'disabled style="opacity:.3"' : '') + ' aria-label="Hari berikutnya">' + svg('right') + '</button></div></div>' +
    '<div class="g2 mt"><div>' +
    '<div class="card"><div class="row"><b>Sholat wajib</b><span class="sp"></span><span class="pill" style="--pc:' + (sc === 5 ? 'var(--ok)' : 'var(--acc)') + '">' + sc + '/5</span></div><div class="mt" id="ibSh">' + sholatRow(date) + '</div><p class="xs mut mt">Ketuk: sudah → berjamaah → batal.</p></div>' +
    '<div class="card mt"><b>Sholat sunnah</b>' + SUNNAH.map(s => s[0] === 'rawatib' ? stp('rawatib', s[2], 'Rawatib', 'Jumlah rakaat sunnah rawatib', 2) : tog(s[0], s[2], s[1], '')).join('') + '</div>' +
    '<div class="card mt"><b>Dzikir</b>' + tog('dzikirPagi', '🌄', 'Dzikir pagi', '') + tog('dzikirPetang', '🌇', 'Dzikir petang', '') + stp('istighfar', '🤲', 'Istighfar', 'Target ' + c.istighfarTarget + 'x', 33) + stp('sholawat', '💚', 'Sholawat', 'Target ' + c.sholawatTarget + 'x', 10) + '</div>' +
    '</div><div>' +
    '<div class="card"><div class="row"><b>Tilawah Al-Qur\'an</b><span class="sp"></span><span class="pill">' + num(d.tilawah) + '/' + c.tilawahTarget + ' hlm</span></div>' + stp('tilawah', '📖', 'Halaman dibaca', 'Target harian ' + c.tilawahTarget + ' halaman', 1) +
    '<div class="khatam mt"><div class="ring" style="--p:' + (cur / 604 * 100) + ';width:72px;height:72px"><b style="font-size:15px">' + Math.round(cur / 604 * 100) + '%</b></div><div class="sp"><b>Menuju khatam' + (done ? ' ke-' + (done + 1) : '') + '</b><div class="sm mut">' + cur + ' / 604 halaman · sekitar juz ' + juz + '</div><div class="xs mut">' + (c.tilawahTarget > 0 ? 'Dengan ' + c.tilawahTarget + ' hlm/hari, khatam dalam ±' + Math.ceil((604 - cur) / c.tilawahTarget) + ' hari' : '') + (done ? ' · Sudah khatam ' + done + 'x 🏆' : '') + '</div></div></div></div>' +
    '<div class="card mt"><b>Puasa</b><div class="chips mt">' + PUASA.map(p => '<button class="chip' + ((d.puasa || '') === p[0] ? ' on' : '') + '" data-pu="' + p[0] + '">' + p[1] + '</button>').join('') + '</div></div>' +
    '<div class="card mt"><b>Kebaikan lain</b>' + tog('sedekah', '💝', 'Sedekah', 'Sekecil apa pun') + tog('kajian', '🎧', 'Kajian / belajar agama', '') + tog('silaturahmi', '🤝', 'Silaturahmi', 'Menghubungi keluarga atau teman') + '</div>' +
    '<div class="card mt"><div class="row"><b>Sholat 7 hari</b><span class="sp"></span><span class="xs mut">30 hari: ' + Math.round(last30 / 150 * 100) + '% · ' + jam30 + 'x jamaah</span></div><div class="bars mt" style="--hc:var(--ok)">' + wk + '</div></div>' +
    '<button class="btn wide mt" data-act="cfg">Atur target ibadah</button>' +
    '</div></div>';
  bindSholat($('#ibSh'), date, () => UI.render());
  $('#view').onclick = e => {
    const dy = e.target.closest('[data-day]'), tg = e.target.closest('[data-tg]'), st = e.target.closest('[data-st]'), pu = e.target.closest('[data-pu]');
    if (dy && !dy.disabled) { UI.go('ibadah', dy.dataset.day === td ? '' : dy.dataset.day); return; }
    if (tg) { const k = tg.dataset.tg, v = !ibDay(date)[k]; setIb(date, { [k]: v }); if (v) { Rewards.after('ibadah', tg, k === 'sedekah' ? 15 : 10); if (Math.random() < .4) UI.toast(pick(CHEERS.ibadah), 'ok'); } else Rewards.silent(); UI.render(); return; }
    if (st) {
      const k = st.dataset.st, step = num(st.dataset.v), before = num(ibDay(date)[k]), v = Math.max(0, before + step);
      setIb(date, { [k]: v });
      const cc = ibCfg();
      if (k === 'tilawah' && before < cc.tilawahTarget && v >= cc.tilawahTarget) { Rewards.after('tilawah', st, 0); UI.toast('📖 Target tilawah hari ini tercapai. Barakallah!', 'ok'); FX.mid('ibadah'); }
      else if (step > 0) Rewards.after('ibadah', st, 0); else Rewards.silent();
      UI.render(); return;
    }
    if (pu) { const v = pu.dataset.pu; setIb(date, { puasa: v }); if (v) Rewards.after('puasa', pu, 30); else Rewards.silent(); UI.render(); return; }
    const a = e.target.closest('[data-act]');
    if (a && a.dataset.act === 'cfg') ibadahSettings();
  };
};
function ibadahSettings() {
  const c = ibCfg();
  UI.sheet('Target ibadah', '<div class="fgrid">' +
    '<label class="f">Target tilawah per hari (halaman)<input class="inp" id="icT" type="number" min="1" max="100" value="' + c.tilawahTarget + '"></label>' +
    '<label class="f">Mulai hitung khatam dari tanggal (kosong = semua catatan)<input class="inp" id="icK" type="date" value="' + esc(c.khatamStart) + '"></label>' +
    '<div class="fgrid two"><label class="f">Target istighfar<input class="inp" id="icI" type="number" min="1" value="' + c.istighfarTarget + '"></label><label class="f">Target sholawat<input class="inp" id="icS" type="number" min="1" value="' + c.sholawatTarget + '"></label></div>' +
    '<p class="xs mut">Tip: setelah khatam, ubah tanggal mulai ke hari ini untuk memulai hitungan khatam berikutnya.</p></div>' +
    '<button class="btn p wide mt2" data-save>Simpan</button>', { onDraw: s => { s.onclick = e => { if (!e.target.closest('[data-save]')) return;
      setCfg('ibadahCfg', { tilawahTarget: Math.max(1, num($('#icT').value) || 4), khatamStart: $('#icK').value, istighfarTarget: Math.max(1, num($('#icI').value) || 100), sholawatTarget: Math.max(1, num($('#icS').value) || 100) });
      UI.closeSheet(); UI.toast('✅ Target disimpan', 'ok'); UI.render(); }; } });
}
