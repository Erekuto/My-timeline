/* LIFE TIMELINE V4.0 — v-diary.js : kalender diary + editor (autosave, mood, tag, foto, kunci PIN) */
'use strict';
const MOODS = [['😄', 'Sangat senang', '#2ecc71'], ['🙂', 'Senang', '#8be28f'], ['😐', 'Biasa', '#f1c40f'], ['😢', 'Sedih', '#5dade2'], ['😡', 'Marah', '#ff5d5d']];
const MOOD_C = Object.fromEntries(MOODS.map(m => [m[0], m[2]]));
const DTAGS = ['Kerja', 'Keluarga', 'Travel', 'Kesehatan', 'Keuangan', 'Ibadah', 'Belajar', 'Olahraga', 'Teman'];
const PROMPTS = ['Apa 1 hal yang kamu syukuri hari ini?', 'Apa yang membuatmu tersenyum hari ini?', 'Apa yang kamu pelajari hari ini?', 'Siapa yang kamu bantu, atau yang membantumu hari ini?', 'Apa yang ingin kamu lakukan lebih baik besok?', 'Momen kecil apa yang ingin kamu ingat?', 'Bagaimana perasaanmu hari ini, dan kenapa?', 'Progress apa untuk target hidupmu hari ini?', 'Apa tantangan terberat hari ini dan bagaimana kamu menghadapinya?', 'Kalau hari ini diberi judul, apa judulnya?'];
const TEMPLATE = 'Syukur hari ini:\n- \n\nYang sudah dilakukan:\n- \n\nPelajaran:\n- \n\nRencana besok:\n- ';
let DCAL = null, ED = null;

VIEWS.diary = function (arg) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(arg)) return diaryEditor(arg);
  if (ED) { diarySaveNow(); ED = null; }
  const td = today();
  if (!DCAL) DCAL = { y: pd(td).getFullYear(), m: pd(td).getMonth(), q: '' };
  const { y, m } = DCAL, f = (new Date(y, m, 1).getDay() + 6) % 7;
  let cal = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => '<u>' + x + '</u>').join('') + '<span></span>'.repeat(f), cnt = 0;
  for (let i = 1; i <= dim(y, m); i++) {
    const k = y + '-' + pad(m + 1) + '-' + pad(i), r = get('Diary', k), has = r && (r.text || r.mood || (r.media || []).length);
    if (has) cnt++;
    cal += '<button class="' + (has ? 'f ' : '') + (k === td ? 't ' : '') + (k > td ? 'fut ' : '') + (r && r.star ? 'st' : '') + '" style="' + (r && r.mood ? '--mc:' + MOOD_C[r.mood] : '') + '" data-d="' + k + '" aria-label="' + fmtD(k) + (has ? ', ada catatan' : '') + '"><span>' + i + '</span><span class="m">' + (r && r.mood ? r.mood : r && r.locked ? '🔒' : '') + '</span></button>';
  }
  const q = DCAL.q.trim().toLowerCase();
  let list = all('Diary').filter(r => r.text || r.mood).sort((a, b) => b.date.localeCompare(a.date));
  if (q) list = list.filter(r => !Crypt.isEnc(r.text) && (String(r.text) + ' ' + r.tags).toLowerCase().includes(q));
  const otd = all('Diary').filter(r => r.date.slice(5) === td.slice(5) && r.date < td).sort((a, b) => b.date.localeCompare(a.date));
  const prev = r => Crypt.isEnc(r.text) || (r.locked && cfg('pinHash', '') && !SESSION_PIN) ? '🔒 Catatan pribadi' : esc(String(r.text || '').slice(0, 220));
  const moodCount = {}; all('Diary').filter(r => r.date.startsWith(y + '-' + pad(m + 1)) && r.mood).forEach(r => { moodCount[r.mood] = (moodCount[r.mood] || 0) + 1; });
  $('#view').innerHTML =
    '<div class="ph"><div class="sp"><h1>Diary</h1><div class="sub">' + stats().diaryDays + ' hari tercatat · tulis walau satu kalimat</div></div><button class="btn p" data-d="' + td + '">' + svg('edit', 18) + 'Tulis hari ini</button></div>' +
    '<div class="g2"><div class="card"><div class="dnav"><button class="ib" data-mn="-1" aria-label="Bulan sebelumnya">' + svg('left') + '</button><div class="t"><b>' + MN[m] + ' ' + y + '</b><small>' + cnt + '/' + dim(y, m) + ' hari · ' + (Object.keys(moodCount).map(k => k + ' ' + moodCount[k]).join('  ') || 'belum ada mood') + '</small></div><button class="ib" data-mn="1" aria-label="Bulan berikutnya">' + svg('right') + '</button></div><div class="cal mt">' + cal + '</div></div>' +
    '<div>' + (otd.length ? '<div class="card mb"><b>🔁 Hari ini di tahun lalu</b><div class="list mt">' + otd.map(r => '<button class="ent" data-d="' + r.date + '"><div class="xs mut">' + (pd(td).getFullYear() - pd(r.date).getFullYear()) + ' tahun lalu · ' + fmtD(r.date) + ' ' + (r.mood || '') + '</div><p>' + prev(r) + '</p></button>').join('') + '</div></div>' : '') +
    '<input class="inp" id="dq" type="search" placeholder="Cari di diary…" value="' + esc(DCAL.q) + '">' +
    '<div class="list mt">' + (list.slice(0, q ? 60 : 12).map(r => '<button class="ent" data-d="' + r.date + '"><div class="row"><b>' + fmtDL(r.date) + '</b><span class="sp"></span><span>' + (r.mood || '') + (r.star ? ' ⭐' : '') + ((r.media || []).length ? ' 📷' : '') + '</span></div><p>' + prev(r) + '</p>' + (r.tags ? '<div class="chips mt">' + tagsOf(r.tags).map(t => '<span class="pill">#' + esc(t) + '</span>').join('') + '</div>' : '') + '</button>').join('') || '<div class="card empty"><div class="big">📖</div><h3>' + (q ? 'Tidak ditemukan' : 'Belum ada catatan') + '</h3><p>' + (q ? 'Coba kata lain.' : 'Mulai tulis cerita hari ini.') + '</p></div>') + '</div></div></div>';
  $('#view').onclick = e => {
    const d = e.target.closest('[data-d]'), mn = e.target.closest('[data-mn]');
    if (d) { UI.go('diary', d.dataset.d); return; }
    if (mn) { let mm = DCAL.m + num(mn.dataset.mn), yy = DCAL.y; if (mm < 0) { mm = 11; yy--; } if (mm > 11) { mm = 0; yy++; } DCAL.y = yy; DCAL.m = mm; UI.render(); }
  };
  $('#dq').oninput = debounce(e => { DCAL.q = e.target.value; const pos = e.target.selectionStart; UI.render(); const n = $('#dq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 300);
};

/* ---------------- editor ---------------- */
async function diaryLoad(date) {
  const r = get('Diary', date);
  ED = { date, text: '', mood: '', tags: '', media: [], star: false, locked: false, enc: false, hidden: false, dirty: false };
  if (!r) return;
  Object.assign(ED, { mood: r.mood || '', tags: r.tags || '', media: (r.media || []).slice(), star: !!r.star, locked: !!r.locked });
  if (Crypt.isEnc(r.text)) {
    ED.enc = true;
    const t = SESSION_PIN ? await Crypt.dec(r.text, SESSION_PIN) : null;
    if (t == null) { ED.hidden = true; ED.raw = r.text; } else ED.text = t;
  } else {
    ED.text = r.text || '';
    if (r.locked && cfg('pinHash', '') && !SESSION_PIN) { ED.hidden = true; ED.raw = r.text; }
  }
}
async function diarySaveNow() {
  if (!ED || !ED.dirty || ED.hidden) return;
  ED.dirty = false;
  const had = get('Diary', ED.date);
  const empty = !ED.text.trim() && !ED.mood && !ED.media.length && !ED.star;
  if (empty) { if (had) del('Diary', ED.date); setSave('Kosong'); return; }
  let text = ED.text;
  if (ED.locked && SESSION_PIN && cfg('pinHash', '') && Crypt.ok) text = await Crypt.enc(text, SESSION_PIN);
  const wasNew = !had || !(had.text || had.mood);
  put('Diary', { date: ED.date, text, mood: ED.mood, tags: ED.tags, media: ED.media, star: ED.star, locked: ED.locked });
  setSave('✓ Tersimpan ' + nowHM());
  if (wasNew && (ED.text.trim() || ED.mood)) { Rewards.after('diary', null, 0); if (ED.date === today()) { FX.mid('diary'); UI.toast(esc(pick(CHEERS.diary)), 'ok'); } }
  else Rewards.silent();
}
const diarySaveSoon = debounce(diarySaveNow, 900);
function setSave(t) { const e = $('#dSave'); if (e) e.textContent = t; }
function diaryDirty() { if (!ED) return; ED.dirty = true; setSave('✏️ Mengetik…'); diarySaveSoon(); }

async function diaryEditor(date) {
  if (ED && ED.date !== date) await diarySaveNow();
  if (!ED || ED.date !== date) await diaryLoad(date);
  if (UI.route !== 'diary' || UI.arg !== date) return;
  const td = today(), d = pd(date), r = get('Diary', date);
  const cur = tagsOf(ED.tags), tagsAll = Array.from(new Set(DTAGS.concat(cur)));
  const hasPin = !!cfg('pinHash', '');
  const head = '<div class="ph"><button class="ib" data-back aria-label="Kembali">' + svg('left') + '</button><div class="sp"><h1 style="font-size:21px">' + fmtDL(date) + '</h1><div class="sub">' + esc(hijri(d)) + (date === td ? ' · <b style="color:var(--gold)">Hari ini</b>' : '') + '</div></div>' +
    '<button class="ib" data-nav="' + addD(date, -1) + '" aria-label="Hari sebelumnya">' + svg('left') + '</button><button class="ib" data-nav="' + addD(date, 1) + '" aria-label="Hari berikutnya">' + svg('right') + '</button></div>';
  if (ED.hidden) {
    $('#view').innerHTML = head + '<div class="card empty"><div class="big">🔒</div><h3>Catatan pribadi terkunci</h3><p>Masukkan PIN (sama dengan PIN di dashboard lama).</p><div class="row mt" style="max-width:320px;margin:12px auto 0"><input class="inp" id="dPin" type="password" inputmode="numeric" placeholder="PIN" autocomplete="off"><button class="btn p" data-unlock>Buka</button></div></div>';
  } else {
    $('#view').innerHTML = head +
      '<div class="g2"><div>' +
      '<div class="card"><div class="moods">' + MOODS.map(m => '<button class="' + (ED.mood === m[0] ? 'on' : '') + '" data-mood="' + m[0] + '" aria-label="' + m[1] + '" title="' + m[1] + '">' + m[0] + '</button>').join('') + '</div>' +
      '<div class="prompt mt"><span>💭</span><span class="sp" id="dPr">' + esc(pick(PROMPTS)) + '</span><button class="btn sm ghost" data-pr="next" aria-label="Pertanyaan lain">🎲</button><button class="btn sm" data-pr="use">Pakai</button></div>' +
      '<textarea class="inp mt" id="dText" style="min-height:240px" placeholder="Apa yang kamu lakukan, rasakan, dan pelajari hari ini?">' + esc(ED.text) + '</textarea>' +
      '<div class="row mt"><span class="savest" id="dWc">' + words(ED.text) + ' kata</span><span class="sp"></span><span class="savest" id="dSave">' + (r ? '✓ Tersimpan' : 'Belum diisi') + '</span></div>' +
      '<div class="row wrap mt"><button class="chip' + (ED.star ? ' on' : '') + '" data-star>⭐ Hari spesial</button><button class="chip' + (ED.locked ? ' on' : '') + '" data-lock>🔒 Pribadi</button><button class="chip" data-tpl>📋 Template</button>' + (r ? '<span class="sp"></span><button class="btn sm bad" data-del>' + svg('trash', 16) + '</button>' : '') + '</div></div>' +
      '</div><div>' +
      '<div class="card"><b>Tag</b><div class="chips mt">' + tagsAll.map(t => '<button class="chip' + (cur.includes(t) ? ' on' : '') + '" data-tag="' + esc(t) + '">#' + esc(t) + '</button>').join('') + '</div><input class="inp mt" id="dTag" maxlength="20" placeholder="+ Tag baru, tekan Enter"></div>' +
      '<div class="card mt"><b>Foto</b><p class="xs mut">Tersimpan di Google Drive (folder LifeTimeline). Butuh tersambung & online.</p><div class="media mt" id="dMedia">' + ED.media.map((x, i) => '<div class="m" data-mi="' + i + '" data-id="' + esc(x.id) + '">' + (/^video/.test(x.mime || '') ? '🎬' : '🖼️') + '</div>').join('') + '<label class="m" aria-label="Tambah foto">＋<input type="file" accept="image/*" multiple hidden id="dFile"></label></div></div>' +
      (ED.locked && !hasPin ? '<div class="banner mt">⚠ Belum ada PIN. Catatan 🔒 belum terenkripsi. Buat PIN dari dashboard lama (Settings → PIN) agar benar-benar terkunci.</div>' : '') +
      (ED.locked && hasPin ? '<div class="card mt sm mut">🔐 Catatan ini dienkripsi AES-256 dengan PIN-mu sebelum dikirim ke Google Sheet.</div>' : '') +
      '</div></div>';
    // muat pratinjau foto
    $$('#dMedia [data-id]').forEach(async el => { const u = await thumbURL(el.dataset.id); if (u && el.isConnected) { el.style.backgroundImage = 'url("' + u + '")'; el.textContent = ''; } });
    const ta = $('#dText');
    ta.oninput = () => { ED.text = ta.value; $('#dWc').textContent = words(ED.text) + ' kata'; diaryDirty(); };
    ta.onblur = () => diarySaveNow();
    $('#dTag').onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { e.preventDefault(); togTag(e.target.value.trim()); } };
    $('#dFile').onchange = async e => {
      const files = Array.from(e.target.files || []); e.target.value = '';
      for (const f of files) {
        try { UI.toast('⏫ Mengunggah ' + esc(f.name) + '…'); const m = await uploadPhoto(f, date); ED.media.push(m); ED.dirty = true; await diarySaveNow(); UI.toast('✅ Foto tersimpan', 'ok'); UI.render(); }
        catch (er) { UI.toast('⚠ ' + esc(er.message), 'err'); }
      }
    };
  }
  function togTag(t) { const c = tagsOf(ED.tags), i = c.findIndex(x => x.toLowerCase() === t.toLowerCase()); if (i >= 0) c.splice(i, 1); else c.push(t); ED.tags = c.join(', '); ED.dirty = true; diarySaveNow(); UI.render(); }
  $('#view').onclick = async e => {
    const q = s => e.target.closest(s);
    if (q('[data-back]')) { await diarySaveNow(); UI.go('diary'); return; }
    if (q('[data-nav]')) { await diarySaveNow(); UI.go('diary', q('[data-nav]').dataset.nav); return; }
    if (q('[data-unlock]')) {
      const p = $('#dPin').value;
      if (!p) return;
      const ok = cfg('pinHash', '') && (await Crypt.pinHash(p)) === cfg('pinHash', '');
      if (!ok) { UI.toast('⚠ PIN salah', 'err'); return; }
      SESSION_PIN = p; ED = null; UI.toast('🔓 Terbuka untuk sesi ini', 'ok'); UI.render(); return;
    }
    if (q('[data-mood]')) { const m = q('[data-mood]').dataset.mood; ED.mood = ED.mood === m ? '' : m; ED.dirty = true; await diarySaveNow(); UI.render(); return; }
    if (q('[data-star]')) { ED.star = !ED.star; ED.dirty = true; await diarySaveNow(); UI.render(); return; }
    if (q('[data-lock]')) {
      if (!ED.locked && cfg('pinHash', '') && !SESSION_PIN) { UI.toast('Masukkan PIN dulu: buka catatan 🔒 lain atau Pengaturan → PIN'); }
      ED.locked = !ED.locked; ED.dirty = true; await diarySaveNow(); UI.render(); return;
    }
    if (q('[data-tpl]')) { ED.text = (ED.text ? ED.text.replace(/\s+$/, '') + '\n\n' : '') + TEMPLATE; ED.dirty = true; diarySaveSoon(); UI.render(); const t = $('#dText'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } return; }
    if (q('[data-pr]')) {
      const el = $('#dPr');
      if (q('[data-pr]').dataset.pr === 'next') { let n = el.textContent, g = 0; while (n === el.textContent && g++ < 9) n = pick(PROMPTS); el.textContent = n; return; }
      const t = $('#dText'); t.value = (t.value ? t.value.replace(/\s+$/, '') + '\n\n' : '') + el.textContent + '\n'; t.dispatchEvent(new Event('input')); t.focus(); t.setSelectionRange(t.value.length, t.value.length); return;
    }
    if (q('[data-tag]')) { togTag(q('[data-tag]').dataset.tag); return; }
    if (q('[data-mi]')) {
      const i = +q('[data-mi]').dataset.mi, m = ED.media[i];
      if (await UI.ask('Hapus foto ini dari catatan?', 'File tetap ada di Google Drive.', 'Hapus', true)) { ED.media.splice(i, 1); ED.dirty = true; await diarySaveNow(); UI.render(); }
      return;
    }
    if (q('[data-del]')) {
      if (!await UI.ask('Hapus catatan ' + fmtD(date) + '?', 'Teks, mood, dan tag hari ini akan dihapus.', 'Hapus', true)) return;
      del('Diary', date); ED = null; Rewards.silent(); UI.toast('🗑 Catatan dihapus'); UI.go('diary');
    }
  };
}
addEventListener('pagehide', () => { diarySaveNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) diarySaveNow(); });
