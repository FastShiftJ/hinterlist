// Grafik, Ton, Eingabe und Ablauf. Die Spielregeln stehen in core.js.
{
const $ = id => document.getElementById(id), cv = $('cv'), c = cv.getContext('2d'), app = $('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const WAX = '#fff1d6', SHADE = '#eccfa0', FLAME = '#ffd84a';
const TAUNTS = {
  fall: ['Oh. Ein Loch.', 'Huch, war das wichtig?', 'Tief, oder?', 'Der Boden lässt grüßen.'],
  spike: ['Autsch.', 'Spitze Leistung.', 'Den hast du nicht gesehen?', 'Stachelig heute.'],
  saw: ['Sägenhaft.', 'Zack, halbe Kerze.', 'Zu langsam.'],
  crush: ['Platt.', 'Jetzt bist du ein Teelicht.', 'Schön flach.'],
  bite: ['Mjam.', 'Falsche Tür.', 'Lecker, Bienenwachs.'],
};

// ── Spielstand ──
let save = { max: 0, cur: 0, deaths: 0, snd: true, done: false };
try { Object.assign(save, JSON.parse(localStorage.getItem('hinterlist') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('hinterlist', JSON.stringify(save)); } catch {} };

// ── Ton ──
let ac = null, noise = null;
function wake() {
  if (!save.snd) return;
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch {}
}
function tone(f0, f1, dur, vol, type = 'triangle', at = 0) {
  if (!ac || !save.snd) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
function hiss(freq, dur, vol) {
  if (!ac || !save.snd) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * .4, dur);
}
const SOUND = {
  jump: () => tone(260, 520, .12, .12), land: () => hiss(500, .07, .16), rumble: () => hiss(190, .4, .5), thud: () => { tone(110, 40, .18, .35, 'sine'); hiss(300, .12, .3); },
  spike: () => tone(1500, 700, .07, .06, 'square'), saw: () => tone(180, 340, .5, .05, 'sawtooth'), move: () => tone(420, 210, .16, .09), rule: () => { tone(300, 600, .16, .09, 'sine'); tone(600, 300, .2, .09, 'sine', .14); },
  key: () => { tone(880, 890, .12, .12); tone(1320, 1330, .2, .12, 'triangle', .1); }, die: () => { tone(330, 55, .35, .18, 'sawtooth'); hiss(1800, .4, .2); },
  win: () => [523, 659, 784].forEach((f, i) => tone(f, f, .16, .12, 'triangle', i * .09)),
};

// ── Zustand der Anzeige ──
let mode = 'menu', idx = 0, L = LEVELS[0], C = CHAPTERS[0], s = newState(L);
let after = 0, tries = 0, wait = 0, shake = 0, squash = 0, blink = 0, taunt = '', parts = [], puddles = [], back = null, clock = 0;
let cam = 0, lookX = 0, lookY = 0, view = { k: 1, x: 0, y: 0, w: 1, h: 1, d: 1 };
const keysDown = new Set(), pad = { l: 0, r: 0, j: 0 }, padIn = { l: 0, r: 0, j: 0 };

function paint(ch) { C = CHAPTERS[ch]; const st = document.documentElement.style; st.setProperty('--solid', C.solid); st.setProperty('--cave', C.cave); st.setProperty('--rim', C.rim); back = null; }
function load(i, fresh = true) {
  idx = i; L = LEVELS[i]; s = newState(L); after = 0; cam = aim(); parts = []; squash = 0; shake = 0;
  if (fresh) { tries = 0; puddles = []; wait = 1; taunt = L.say; paint(i / 4 | 0); }
  save.cur = i; save.max = Math.max(save.max, i); store(); hud();
}
function hud() {
  $('room').textContent = `${(idx / 4 | 0) + 1}.${idx % 4 + 1} ${L.name}`; $('deaths').textContent = save.deaths;
  $('deathword').textContent = save.deaths === 1 ? 'Tod' : 'Tode'; $('skip').hidden = tries < 10; $('snd').textContent = save.snd ? 'Ton an' : 'Ton aus'; $('snd').setAttribute('aria-pressed', save.snd);
}
function setMode(m) { mode = m; app.classList.toggle('menu', m === 'menu'); $('menu').hidden = m !== 'menu'; $('hud').hidden = m === 'menu'; size(); }
function start(i) { wake(); load(i); setMode('play'); document.activeElement?.blur?.(); }
function next() {
  if (idx + 1 < LEVELS.length) return load(idx + 1);
  save.done = true; store(); mode = 'end';
  $('endtext').textContent = save.deaths ? `Zwanzig Räume und ${save.deaths === 1 ? 'ein Tod' : save.deaths + ' Tode'}. Der Teufel hat jeden davon gezählt.` : 'Zwanzig Räume und kein einziger Tod. Der Teufel verlangt eine Revanche.';
  $('end').showModal();
}

// ── Eingabe ──
const input = () => {
  const k = (...n) => n.some(x => keysDown.has(x));
  return { l: k('ArrowLeft', 'KeyA') || pad.l || padIn.l, r: k('ArrowRight', 'KeyD') || pad.r || padIn.r, j: k('Space', 'ArrowUp', 'KeyW') || pad.j || padIn.j };
};
const GAME = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const onButton = e.target.closest?.('button');
  if (e.code === 'KeyM' && !e.repeat) return toggleSound();
  if (mode === 'menu') { if (!onButton && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); $('play').click(); } return; }
  if (e.code === 'Escape') { e.preventDefault(); return rooms(); }
  if (e.code === 'KeyR' && !e.repeat && !s.won) return load(idx, false);
  if (GAME.includes(e.code)) { if (onButton && e.code === 'Space') return; e.preventDefault(); keysDown.add(e.code); wake(); if (!e.repeat) hurry(); }
});
addEventListener('keyup', e => keysDown.delete(e.code));
const letGo = () => { keysDown.clear(); pad.l = pad.r = pad.j = 0; fingers.clear(); showPads(); };
addEventListener('blur', () => letGo()); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
function hurry() { if (s.dead && after > 14) load(idx, false); }

const fingers = new Map();
function showPads() { for (const [k, id] of [['l', 'bl'], ['r', 'br'], ['j', 'bj']]) { const on = [...fingers.values()].includes(k); pad[k] = on ? 1 : 0; $(id).classList.toggle('on', on); } }
const under = e => ({ bl: 'l', br: 'r', bj: 'j' })[document.elementFromPoint(e.clientX, e.clientY)?.id];
$('pads').addEventListener('pointerdown', e => { e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch {} wake(); const k = under(e); if (k) { fingers.set(e.pointerId, k); hurry(); showPads(); } });
addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) { const k = under(e); if (k && k !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, k); showPads(); } } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (fingers.delete(e.pointerId)) showPads(); });
$('pads').addEventListener('contextmenu', e => e.preventDefault());
const touchOn = () => { if (!app.classList.contains('touch')) { app.classList.add('touch'); $('keys').textContent = 'Links laufen, rechts springen. Der Rest ist Vertrauenssache.'; size(); } };
if (matchMedia('(pointer: coarse)').matches) touchOn();
addEventListener('touchstart', touchOn, { passive: true });
function gamepad() {
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) { padIn.l = padIn.r = padIn.j = 0; return; }
  const a = g.axes[0] || 0, b = i => g.buttons[i]?.pressed; padIn.l = a < -.35 || b(14); padIn.r = a > .35 || b(15);
  const j = b(0) || b(1); if (j && !padIn.j) hurry(); padIn.j = j;
}

function toggleSound() { save.snd = !save.snd; store(); wake(); hud(); }
function rooms() {
  letGo();
  $('rooms').innerHTML = CHAPTERS.map((ch, i) => `<section style="--c:${ch.cave};--s:${ch.solid}"><h3>${ch.name}</h3><div>${LEVELS.slice(i * 4, i * 4 + 4).map((l, j) => { const n = i * 4 + j; return `<button id="r${n}" data-n="${n}" ${n > save.max && !save.done ? 'disabled' : ''}>${n > save.max && !save.done ? 'Noch zu' : l.name}</button>`; }).join('')}</div></section>`).join('');
  $('dlg').showModal();
}
$('rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('dlg').close(); start(+b.dataset.n); } });
$('close').onclick = () => $('dlg').close(); $('open').onclick = $('open2').onclick = rooms;
$('snd').onclick = () => { toggleSound(); $('snd').blur(); }; $('skip').onclick = () => { $('skip').blur(); next(); };
$('play').onclick = () => start(save.done ? 0 : save.cur);
$('end').addEventListener('close', () => { if (mode === 'end') { paint(0); setMode('menu'); } });
$('again').onclick = () => { save.deaths = 0; save.cur = 0; store(); mode = 'x'; $('end').close(); start(0); };

// ── Ablauf ──
function tick() {
  clock++; gamepad();
  if (blink > 0) blink--; else if (Math.random() < .004) blink = 9;
  cam += (aim() - cam) * .11;
  if (shake > 0) shake *= .86; squash *= .84;
  for (const q of parts) { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.a -= q.f; } parts = parts.filter(q => q.a > 0);
  puddles = puddles.filter(q => clock - q[2] < 300); // Wachsreste bleiben 5 Sekunden
  if (mode !== 'play' || $('dlg').open) return;
  if (s.dead || s.won) { after++; if (s.dead && after > 62) load(idx, false); else if (s.won && after > 46) next(); return; }
  const inp = input(); if (inp.l || inp.r || inp.j) wait = 0;
  const px = s.p.x, py = s.p.y; step(s, L, inp);
  for (const e of new Set(s.ev)) {
    SOUND[e]?.();
    if (e === 'thud' && !calm.matches) shake = 7;
    if (e === 'land') { squash = 1; puff(s.p.x + PW / 2, s.p.y + (s.m.g > 0 ? PH : 0), 4); }
    if (e === 'jump') { squash = -.8; }
    if (e === 'die') {
      save.deaths++; tries++; store(); hud();
      const pool = TAUNTS[s.why]; taunt = L.hint && tries >= 4 ? L.hint : pool[Math.random() * pool.length | 0];
      if (!calm.matches) shake = 9;
      const x = Math.max(8, Math.min(W - 8, px + PW / 2)), y = Math.min(H - 30, py + PH / 2);
      for (let i = 0; i < 16; i++) parts.push({ x, y, vx: (Math.random() - .5) * 8, vy: -Math.random() * 7 - 1, g: .38, a: 1, f: .018, r: 2.5 + Math.random() * 4, c: i % 4 ? WAX : FLAME });
      for (let i = 0; i < 6; i++) parts.push({ x, y: y - 10, vx: (Math.random() - .5) * .8, vy: -.8 - Math.random(), g: -.01, a: .7, f: .011, r: 6 + Math.random() * 7, c: C.solid });
      if (s.p.on >= 0 && !s.o[s.p.on].tw && s.m.g > 0 && L.o[s.p.on].id === '') { puddles.push([px + PW / 2, s.o[s.p.on].y, clock]); if (puddles.length > 30) puddles.shift(); }
    }
  }
}
function puff(x, y, n) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 3, vy: -Math.random() * s.m.g, g: 0, a: .6, f: .035, r: 2 + Math.random() * 3, c: WAX }); }

// ── Zeichnen ──
function size() {
  const d = Math.min(2.5, devicePixelRatio || 1), w = app.clientWidth, h = app.clientHeight; if (!w || !h) return;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const top = $('hud').hidden ? 0 : $('hud').offsetHeight, wide = w > h && h < 560, bot = getComputedStyle($('pads')).display === 'none' || wide ? 0 : $('pads').offsetHeight;
  const fit = Math.min(w / W, (h - top - bot) / H), zoom = fit < .62 && h > w; // Hochformat: näher ran, Kamera folgt
  const k = zoom ? Math.min(fit * 1.55, (h - top - bot - 50) / H) : fit;
  view = { k: k * d, x: zoom ? 0 : Math.round((w - W * k) / 2 * d), y: Math.round((top + (h - top - bot - H * k) * .5) * d), w: cv.width, h: cv.height, d, zoom, vw: w / k };
  cam = aim();
  back = null;
}
function aim() { return view.zoom ? Math.max(0, Math.min(W - view.vw, s.p.x + PW / 2 + s.p.face * 45 - view.vw / 2)) : 0; }
new ResizeObserver(size).observe(app);

// Hintergrund: Höhle mit fernen Bögen und Tropfsteinen, einmal pro Raum gerechnet
function backdrop() {
  const b = document.createElement('canvas'); b.width = Math.max(1, Math.round(W * view.k)); b.height = Math.max(1, Math.round(H * view.k));
  const q = b.getContext('2d'); q.scale(view.k, view.k);
  const g = q.createLinearGradient(0, 100, 0, 420); g.addColorStop(0, C.cave); g.addColorStop(1, C.far); q.fillStyle = g; q.fillRect(0, 0, W, H);
  let r = idx * 7919 + 13; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const [al, n, sc] of [[.2, 7, 1], [.32, 4, 1.5]]) {
    q.globalAlpha = al; q.fillStyle = C.cave;
    for (let i = 0; i < n; i++) { const x = (i + rnd() * .7) * W / n, w = (50 + rnd() * 50) * sc; q.beginPath(); q.moveTo(x, H); q.quadraticCurveTo(x + w * .34, 300, x + w * .1, 120); q.lineTo(x + w * .9, 120); q.quadraticCurveTo(x + w * .66, 300, x + w, H); q.fill(); }
  }
  q.globalAlpha = 1; const f = q.createLinearGradient(0, 455, 0, H); f.addColorStop(0, C.solid + '00'); f.addColorStop(1, C.solid); q.fillStyle = f; q.fillRect(0, 455, W, 90);
  const u = q.createLinearGradient(0, 0, 0, 60); u.addColorStop(0, C.solid); u.addColorStop(1, C.solid + '00'); q.fillStyle = u; q.fillRect(0, 0, W, 60);
  return b;
}
const px = v => Math.round(v * view.k) / view.k; // auf Gerätepixel, damit keine Fugen die Fallen verraten
function rect(x, y, w, h, e = 0) { const a = px(x - e), b = px(y - e); c.fillRect(a, b, px(x + w + e) - a, px(y + h + e) - b); }

function slab(o, d, e) { const h = d.h * T; rect(o.x, o.y, d.w * T, o.y + h > H - 1 ? h + 20 : h, e); }

function drawSpikes(o, d) {
  const n = d.w, w = T, h = d.h * T;
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(o.x + i * w + w / 2, d.dir === 'd' ? o.y : o.y + h); if (d.dir === 'd') c.scale(1, -1);
    c.fillStyle = C.solid; c.beginPath(); c.moveTo(-w / 2 + 1, 0); c.quadraticCurveTo(-4, -8, 0, -h + 2); c.quadraticCurveTo(4, -8, w / 2 - 1, 0); c.fill();
    c.fillStyle = WAX; c.beginPath(); c.moveTo(-3.2, -h + 13); c.lineTo(0, -h + 1); c.lineTo(3.2, -h + 13); c.quadraticCurveTo(0, -h + 10, -3.2, -h + 13); c.fill(); c.restore();
  }
}
function drawSaw(o, d) {
  const r = d.w * T / 2; c.save(); c.translate(o.x + r, o.y + r); c.rotate((o.x + r) / r + clock * (o.tw ? .1 : 0));
  c.fillStyle = WAX; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.lineTo(Math.cos(a) * (r + 2), Math.sin(a) * (r + 2)); c.quadraticCurveTo(Math.cos(a + .2) * r * .72, Math.sin(a + .2) * r * .72, Math.cos(a + .5) * r * .74, Math.sin(a + .5) * r * .74); } c.fill();
  c.fillStyle = C.solid; c.beginPath(); c.arc(0, 0, r * .5, 0, 7); c.fill(); c.fillStyle = WAX; c.beginPath(); c.arc(0, -r * .22, 3, 0, 7); c.arc(0, r * .22, 3, 0, 7); c.fill(); c.restore();
}
function arch(x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
function drawDoor(o, d, i) {
  const w = d.w * T, h = d.h * T, bite = s.bite === i && s.dead;
  c.fillStyle = C.solid; arch(o.x - 5, o.y - 5, w + 10, h + 5); c.fill();
  c.fillStyle = WAX; arch(o.x - 1, o.y - 1, w + 2, h + 1); c.fill();
  c.fillStyle = d.k === 'd' && s.won ? FLAME : C.rim; arch(o.x + 3, o.y + 3, w - 6, h - 3); c.fill();
  if (d.k === 'd' && s.won) return;
  c.fillStyle = C.solid; c.fillRect(o.x + w / 2 - 1, o.y + 4, 2, h - 4); c.fillRect(o.x + 3, o.y + h - 12, w - 6, 2);
  if (bite) {
    c.fillStyle = C.solid; arch(o.x + 3, o.y + 3, w - 6, h - 3); c.fill(); c.fillStyle = FLAME; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(o.x + w / 2 + q * 7, o.y + 16, 4, 3, q * .5, 0, 7); c.fill(); }
    c.fillStyle = WAX; for (let j = 0; j < 4; j++) { const x = o.x + 5 + j * 6.6; c.beginPath(); c.moveTo(x, o.y + 25); c.lineTo(x + 6, o.y + 25); c.lineTo(x + 3, o.y + 34); c.moveTo(x, o.y + h - 2); c.lineTo(x + 6, o.y + h - 2); c.lineTo(x + 3, o.y + h - 11); c.fill(); }
  } else { c.fillStyle = FLAME; c.beginPath(); c.arc(o.x + w / 2 + 7, o.y + h * .58, 2.6, 0, 7); c.fill(); }
  if (d.lock && !s.got) { const x = o.x + w / 2, y = o.y + h * .56; c.strokeStyle = WAX; c.lineWidth = 3; c.beginPath(); c.arc(x, y - 4, 6, Math.PI, 0); c.stroke(); c.fillStyle = FLAME; c.fillRect(x - 10, y - 4, 20, 16); c.fillStyle = C.solid; c.beginPath(); c.arc(x, y + 2, 2.6, 0, 7); c.fill(); c.fillRect(x - 1.2, y + 2, 2.4, 6); }
}
function drawKey(x, y) {
  c.save(); c.translate(x, y + Math.sin(clock * .08) * 2.5); c.rotate(-.5); c.strokeStyle = C.solid; c.lineCap = 'round';
  for (const [col, lw] of [[C.solid, 9], [WAX, 4]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(-7, 0, 5.5, 0, 7); c.moveTo(-1, 0); c.lineTo(14, 0); c.moveTo(13, 0); c.lineTo(13, 6); c.moveTo(8, 0); c.lineTo(8, 5); c.stroke(); } c.restore();
}
// Die Kerze. Ursprung = Mitte der Unterkante, 20 x 26 groß, Flamme darüber
function drawCandle(vx, face, inv, stretch, run, lookUp) {
  const sq = stretch * .16, bob = run ? Math.sin(clock * .55) : 0;
  c.save(); c.scale(1 + sq, 1 - sq);
  c.strokeStyle = C.solid; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -5); c.lineTo(-4 + bob * 4, -1.5); c.moveTo(4, -5); c.lineTo(4 - bob * 4, -1.5); c.stroke();
  c.save(); c.translate(0, -4 - Math.abs(bob)); c.rotate(vx * .018);
  c.fillStyle = C.solid; c.beginPath(); c.roundRect(-11.5, -22.5, 23, 24, 6); c.fill(); // Umriss
  c.fillStyle = WAX; c.beginPath(); c.roundRect(-9.5, -20.5, 19, 20, 4.5); c.fill();
  c.fillStyle = SHADE; c.beginPath(); c.moveTo(-9.5, -16); c.quadraticCurveTo(-5.5, -10, -6, 0); c.lineTo(-7, -.6); c.quadraticCurveTo(-9.5, -1, -9.5, -5); c.fill();
  c.beginPath(); c.roundRect(4.5, -20.5, 4, 8, 2); c.fill();
  c.fillStyle = '#2a0a16'; for (const e of [-1, 1]) { c.beginPath(); c.ellipse(face * 2 + e * 3.6, -10.5 - (lookUp ? 1.5 : 0), 1.7, blink ? .5 : 2.7, 0, 0, 7); c.fill(); }
  c.lineWidth = 2; c.beginPath(); c.moveTo(0, -21); c.lineTo(-vx * .3, -25); c.stroke();
  const f = calm.matches ? 0 : Math.sin(clock * .43) * 1.1 + Math.sin(clock * .91) * .7, lean = -vx * 1.9;
  for (const [col, k] of [[C.solid, 1.3], [inv ? '#3e8bff' : '#ff8a1f', 1], [inv ? '#cfe6ff' : FLAME, .62]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, -23 + (k > 1 ? 2 : 0)); c.bezierCurveTo(-8 * k, -26, -5 * k + lean * .4, -32 * (.75 + k * .25), lean * k, (-25 - 14 * k) - f); c.bezierCurveTo(5 * k + lean * .4, -32 * (.75 + k * .25), 8 * k, -26, 0, -23 + (k > 1 ? 2 : 0)); c.fill(); }
  c.restore(); c.restore();
}
// Der Teufel steckt in der Decke
function drawDevil(x, y, k, tx, ty, laugh) {
  const dx = tx - x, dy = ty - y, n = Math.hypot(dx, dy) || 1; lookX += (dx / n - lookX) * .12; lookY += (dy / n - lookY) * .12;
  c.save(); c.translate(x, y + (laugh && !calm.matches ? Math.sin(clock * .6) * 2.5 : 0)); c.scale(k, k);
  for (const e of [-1, 1]) {
    c.save(); c.scale(e, 1); c.fillStyle = C.cave; c.beginPath();
    if (laugh || blink > 4) { c.moveTo(22, 4); c.quadraticCurveTo(52, -26, 92, -12); c.quadraticCurveTo(56, -10, 22, 4); c.fill(); }
    else { c.moveTo(18, -4); c.quadraticCurveTo(58, -8, 94, -34); c.quadraticCurveTo(92, 26, 52, 26); c.quadraticCurveTo(24, 24, 18, -4); c.fill(); c.save(); c.clip(); c.fillStyle = C.solid; c.beginPath(); c.ellipse(56 + lookX * 15 * e, 4 + lookY * 9, 7, 15, 0, 0, 7); c.fill(); c.restore(); }
    c.restore();
  }
  if (laugh) { c.fillStyle = C.cave; c.beginPath(); c.moveTo(-74, 24); c.quadraticCurveTo(0, 50, 74, 24); c.quadraticCurveTo(46, 72, 0, 72); c.quadraticCurveTo(-46, 72, -74, 24); c.fill(); c.strokeStyle = C.solid; c.lineWidth = 3; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * 22, 28); c.lineTo(i * 19, 74); } c.moveTo(-70, 40); c.quadraticCurveTo(0, 66, 70, 40); c.stroke(); }
  c.restore();
}

function drawRoom() {
  const p = s.p, O = s.o, D = L.o, mid = p.x + PW / 2;
  back ||= backdrop();
  c.fillStyle = C.solid; c.setTransform(1, 0, 0, 1, 0, 0); c.fillRect(0, 0, view.w, view.h);
  const sx = shake > .4 ? (Math.random() - .5) * shake : 0, sy = shake > .4 ? (Math.random() - .5) * shake : 0;
  c.setTransform(view.k, 0, 0, view.k, view.x + Math.round((sx - cam) * view.k), view.y + Math.round(sy * view.k));
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  c.drawImage(back, 0, 0, W, H);
  // alles, was sich in Wänden verstecken kann, kommt vor den Wänden
  O.forEach((o, i) => { const d = D[i]; if (d.k === 'd' || d.k === 'f') drawDoor(o, d, i); });
  O.forEach((o, i) => { const d = D[i]; if (d.k === 's') drawSpikes(o, d); else if (d.k === 'w') drawSaw(o, d); else if (d.k === 'k' && !s.got) drawKey(o.x + 12, o.y + 12); });
  if (s.got && !s.won && !s.dead) drawKey(mid - p.face * 22, p.y - 12);
  const alive = !s.dead && !s.won;
  if (alive || (s.won && after < 16)) {
    const f = s.won ? 1 - after / 16 : 1; c.save(); c.translate(mid, s.m.g > 0 ? p.y + PH : p.y); c.scale(f, s.m.g * f);
    drawCandle(p.vx, p.face, s.m.inv, p.on < 0 ? Math.max(-1, Math.min(0, -Math.abs(p.vy) * .06)) + squash * .4 : squash, p.on >= 0 && Math.abs(p.vx) > .6, false); c.restore();
  }
  c.fillStyle = C.rim; O.forEach((o, i) => { if (D[i].k === 'b') slab(o, D[i], 3); });
  c.fillStyle = C.solid; O.forEach((o, i) => { if (D[i].k === 'b') slab(o, D[i], 0); });
  // Wachsreste früherer Versuche
  for (const [x, y, t] of puddles) { c.globalAlpha = Math.min(1, (300 - clock + t) / 30); c.fillStyle = WAX; c.beginPath(); c.ellipse(x, y, 11, 3.6, 0, Math.PI, 0); c.fill(); c.beginPath(); c.roundRect(x - 7, y - 1, 5, 9, 2.5); c.roundRect(x + 2, y - 1, 4, 6, 2); c.fill(); }
  c.globalAlpha = 1;
  if (s.m.dark && !s.won) {
    const r = s.dead ? Math.max(0, 118 - after * 14) : 118 + (calm.matches ? 0 : Math.sin(clock * .3) * 4), y = p.y + 4;
    c.fillStyle = C.solid; c.beginPath(); c.rect(0, 0, W, H); if (r > 0) hole(mid, y, r); c.fill('evenodd');
    if (r > 0) { c.globalAlpha = .45; c.beginPath(); hole(mid, y, r + .5); hole(mid, y, r * .76); c.fill('evenodd'); c.globalAlpha = 1; }
  }
  for (const q of parts) { c.globalAlpha = Math.min(1, q.a); c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); } c.globalAlpha = 1;
  const [ex, ey, ek] = L.eye || [view.zoom ? (cam + view.vw / 2) / T : 16, 2.6, .9]; drawDevil(ex * T, ey * T, ek, mid, p.y, s.dead);
  c.restore();
  if (wait || s.dead) { // Spruch neben den Augen, im Hochformat über dem Raum
    const low = L.eye && L.eye[1] > 6, room = view.zoom ? view.vw - 40 : low ? 370 : ex * T - 95 * ek - 40;
    c.fillStyle = WAX; c.textBaseline = 'middle'; c.textAlign = view.zoom || low ? 'center' : 'left';
    c.font = '600 34px "Grenze Gotisch", Georgia, serif'; const fs = Math.min(34, 34 * room / c.measureText(taunt).width); c.font = `600 ${fs}px "Grenze Gotisch", Georgia, serif`;
    if (view.zoom) c.fillText(taunt, cam + view.vw / 2, -8); else if (low) c.fillText(taunt, ex * T, ey * T + 100); else c.fillText(taunt, 24, ey * T);
  }
  if (s.won) { const o = O[D.findIndex(d => d.id === 'd')]; iris(o.x + 18, o.y + 30, 1 - Math.max(0, after - 12) / 30); }
  else if (s.t < 16 && tries === 0) iris(mid, p.y + 10, (s.t + 1) / 16);
}
function iris(x, y, f) { const r = Math.max(0, f) ** 2 * 1100; c.fillStyle = C.solid; c.beginPath(); c.rect(-2e3, -2e3, 5e3, 5e3); hole(x, y, r); c.fill('evenodd'); }
function hole(x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); c.closePath(); }

function drawMenu() {
  const w = view.w / view.d, h = view.h / view.d, d = view.d, tall = h > w; c.setTransform(d, 0, 0, d, 0, 0);
  const top = h * .33, floor = h * (tall ? .84 : .82), big = Math.min(w * (tall ? .0068 : .0072), h * .0098), cx = w * (tall ? .74 : .76);
  const g = c.createLinearGradient(0, top, 0, floor); g.addColorStop(0, C.cave); g.addColorStop(1, C.far); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = C.cave; for (const [x, k, a] of [[.1, .8, .35], [.36, .6, .3], [.55, 1, .4], [.9, .9, .35]]) { c.globalAlpha = a; const q = h * .3 * k; c.beginPath(); c.moveTo(w * x - q, floor); c.quadraticCurveTo(w * x - q * .2, h * .6, w * x - q * .5, top); c.lineTo(w * x + q * .5, top); c.quadraticCurveTo(w * x + q * .2, h * .6, w * x + q, floor); c.fill(); } c.globalAlpha = 1;
  const glow = c.createRadialGradient(cx, floor - big * 32, 0, cx, floor - big * 32, big * 62); glow.addColorStop(0, 'rgb(255 236 150 / .85)'); glow.addColorStop(1, 'rgb(255 236 150 / 0)'); c.fillStyle = glow; c.fillRect(0, 0, w, h);
  // Decke mit Tropfsteinen
  c.fillStyle = C.solid; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, top); const n = 9; for (let i = n; i > 0; i--) { const a = i / n * w, b = (i - 1) / n * w, q = [.02, .09, .03, .05, .015, .06, .03, .07, .02][i - 1] * h * .55; c.quadraticCurveTo(a - (a - b) * .38, top, (a + b) / 2, top + q); c.quadraticCurveTo(b + (a - b) * .38, top, b, top); } c.fill();
  c.fillStyle = C.rim; c.fillRect(0, floor - 3, w, 3); c.fillStyle = C.solid; c.fillRect(0, floor, w, h);
  c.save(); c.globalAlpha = .28; c.beginPath(); c.ellipse(cx - big * 9, floor + big * 1.6, big * 24, big * 2, 0, 0, 7); c.fillStyle = '#000'; c.fill(); c.restore();
  c.save(); c.translate(cx, floor); c.scale(big, big); drawCandle(calm.matches ? 0 : Math.sin(clock * .03) * .8, -1, 0, 0, false, true); c.restore();
  drawDevil(w * .5, top * .5, Math.min(w * .0042, top * .0125), cx, floor - big * 20, false);
}
function draw() { if (mode === 'menu') drawMenu(); else drawRoom(); }

let last = 0, acc = 0;
function frame(t) {
  acc += Math.min(100, t - last); last = t;
  while (acc >= 1000 / 60 - .5) { tick(); acc = Math.max(0, acc - 1000 / 60); }
  draw(); requestAnimationFrame(frame);
}
function boot(d) {
  if (d && d.play) { save = { ...save, ...d.save }; load(d.i); tries = d.tries; hud(); setMode('play'); }
  else { paint(0); $('play').textContent = save.cur && !save.done ? `Weiter in Raum ${(save.cur / 4 | 0) + 1}.${save.cur % 4 + 1}` : 'Spielen'; setMode('menu'); }
  requestAnimationFrame(t => { last = t; frame(t); });
}
window.claude?.hot?.snapshot?.(() => ({ play: mode === 'play', i: idx, tries, save }));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
}
