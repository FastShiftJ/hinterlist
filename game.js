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
  maw: ['Schluck.', 'Zu langsam für mich.', 'Nachschlag, bitte.'], shot: ['Verbrannt. Als Kerze.', 'Ducken geht nicht. Springen schon.'],
  boss: ['Umgerannt.', 'Erst wenn er Sterne sieht.', 'Die Stacheln waren ein Hinweis.', 'Der Nächste, bitte.'],
};

// ── Spielstand ──
// Früher gab es 20 Räume. Alte Stände (ohne v) werden auf die neuen Nummern umgerechnet.
const moved = i => i + Math.floor(i / 9);
const migrate = q => q.v === 2 ? q : { ...q, v: 2, max: q.done ? 22 : moved(q.max || 0), cur: q.done ? 22 : moved(q.cur || 0), done: false, cp: 0 };
let save = { v: 2, max: 0, cur: 0, cp: 0, deaths: 0, snd: true, done: false };
try { const q = JSON.parse(localStorage.getItem('hinterlist') || 'null'); if (q) Object.assign(save, migrate(q)); } catch {}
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
  spring: () => tone(200, 900, .22, .14), save: () => { tone(660, 670, .1, .1, 'sine'); tone(990, 1000, .18, .1, 'sine', .08); }, fire: () => hiss(1400, .22, .16),
  slam: () => { tone(90, 32, .28, .45, 'sine'); hiss(260, .22, .45); }, hit: () => { tone(700, 180, .18, .16, 'square'); hiss(900, .12, .2); },
  bossdead: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, f * .8, .2, .16, 'sawtooth', i * .13)); hiss(500, .7, .5); },
  win: () => [523, 659, 784].forEach((f, i) => tone(f, f, .16, .12, 'triangle', i * .09)),
};

// ── Zustand der Anzeige ──
let mode = 'menu', idx = 0, L = LEVELS[0], C = CHAPTERS[0], s = newState(L);
let after = 0, tries = 0, wait = 0, shake = 0, squash = 0, blink = 0, taunt = '', parts = [], puddles = [], back = null, clock = 0;
let cam = 0, lookX = 0, lookY = 0, view = { k: 1, x: 0, y: 0, w: 1, h: 1, d: 1 };
let cp = 0, LW = W;
const keysDown = new Set(), pad = { l: 0, r: 0, j: 0 }, padIn = { l: 0, r: 0, j: 0 };

function paint(ch) { C = CHAPTERS[ch]; const st = document.documentElement.style; st.setProperty('--solid', C.solid); st.setProperty('--cave', C.cave); st.setProperty('--rim', C.rim); back = null; }
function load(i, fresh = true, from = 0) {
  idx = i; L = LEVELS[i]; LW = (L.w || 32) * T; if (fresh) cp = from; s = newState(L, cp); after = 0; parts = []; squash = 0; shake = 0;
  if (fresh) { tries = 0; puddles = []; wait = 1; taunt = L.say; paint(i / 10 | 0); }
  size(); save.cur = i; save.cp = cp; save.max = Math.max(save.max, i); store(); hud();
}
function hud() {
  $('room').textContent = `${idx + 1} ${L.name}`; $('deaths').textContent = save.deaths;
  $('deathword').textContent = save.deaths === 1 ? 'Tod' : 'Tode'; $('skip').hidden = tries < 10; $('snd').textContent = save.snd ? 'Ton an' : 'Ton aus'; $('snd').setAttribute('aria-pressed', save.snd);
}
function setMode(m) { mode = m; app.classList.toggle('menu', m === 'menu'); $('menu').hidden = m !== 'menu'; $('hud').hidden = m === 'menu'; size(); }
function start(i, from = 0) { wake(); load(i, true, from); setMode('play'); document.activeElement?.blur?.(); }
function next() {
  if (idx + 1 < LEVELS.length) return load(idx + 1);
  save.done = true; store(); mode = 'end';
  $('endtext').textContent = save.deaths ? `Hundert Level, zehn Bosse und ${save.deaths === 1 ? 'ein Tod' : save.deaths + ' Tode'}. Der Teufel hat jeden davon gezählt.` : 'Hundert Level und kein einziger Tod. Der Teufel verlangt eine Revanche.';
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
  $('rooms').innerHTML = CHAPTERS.map((ch, i) => `<section style="--c:${ch.cave};--s:${ch.solid}"><h3>${ch.name}</h3><div>${LEVELS.slice(i * 10, i * 10 + 10).map((l, j) => { const n = i * 10 + j, shut = n > save.max && !save.done; return `<button id="r${n}" data-n="${n}" ${shut ? 'disabled' : ''} ${n === save.cur ? 'class="now"' : ''} aria-label="Level ${n + 1}${shut ? ', noch zu' : ' ' + l.name}"><b>${n + 1}</b><span>${shut ? (j === 9 ? 'Boss' : 'Noch zu') : l.name}</span></button>`; }).join('')}</div></section>`).join('');
  $('dlg').showModal(); $('r' + save.cur)?.scrollIntoView({ block: 'center' });
}
$('rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('dlg').close(); start(+b.dataset.n); } });
$('close').onclick = () => $('dlg').close(); $('open').onclick = $('open2').onclick = rooms;
$('snd').onclick = () => { toggleSound(); $('snd').blur(); }; $('skip').onclick = () => { $('skip').blur(); next(); };
$('play').onclick = () => save.done ? start(0) : start(save.cur, save.cp || 0);
$('redo').onclick = () => { $('redo').blur(); if (!s.won) load(idx, false); };
$('end').addEventListener('close', () => { if (mode === 'end') { paint(0); setMode('menu'); } });
$('again').onclick = () => { save.deaths = 0; save.cur = 0; store(); mode = 'x'; $('end').close(); start(0); };

// ── Ablauf ──
function tick() {
  clock++; gamepad();
  if (blink > 0) blink--; else if (Math.random() < .004) blink = 9;
  cam += (aim() - cam) * .09;
  if (shake > 0) shake *= .86; squash *= .84;
  for (const q of parts) { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.a -= q.f; } parts = parts.filter(q => q.a > 0);
  puddles = puddles.filter(q => clock - q[2] < 300); // Wachsreste bleiben 5 Sekunden
  if (mode !== 'play' || $('dlg').open) return;
  if (s.dead || s.won) { after++; if (s.dead && after > 62) load(idx, false); else if (s.won && after > 46) next(); return; }
  const inp = input(); if (inp.l || inp.r || inp.j) wait = 0;
  const px = s.p.x, py = s.p.y; step(s, L, inp);
  for (const e of new Set(s.ev)) {
    SOUND[e]?.();
    if ((e === 'thud' || e === 'slam') && !calm.matches) shake = e === 'slam' ? 11 : 7;
    if (e === 'save') { cp = s.cp; save.cp = cp; store(); const [x, y] = L.cp[cp - 1]; for (let i = 0; i < 12; i++) parts.push({ x: x * T, y: y * T - 44, vx: (Math.random() - .5) * 4, vy: -Math.random() * 4, g: .1, a: 1, f: .03, r: 2 + Math.random() * 3, c: FLAME }); }
    if (e === 'hit' || e === 'bossdead') { if (!calm.matches) shake = 12; for (let i = 0; i < (e === 'hit' ? 14 : 40); i++) parts.push({ x: s.p.x + PW / 2 + (Math.random() - .5) * 60, y: s.p.y + PH + Math.random() * 20, vx: (Math.random() - .5) * 11, vy: -Math.random() * 9, g: .35, a: 1.2, f: .018, r: 3 + Math.random() * 6, c: i % 3 ? C.solid : FLAME }); }
    if (e === 'spring') squash = -1.4;
    if (e === 'land') { squash = 1; puff(s.p.x + PW / 2, s.p.y + (s.m.g > 0 ? PH : 0), 4); }
    if (e === 'jump') { squash = -.8; }
    if (e === 'die') {
      save.deaths++; tries++; store(); hud();
      const pool = TAUNTS[s.why]; taunt = L.hint && tries >= 4 ? L.hint : pool[Math.random() * pool.length | 0];
      if (!calm.matches) shake = 9;
      const x = Math.max(8, Math.min(LW - 8, px + PW / 2)), y = Math.min(H - 30, py + PH / 2);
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
  const fit = Math.min(w / W, (h - top - bot) / H), zoom = fit < .62 && h > w; // Hochformat: näher ran
  const k = zoom ? Math.min(fit * 1.55, (h - top - bot - 50) / H) : fit, vw = w / k;
  view = { k: k * d, x: LW < vw ? Math.round((w - LW * k) / 2 * d) : 0, y: Math.round((top + (h - top - bot - H * k) * .5) * d), w: cv.width, h: cv.height, d, zoom, vw: Math.min(vw, LW) };
  cam = aim();
  back = null;
}
function aim() { return Math.max(0, Math.min(LW - view.vw, s.p.x + PW / 2 + s.p.face * view.vw * .08 - view.vw * (L.chase ? .5 : .46))); }
new ResizeObserver(size).observe(app);

// Hintergrund: Höhle mit fernen Bögen und Tropfsteinen, einmal pro Raum gerechnet
function backdrop() {
  const b = document.createElement('canvas'); b.width = Math.max(1, Math.round(W * view.k)); b.height = Math.max(1, Math.round(H * view.k));
  const q = b.getContext('2d'); q.scale(view.k, view.k);
  const g = q.createLinearGradient(0, 100, 0, 420); g.addColorStop(0, C.cave); g.addColorStop(1, C.far); q.fillStyle = g; q.fillRect(0, 0, W, H);
  let r = idx * 7919 + 13; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const [al, n, sc] of [[.2, 7, 1], [.32, 4, 1.5]]) {
    q.globalAlpha = al; q.fillStyle = C.cave;
    for (let i = 0; i < n; i++) { const x0 = (i + rnd() * .7) * W / n, w = (50 + rnd() * 50) * sc; for (const x of [x0, x0 - W]) { q.beginPath(); q.moveTo(x, H); q.quadraticCurveTo(x + w * .34, 300, x + w * .1, 120); q.lineTo(x + w * .9, 120); q.quadraticCurveTo(x + w * .66, 300, x + w, H); q.fill(); } }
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

function chain(x0, y0, x1, y1) { c.strokeStyle = C.solid; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([2, 9]); c.strokeStyle = C.rim; c.lineWidth = 3; c.stroke(); c.setLineDash([]); }
function drawFire(x, y, r, vx = 0, vy = 0) {
  const n = Math.hypot(vx, vy) || 1, f = calm.matches ? 0 : Math.sin(clock * .7 + x * .1) * 2;
  c.save(); c.translate(x, y); c.rotate(Math.atan2(vy, vx || .001)); const t = n > 1 ? 1.5 : .3;
  for (const [col, k] of [[C.solid, 1.28], ['#ff8a1f', 1], [FLAME, .6]]) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * k, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(-r * k, r * k, -r * k - r * t - f, 0); c.quadraticCurveTo(-r * k, -r * k, 0, -r * k); c.fill(); }
  c.restore();
}
function drawSpring(o, d) {
  const x = o.x, y = o.y, w = d.w * T, h = d.h * T, b = y + h; c.strokeStyle = C.solid; c.lineWidth = 3.5; c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(x + (i % 2 ? w - 9 : 9), b - i * (h - 5) / 4); c.stroke();
  c.fillStyle = C.solid; c.beginPath(); c.roundRect(x - 2, y - 3, w + 4, 10, 5); c.fill(); c.fillStyle = FLAME; c.beginPath(); c.roundRect(x, y - 1, w, 5, 2.5); c.fill();
}
function drawLantern([x, y], on) {
  x *= T; y *= T; c.fillStyle = C.solid; c.fillRect(x - 2.5, y - 46, 5, 46); c.beginPath(); c.roundRect(x - 9, y - 5, 18, 5, 2); c.fill(); c.beginPath(); c.roundRect(x - 11, y - 66, 22, 26, 5); c.fill(); c.beginPath(); c.moveTo(x - 13, y - 64); c.lineTo(x, y - 76); c.lineTo(x + 13, y - 64); c.fill();
  c.fillStyle = on ? FLAME : C.rim; c.beginPath(); c.roundRect(x - 7, y - 61, 14, 17, 3); c.fill();
  if (on) { c.globalAlpha = .22; c.beginPath(); c.arc(x, y - 52, 34 + Math.sin(clock * .1) * 2, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = '#ff8a1f'; c.beginPath(); c.moveTo(x, y - 60); c.quadraticCurveTo(x + 7, y - 48, x, y - 46); c.quadraticCurveTo(x - 7, y - 48, x, y - 60); c.fill(); }
}

// ── Bosse zeichnen ── Stacheln auf dem Kopf = gefährlich, Sterne = draufspringen
function bossEyes(w, y, k, b, dizzy, face) {
  for (const e of [-1, 1]) {
    c.save(); c.translate(e * w * .22 + face * w * .06, y); c.scale(k, k);
    if (dizzy) { c.strokeStyle = C.cave; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, -6); c.lineTo(6, 6); c.moveTo(6, -6); c.lineTo(-6, 6); c.stroke(); }
    else { c.scale(e, 1); c.fillStyle = b.st === 'wait' ? C.cave : FLAME; c.beginPath(); c.moveTo(-9, -2); c.quadraticCurveTo(4, -5, 13, -12); c.quadraticCurveTo(13, 9, 1, 9); c.quadraticCurveTo(-8, 8, -9, -2); c.fill(); c.fillStyle = C.solid; c.beginPath(); c.ellipse(2 + face * e * 3, 1, 2.4, 5, 0, 0, 7); c.fill(); }
    c.restore();
  }
}
function crown(w, h, up, curve) { // Stacheln entlang der Oberkante
  if (up <= 0) return; const n = Math.max(3, Math.round(w / 17)); for (let i = 0; i < n; i++) { const f = (i + .5) / n * 2 - 1, x = f * w * .42, y = -h + curve * f * f + 3, a = f * .5; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = C.solid; c.beginPath(); c.moveTo(-9, 2); c.lineTo(0, -19 * up); c.lineTo(9, 2); c.fill(); c.fillStyle = WAX; c.beginPath(); c.moveTo(-4, -8 * up); c.lineTo(0, -17 * up); c.lineTo(4, -8 * up); c.fill(); c.restore(); }
}
function grin(w, y, k, open) { c.fillStyle = C.cave; c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + 9 * k, w, y); c.quadraticCurveTo(w * .6, y + (14 + open * 12) * k, 0, y + (14 + open * 12) * k); c.quadraticCurveTo(-w * .6, y + (14 + open * 12) * k, -w, y); c.fill(); c.strokeStyle = C.solid; c.lineWidth = 2.5; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * w * .33, y); c.lineTo(i * w * .3, y + 30 * k); } c.stroke(); }
function drawBoss(b, B) {
  const w = B.w * T, h = B.h * T, dizzy = b.st === 'daze', dead = b.st === 'dead', prep = (b.st === 'hop' && b.t < 26) || (b.st === 'roll' && b.t < 30) || (b.st === 'shoot' && b.t < 24) || (b.st === 'drop' && b.t > 70 && b.y < B.f * T - h - 60);
  const squat = b.st === 'hop' && b.t < 26 ? Math.min(1, b.t / 14) * .2 : dizzy ? Math.max(0, .24 - b.t * .02) : b.st === 'hurt' ? .3 * Math.max(0, 1 - b.t / 20) : Math.sin(clock * .08) * .02;
  const jig = prep && !calm.matches ? Math.sin(clock * 1.5) * 2.5 : 0, up = dizzy || b.st === 'hurt' || dead ? Math.max(0, 1 - b.t / 6) * (dizzy ? 1 : 0) : 1, f = b.face;
  if (b.st === 'hurt' && b.t % 8 < 4) c.globalAlpha = .45;
  c.save(); c.translate(b.x + w / 2 + jig, b.y + h); if (dead) c.rotate(b.t * .02); c.scale(1 + squat, 1 - squat);
  const body = path => { c.lineJoin = 'round'; c.beginPath(); path(); c.strokeStyle = C.rim; c.lineWidth = 7; c.stroke(); c.fillStyle = C.solid; c.fill(); };
  const eyeOff = dizzy || dead || b.st === 'hurt';
  if (B.look === 'ball') {
    const r = h / 2, a = b.st === 'roll' && b.t > 30 ? b.x / r : 0; c.translate(0, -r); c.save(); c.rotate(a);
    if (up > 0) for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.fillStyle = C.solid; c.beginPath(); c.moveTo(-9, -r + 4); c.lineTo(0, -r - 13 * up); c.lineTo(9, -r + 4); c.fill(); c.fillStyle = WAX; c.beginPath(); c.moveTo(-3.6, -r - 4 * up); c.lineTo(0, -r - 12 * up); c.lineTo(3.6, -r - 4 * up); c.fill(); c.restore(); }
    body(() => c.arc(0, 0, r - 2, 0, 7)); bossEyes(w, -4, 1, b, eyeOff, f); grin(17, 9, .7, dizzy ? .6 : 0); c.restore();
  } else if (B.look === 'door') {
    crown(w, h, up, 12); body(() => { c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h + w / 2); c.arc(0, -h + w / 2, w / 2, Math.PI, 0); c.lineTo(w / 2, 0); c.closePath(); });
    c.strokeStyle = WAX; c.lineWidth = 4; c.beginPath(); c.moveTo(-w / 2 + 7, 0); c.lineTo(-w / 2 + 7, -h + w / 2); c.arc(0, -h + w / 2, w / 2 - 7, Math.PI, 0); c.lineTo(w / 2 - 7, 0); c.stroke(); bossEyes(w, -h * .62, 1, b, eyeOff, f); grin(17, -h * .4, .95, dizzy ? .7 : .2);
  } else if (B.look === 'hammer') {
    crown(w, h, up, 0); body(() => c.roundRect(-w / 2, -h, w, h * .72, 12)); body(() => c.roundRect(-w / 2 - 5, -h * .34, w + 10, h * .34, 5)); c.fillStyle = C.rim; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * w * .22, -h * .16, 3.5, 0, 7); c.fill(); } bossEyes(w, -h * .66, 1.05, b, eyeOff, f); grin(19, -h * .53, .5, 0);
  } else if (B.look === 'tall') {
    crown(w, h, up, 14); for (const k of [0, 1, 2]) body(() => c.roundRect(-w / 2 + (2 - k) * -3 + 4, -h * (k + 1) / 3 - 2, w - 8 + (2 - k) * 6, h / 3 + 8, 16)); c.fillStyle = C.rim; for (const k of [0, 1]) { c.beginPath(); c.roundRect(-w * .26, -h * (k + .6) / 3, w * .52, 6, 3); c.fill(); } bossEyes(w, -h * .84, 1, b, eyeOff, f); grin(16, -h * .75, .6, dizzy ? .6 : 0);
  } else if (B.look === 'devil') {
    for (const e of [-1, 1]) { c.fillStyle = C.solid; c.beginPath(); c.moveTo(e * w * .22, -h + 8); c.quadraticCurveTo(e * w * .5, -h - 8, e * w * .46, -h - 42); c.quadraticCurveTo(e * w * .62, -h - 6, e * w * .44, -h + 24); c.fill(); c.fillStyle = WAX; c.beginPath(); c.moveTo(e * w * .43, -h - 16); c.lineTo(e * w * .46, -h - 42); c.lineTo(e * w * .53, -h - 14); c.fill(); }
    crown(w * .5, h, up, 4); body(() => { c.moveTo(-w / 2, 0); c.quadraticCurveTo(-w * .56, -h, -w * .2, -h); c.lineTo(w * .2, -h); c.quadraticCurveTo(w * .56, -h, w / 2, 0); for (let i = 4; i > 0; i--) c.quadraticCurveTo(-w / 2 + (i - .5) * w / 4, -11, -w / 2 + (i - 1) * w / 4, 0); });
    bossEyes(w, -h * .66, 1.5, b, eyeOff, f); grin(32, -h * .42, 1, dizzy ? 0 : .3);
  } else { // toad, shade
    crown(w, h, up, 16); body(() => { c.moveTo(-w / 2, 0); c.bezierCurveTo(-w * .56, -h * .8, -w * .34, -h, 0, -h); c.bezierCurveTo(w * .34, -h, w * .56, -h * .8, w / 2, 0); if (B.look === 'shade') for (let i = 5; i > 0; i--) c.quadraticCurveTo(-w / 2 + (i - .5) * w / 5, -12 - Math.sin(clock * .15 + i) * 4, -w / 2 + (i - 1) * w / 5, 0); else c.closePath(); }); bossEyes(w, -h * .6, 1.15, b, eyeOff, f); grin(26, -h * .38, .8, dizzy ? .5 : 0);
  }
  c.restore(); c.globalAlpha = 1;
  if (dizzy) for (let i = 0; i < 4; i++) { const a = clock * .09 + i * Math.PI / 2, x = b.x + w / 2 + Math.cos(a) * w * .5, y = b.y - 20 + Math.sin(a) * 7; c.fillStyle = C.solid; star(x, y, 10); c.fillStyle = FLAME; star(x, y, 7); }
}
function star(x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
// Das Maul der Verfolgungsjagden: Wand aus Teufel mit Zähnen an der Vorderkante
function drawMaw(stuck) {
  const x = s.wall, chew = stuck || calm.matches ? 0 : Math.sin(clock * .22) * 9; if (x < cam - 60) return;
  c.fillStyle = C.solid; c.fillRect(cam - 20, 0, x - cam - 16, H);
  c.fillStyle = C.rim; c.beginPath(); c.moveTo(x - 40, 0); for (let i = 0; i <= 12; i++) c.quadraticCurveTo(x - 14, i * 45 + 22, x - 38, i * 45 + 45); c.lineTo(x - 60, H); c.lineTo(x - 60, 0); c.fill();
  for (let i = 0; i < 11; i++) { const y = i * 50 + (i % 2 ? chew : -chew), q = i % 2 ? 0 : 10; c.fillStyle = C.solid; c.beginPath(); c.moveTo(x - 46, y - 5); c.quadraticCurveTo(x - 10, y + 8, x + 5 - q, y + 25); c.quadraticCurveTo(x - 10, y + 42, x - 46, y + 55); c.fill(); c.fillStyle = WAX; c.beginPath(); c.moveTo(x - 42, y + 2); c.quadraticCurveTo(x - 12, y + 12, x - q, y + 25); c.quadraticCurveTo(x - 14, y + 33, x - 42, y + 46); c.fill(); c.fillStyle = SHADE; c.beginPath(); c.moveTo(x - 42, y + 32); c.quadraticCurveTo(x - 18, y + 32, x - q, y + 25); c.quadraticCurveTo(x - 14, y + 35, x - 42, y + 46); c.fill(); }
  c.save(); c.translate(x - 138, 150); bossEyes(170, 0, 3, { st: 'wait' }, stuck || s.dead, 1); c.restore();
}

function drawRoom() {
  const p = s.p, O = s.o, D = L.o, mid = p.x + PW / 2, big = LW > W * 1.3, L0 = cam - 70, R0 = cam + view.vw + 70;
  const seen = []; O.forEach((o, i) => { if (o.x < R0 && o.x + D[i].w * T > L0) seen.push(i); });
  back ||= backdrop();
  c.fillStyle = C.solid; c.setTransform(1, 0, 0, 1, 0, 0); c.fillRect(0, 0, view.w, view.h);
  const sx = shake > .4 ? (Math.random() - .5) * shake : 0, sy = shake > .4 ? (Math.random() - .5) * shake : 0;
  c.setTransform(view.k, 0, 0, view.k, view.x + Math.round((sx - cam) * view.k), view.y + Math.round(sy * view.k));
  c.save(); c.beginPath(); c.rect(0, 0, LW, H); c.clip();
  // Hintergrund zieht langsamer mit als der Raum
  for (let x = cam - (cam * .45) % W; x < cam + view.vw; x += W) c.drawImage(back, px(x), 0, W + 1 / view.k, H);
  (L.cp || []).forEach((q, i) => drawLantern(q, s.cp > i));
  // alles, was sich in Wänden verstecken kann, kommt vor den Wänden
  for (const i of seen) if (D[i].k === 'd' || D[i].k === 'f') drawDoor(O[i], D[i], i);
  for (const i of seen) {
    const o = O[i], d = D[i];
    if (d.k === 'w') {
      const r = d.w * T / 2, lp = d.lp;
      if (lp?.R && lp.m === 'arc') chain(d.x * T + r, d.y * T - 40, o.x + r, o.y + r); else if (lp?.R) chain(d.x * T + r, d.y * T + r, o.x + r, o.y + r);
      if (d.fire) drawFire(o.x + r, o.y + r, r, lp.dx, 0); else if (lp?.m === 'rot') drawFire(o.x + r, o.y + r, r); else drawSaw(o, d);
    } else if (d.k === 's') drawSpikes(o, d);
    else if (d.k === 'j') drawSpring(o, d);
    else if (d.k === 'u') { const on = p.x < o.x + 36 && p.x + PW > o.x && Math.abs(p.y + PH - o.y - 9) < 12; c.fillStyle = C.solid; c.beginPath(); c.roundRect(o.x - 4, o.y + 4, 44, 8, 3); c.fill(); c.fillStyle = FLAME; c.beginPath(); c.roundRect(o.x + 3, o.y + (on ? 1 : -4), 30, on ? 4 : 9, 3); c.fill(); }
    else if (d.k === 'k' && !s.got) drawKey(o.x + 12, o.y + 12);
  }
  s.b.forEach((b, i) => { if (b.st !== 'dead' || b.t < 90) drawBoss(b, L.boss[i]); });
  if (s.got && !s.won && !s.dead) drawKey(mid - p.face * 22, p.y - 12);
  const alive = !s.dead && !s.won;
  if (alive || (s.won && after < 16)) {
    const f = s.won ? 1 - after / 16 : 1; c.save(); c.translate(mid, s.m.g > 0 ? p.y + PH : p.y); c.scale(f, s.m.g * f);
    drawCandle(p.vx, p.face, s.m.inv, p.on < 0 ? Math.max(-1, Math.min(0, -Math.abs(p.vy) * .06)) + squash * .4 : squash, p.on >= 0 && Math.abs(p.vx) > .6, false); c.restore();
  }
  c.fillStyle = C.rim; for (const i of seen) if (D[i].k === 'b') slab(O[i], D[i], 3);
  c.fillStyle = C.solid; for (const i of seen) if (D[i].k === 'b') slab(O[i], D[i], 0);
  for (const q of s.sh) drawFire(q.x, q.y, q.r, q.k === 'wave' ? .5 : q.vx, q.k === 'wave' ? -.5 : q.vy);
  // Beben über einem Boss, der gleich aus dem Boden kommt
  s.b.forEach((b, i) => { if (b.st === 'emerge' && b.x1) { const w = L.boss[i].w * T, y = L.boss[i].f * T; c.fillStyle = C.solid; for (let j = 0; j < 6; j++) { const h = 6 + Math.abs(Math.sin(clock * .5 + j * 1.7)) * 13; c.beginPath(); c.moveTo(b.x + j * w / 6 - 3, y + 1); c.lineTo(b.x + (j + .5) * w / 6, y - h); c.lineTo(b.x + (j + 1) * w / 6 + 3, y + 1); c.fill(); } } });
  // Wachsreste früherer Versuche
  for (const [x, y, t] of puddles) { c.globalAlpha = Math.min(1, (300 - clock + t) / 30); c.fillStyle = WAX; c.beginPath(); c.ellipse(x, y, 11, 3.6, 0, Math.PI, 0); c.fill(); c.beginPath(); c.roundRect(x - 7, y - 1, 5, 9, 2.5); c.roundRect(x + 2, y - 1, 4, 6, 2); c.fill(); }
  c.globalAlpha = 1;
  if (s.m.dark && !s.won) {
    const r = s.dead ? Math.max(0, 118 - after * 14) : 118 + (calm.matches ? 0 : Math.sin(clock * .3) * 4), y = p.y + 4;
    c.fillStyle = C.solid; c.beginPath(); c.rect(cam - 20, 0, view.vw + 40, H); if (r > 0) hole(mid, y, r); c.fill('evenodd');
    if (r > 0) { c.globalAlpha = .45; c.beginPath(); hole(mid, y, r + .5); hole(mid, y, r * .76); c.fill('evenodd'); c.globalAlpha = 1; }
    // Bossaugen, Geschosse und Sterne leuchten auch im Dunkeln
    s.b.forEach((b, i) => { const B = L.boss[i]; if (b.y > B.f * T - 24 || b.st === 'dead') return; c.save(); c.translate(b.x + B.w * T / 2, b.y + B.h * T * .4); bossEyes(B.w * T, 0, 1.15, b, b.st === 'daze' || b.st === 'hurt', b.face); c.restore(); if (b.st === 'daze') for (let j = 0; j < 4; j++) { const a = clock * .09 + j * Math.PI / 2; c.fillStyle = FLAME; star(b.x + B.w * T / 2 + Math.cos(a) * B.w * 15, b.y - 20 + Math.sin(a) * 7, 7); } });
    for (const q of s.sh) drawFire(q.x, q.y, q.r, q.vx, q.vy);
    (L.cp || []).forEach((q, i) => { if (s.cp <= i) { c.fillStyle = FLAME; c.beginPath(); c.arc(q[0] * T, q[1] * T - 52, 3, 0, 7); c.fill(); } });
  }
  if (s.wall !== null) drawMaw(s.f[L.t.findIndex(t => t.n === 'stop')] > 0);
  for (const q of parts) { c.globalAlpha = Math.min(1, q.a); c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); } c.globalAlpha = 1;
  // Der Teufel schaut zu, außer er spielt gerade selbst mit
  const absent = s.wall !== null || L.boss?.[0].look === 'devil', side = L.boss && !view.zoom ? cam + view.vw - 130 : 0;
  const [ex, ey, ek] = L.eye || [side ? side / T : view.zoom || big ? (cam + view.vw / 2) / T : 16, big ? 1.45 : 2.6, big ? .56 : .9]; if (!absent) drawDevil(ex * T, ey * T, ek, mid, p.y, s.dead);
  if (L.boss) { // Leben des Bosses als kleine Flammen
    const all = L.boss.reduce((n, q) => n + q.hp, 0), left = s.b.reduce((n, b) => n + b.hp, 0), x0 = cam + (view.zoom ? view.vw / 2 - all * 13 : 24);
    for (let i = 0; i < all; i++) { const x = x0 + i * 26 + 10, y = view.zoom ? 128 : 116; c.fillStyle = i < left ? FLAME : C.rim; c.beginPath(); c.moveTo(x, y - 12); c.bezierCurveTo(x + 13, y + 2, x + 8, y + 13, x, y + 13); c.bezierCurveTo(x - 8, y + 13, x - 13, y + 2, x, y - 12); c.fill(); }
  }
  c.restore();
  if (wait || s.dead || (L.boss && s.t < 200)) { // Spruch neben den Augen, im Hochformat über dem Raum
    const low = L.eye && L.eye[1] > 6, room = view.zoom ? view.vw - 40 : low ? 370 : absent ? 700 : ex * T - cam - 95 * ek - 40;
    c.fillStyle = WAX; c.textBaseline = 'middle'; c.textAlign = view.zoom || low ? 'center' : 'left';
    c.font = '600 34px "Grenze Gotisch", Georgia, serif'; const fs = Math.min(34, 34 * room / c.measureText(taunt).width); c.font = `600 ${fs}px "Grenze Gotisch", Georgia, serif`;
    if (view.zoom) c.fillText(taunt, cam + view.vw / 2, -8); else if (low) c.fillText(taunt, ex * T, ey * T + 100); else c.fillText(taunt, cam + 24, ey * T);
  }
  if (s.won) { const o = O[D.findIndex(d => d.id === 'd')]; iris(o.x + 18, o.y + 30, 1 - Math.max(0, after - 12) / 30); }
  else if (s.t < 16 && tries === 0) iris(mid, p.y + 10, (s.t + 1) / 16);
}
function iris(x, y, f) { const r = Math.max(0, f) ** 2 * 1500; c.fillStyle = C.solid; c.beginPath(); c.rect(cam - 2e3, -2e3, 6e3, 5e3); hole(x, y, r); c.fill('evenodd'); }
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
  if (d && d.play) { const old = d.save?.v !== 2; save = { ...save, ...migrate(d.save || {}) }; load(old ? moved(d.i) : d.i, true, d.cp || 0); tries = d.tries; hud(); setMode('play'); }
  else { paint(0); $('play').textContent = save.cur && !save.done ? `Weiter mit Level ${save.cur + 1}` : 'Spielen'; setMode('menu'); }
  requestAnimationFrame(t => { last = t; frame(t); });
}
window.claude?.hot?.snapshot?.(() => ({ play: mode === 'play', i: idx, cp, tries, save }));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
}
