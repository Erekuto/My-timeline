/* LIFE TIMELINE V4.0 — fx.js : animasi perayaan yang berganti-ganti + suara + getar */
'use strict';
const FX = (() => {
  const cv = () => document.getElementById('fx');
  let ctx = null, W = 0, H = 0, parts = [], items = [], raf = 0, last = 0;
  const recent = [];
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enabled = () => lsGet('lta_fx', '1') === '1' && !reduce();
  const COLORS = ['#7c8cff', '#b07cff', '#f472b6', '#34d399', '#fbbf24', '#22d3ee', '#fb923c', '#ffd166'];
  const R = (a, b) => a + Math.random() * (b - a);
  const C = () => COLORS[Math.floor(Math.random() * COLORS.length)];

  function size() {
    const c = cv(); if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', () => { if (raf) size(); });

  function loop(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    items = items.filter(it => it.step(dt) !== false);
    parts = parts.filter(p => {
      p.life -= dt; if (p.life <= 0) return false;
      p.vx *= p.drag || 1; p.vy = p.vy * (p.drag || 1) + (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot = (p.rot || 0) + (p.vr || 0) * dt;
      draw(p); return p.y < H + 60 && p.y > -200;
    });
    if (parts.length || items.length) raf = requestAnimationFrame(loop);
    else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }
  function start() { if (!raf) { size(); last = 0; raf = requestAnimationFrame(loop); } }
  function draw(p) {
    const a = Math.min(1, p.life / (p.fade || 0.6));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
    if (p.k === 'rect') { ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * (0.4 + Math.abs(Math.sin(p.rot * 2)))); }
    else if (p.k === 'dot') { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 7); ctx.fill(); }
    else if (p.k === 'star') { ctx.fillStyle = p.c; star(p.s); ctx.fill(); }
    else if (p.k === 'emoji') { ctx.font = p.s + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.e, 0, 0); }
    else if (p.k === 'heart') { ctx.fillStyle = p.c; heart(p.s); ctx.fill(); }
    else if (p.k === 'ribbon') { ctx.strokeStyle = p.c; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(Math.sin(i + p.rot * 3) * 6, i * 6); ctx.stroke(); }
    ctx.restore();
  }
  function star(s) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.45 : s, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
  function heart(s) { ctx.beginPath(); ctx.moveTo(0, s * 0.3); ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.4, -s * 1.1, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.4, -s * 1.1, s, -s * 0.4, 0, s * 0.3); }

  /* ---------------- efek ---------------- */
  const E = {
    confetti(x, y, n) { for (let i = 0; i < (n || 140); i++) { const a = R(-Math.PI, 0), v = R(300, 900); parts.push({ k: 'rect', x, y, vx: Math.cos(a) * v * R(.4, 1), vy: Math.sin(a) * v, g: 900, drag: .985, s: R(6, 12), c: C(), rot: R(0, 6), vr: R(-12, 12), life: R(1.8, 3.2) }); } },
    cannons() { E.confetti(0, H * 0.9, 90); E.confetti(W, H * 0.9, 90); parts.slice(-180).forEach((p, i) => { if (i < 90) p.vx = Math.abs(p.vx) + 200; else p.vx = -Math.abs(p.vx) - 200; }); },
    fireworks() {
      let n = 5, t = 0;
      items.push({ step(dt) { t += dt; if (t > 0.35 && n > 0) { t = 0; n--; rocket(R(W * .15, W * .85), R(H * .15, H * .45)); } return n > 0; } });
      function rocket(tx, ty) {
        const p = { k: 'dot', x: tx + R(-40, 40), y: H + 10, s: 3, c: '#fff', life: 3 };
        const vy = -Math.sqrt(2 * 900 * (H - ty)); p.vx = (tx - p.x) / ((-vy) / 900); p.vy = vy; p.g = 900;
        items.push({ step() { if (p.vy >= 0 || p.y <= ty) { burst(p.x, p.y); return false; } p.vy += 900 / 60; p.x += p.vx / 60; p.y += p.vy / 60; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill(); return true; } });
      }
      function burst(x, y) { const c = C(); for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, v = R(120, 340); parts.push({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 220, drag: .975, s: R(1.6, 3), c: Math.random() < .2 ? '#fff' : c, life: R(1.1, 1.8), fade: 1 }); } }
    },
    stars() { for (let i = 0; i < 70; i++) parts.push({ k: 'star', x: R(0, W), y: R(-H * .6, -10), vx: R(-30, 30), vy: R(140, 320), g: 40, s: R(6, 14), c: Math.random() < .7 ? '#ffd166' : '#fff', rot: R(0, 6), vr: R(-3, 3), life: 4.5 }); },
    emoji(list) { const l = list || ['🎉', '✨', '🌟', '💫']; for (let i = 0; i < 50; i++) parts.push({ k: 'emoji', e: l[i % l.length], x: R(0, W), y: R(-H * .7, -20), vx: R(-20, 20), vy: R(160, 330), g: 60, s: R(22, 38), rot: R(-.5, .5), vr: R(-1.5, 1.5), life: 5 }); },
    balloons() { for (let i = 0; i < 22; i++) { const b = { x: R(20, W - 20), y: H + R(20, 400), v: R(110, 200), c: C(), r: R(18, 28), ph: R(0, 6), life: 7 }; items.push({ step(dt) { b.life -= dt; b.y -= b.v * dt; b.ph += dt * 2; const x = b.x + Math.sin(b.ph) * 10; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, b.y + b.r); ctx.quadraticCurveTo(x - 6, b.y + b.r + 20, x, b.y + b.r + 42); ctx.stroke(); ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(x, b.y, b.r * .85, b.r, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(x - b.r * .3, b.y - b.r * .35, b.r * .2, b.r * .3, -.5, 0, 7); ctx.fill(); return b.y > -80 && b.life > 0; } }); } },
    crescent() {
      const cx = W / 2, cy = H * 0.34, r = Math.min(W, H) * 0.16; let t = 0;
      items.push({ step(dt) { t += dt; const a = t < 0.4 ? t / 0.4 : t > 2.6 ? Math.max(0, 1 - (t - 2.6) / 0.6) : 1; ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 40; ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(cx + r * .42, cy - r * .18, r * .86, 0, 7); ctx.fill(); ctx.restore(); return t < 3.2; } });
      for (let i = 0; i < 40; i++) { const a = R(0, 7), d = R(r * 1.3, r * 3.2); parts.push({ k: 'star', x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * .7, vx: 0, vy: R(-8, 8), s: R(3, 8), c: '#fff', rot: R(0, 6), vr: R(-1, 1), life: R(1.5, 3.2), fade: 1 }); }
      for (let i = 0; i < 6; i++) { const lx = W * (i + .5) / 6, L = { y: -60 - R(0, 80), ty: R(60, 160), ph: R(0, 6), t: 0 }; items.push({ step(dt) { L.t += dt; L.ph += dt * 2; L.y += (L.ty - L.y) * dt * 2; const a = L.t > 2.6 ? Math.max(0, 1 - (L.t - 2.6) / .6) : 1; ctx.save(); ctx.globalAlpha = a; ctx.translate(lx, L.y); ctx.rotate(Math.sin(L.ph) * .1); ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.beginPath(); ctx.moveTo(0, -200); ctx.lineTo(0, -16); ctx.stroke(); ctx.fillStyle = '#fb923c'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 20; ctx.beginPath(); ctx.ellipse(0, 0, 12, 18, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.fillRect(-8, -20, 16, 5); ctx.fillRect(-8, 15, 16, 5); ctx.restore(); return L.t < 3.2; } }); }
    },
    ring(x, y) {
      let t = 0; const c = C();
      items.push({ step(dt) { t += dt; for (let i = 0; i < 3; i++) { const tt = t - i * .12; if (tt < 0 || tt > .8) continue; ctx.strokeStyle = c; ctx.globalAlpha = 1 - tt / .8; ctx.lineWidth = 6 * (1 - tt / .8) + 1; ctx.beginPath(); ctx.arc(x, y, 10 + tt * 260, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } return t < 1.1; } });
      for (let i = 0; i < 36; i++) { const a = i / 36 * 7, v = R(160, 420); parts.push({ k: Math.random() < .5 ? 'star' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: .93, s: R(2.5, 6), c: C(), life: R(.7, 1.2), fade: .7 }); }
    },
    streamers() { for (let i = 0; i < 80; i++) { const left = i % 2 === 0; parts.push({ k: 'ribbon', x: left ? R(-20, W * .3) : R(W * .7, W + 20), y: R(-60, -10), vx: left ? R(40, 160) : R(-160, -40), vy: R(120, 300), g: 120, drag: .995, c: C(), rot: R(0, 6), vr: R(-4, 4), life: 4 }); } },
    hearts() { for (let i = 0; i < 40; i++) parts.push({ k: 'heart', x: R(W * .1, W * .9), y: H + R(10, 300), vx: R(-30, 30), vy: R(-260, -120), g: -10, s: R(10, 20), c: ['#f472b6', '#f87171', '#fb7185', '#ffd166'][i % 4], rot: R(-.3, .3), vr: R(-1, 1), life: 4.5 }); },
    sparkle(x, y) { for (let i = 0; i < 26; i++) { const a = R(0, 7), v = R(60, 260); parts.push({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 300, drag: .96, s: R(3, 7), c: C(), rot: R(0, 6), vr: R(-6, 6), life: R(.6, 1.1), fade: .5 }); } },
    pop(x, y) { for (let i = 0; i < 30; i++) { const a = R(-Math.PI, 0), v = R(150, 420); parts.push({ k: Math.random() < .5 ? 'rect' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900, drag: .97, s: R(4, 8), c: C(), rot: R(0, 6), vr: R(-10, 10), life: R(.7, 1.3), fade: .5 }); } }
  };
  const BIG = ['fireworks', 'cannons', 'stars', 'balloons', 'streamers', 'emoji', 'hearts', 'confetti'];
  const SMALL = ['sparkle', 'pop', 'ring'];
  function choose(pool) {
    const av = pool.filter(e => !recent.includes(e));
    const e = (av.length ? av : pool)[Math.floor(Math.random() * (av.length || pool.length))];
    recent.push(e); if (recent.length > 3) recent.shift();
    return e;
  }

  /* ---------------- suara & getar ---------------- */
  let ac = null;
  function sound(kind) {
    if (lsGet('lta_sound', '1') !== '1') return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const n = ac.currentTime;
      const seqs = { small: [880, 1320], mid: [660, 880, 1100], big: [523, 659, 784, 1047, 1319], level: [392, 523, 659, 784, 1047, 1319, 1568] };
      const seq = seqs[kind] || seqs.small;
      seq.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; const t0 = n + i * 0.075; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 0.35); });
    } catch (e) {}
  }
  function buzz(ms) { if (lsGet('lta_vib', '1') !== '1') return; if (NA) nativeCall('vibrate', Array.isArray(ms) ? ms[0] : ms); else try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

  /* ---------------- API ---------------- */
  function small(el, xp) {
    let x = W / 2, y = H / 2;
    if (el && el.getBoundingClientRect) { const r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    buzz(15); sound('small');
    if (xp) { const f = document.createElement('div'); f.className = 'xpfly'; f.textContent = '+' + xp + ' XP'; f.style.left = (x - 30) + 'px'; f.style.top = (y - 20) + 'px'; document.body.appendChild(f); setTimeout(() => f.remove(), 1200); }
    if (!enabled()) return;
    size(); E[choose(SMALL)](x, y); start();
  }
  function mid(kind) {
    buzz([30, 40, 30]); sound('mid');
    if (!enabled()) return;
    size();
    if (kind === 'ibadah') E.crescent();
    else { const e = choose(BIG); if (e === 'emoji') E.emoji(kind === 'focus' ? ['🎯', '🧠', '⚡', '✨'] : kind === 'diary' ? ['✍️', '📖', '💭', '✨'] : null); else E[e](kind === 'confetti' ? W / 2 : W / 2, H * .55); }
    start();
  }
  function big(kind) {
    buzz([40, 60, 40, 60, 80]); sound(kind === 'level' ? 'level' : 'big');
    if (!enabled()) return;
    size();
    if (kind === 'ibadah') { E.crescent(); setTimeout(() => { E.stars(); start(); }, 900); }
    else { E.fireworks(); const e = choose(['cannons', 'stars', 'streamers', 'balloons', 'emoji']); setTimeout(() => { if (e === 'emoji') E.emoji(['🏆', '🎉', '🌟', '👑']); else E[e](W / 2, H * .55); start(); }, 700); }
    start();
  }
  return { small, mid, big, sound, buzz, E, start, size };
})();
