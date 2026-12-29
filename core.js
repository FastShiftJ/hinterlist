// Spiellogik ohne Grafik. Reiner Zustand + step(), damit sich jeder Raum automatisch prüfen lässt.
// Räume rechnen in Kacheln (L.w x 18, ohne Angabe 32 breit), die Physik in Pixeln (1 Kachel = 30 px, 60 Schritte pro Sekunde).
const T = 30, W = 960, H = 540, PW = 20, PH = 26;
const RUN = 4.2, GRAV = .62, JUMP = 10.4;

const block = (id, x, y, w, h) => ({ k: 'b', id, x, y, w, h });
const spike = (id, x, y, w = 1, dir = 'u') => ({ k: 's', id, x, y, w, h: 1, dir });
const saw = (id, x, y, r = .8) => ({ k: 'w', id, x: x - r, y: y - r, w: r * 2, h: r * 2 });
const door = (id, x, floor, o) => ({ k: 'd', id, x, y: floor - 1.8, w: 1.2, h: 1.8, ...o });
const fake = (id, x, floor) => ({ k: 'f', id, x, y: floor - 1.8, w: 1.2, h: 1.8 });
const key = (id, x, y) => ({ k: 'k', id, x: x - .4, y: y - .4, w: .8, h: .8 });

// Raumhülle: Decke bis top, Seitenwände, Bodenstücke ab floor
const hull = (top, floor, segs) => [
  block('', -2, -8, 36, top + 8), block('', -4, -8, 5, 34), block('', 31, -8, 5, 34),
  ...segs.map(([a, b]) => block('', a, floor, b - a, 26 - floor)),
];
const piece = (id, a, b, floor) => block(id, a, floor, b - a, 18 - floor);
const spring = (id, x, floor) => ({ k: 'j', id, x, y: floor - .5, w: 1.4, h: .5 });
const button = (id, x, floor) => ({ k: 'u', id, x, y: floor - .3, w: 1.2, h: .3 });

// Aktion: [id, dx, dy, dauer, verzögerung, kurve]. dx/dy zählen ab Startposition, null = bleibt.
// Auslöser: x/y = Bereich der Kerze, air/gnd, on = steht auf, need = anderer Auslöser war schon, key = Schlüssel genommen,
//           btn = drückt Knopf, hp = Boss hat höchstens so viele Leben
// Dauerbewegung lp: {m, dx, dy, n, p}. sin = hin und her, lin = durchlaufend, pis = Presse, arc = Pendel (R, A), rot = Kreis (R)
const drop = (id, delay = 0) => [id, null, 8, 26, delay, 'in'];
const pop = (id, delay = 0) => [id, 0, -1, 5, delay, 'out'];

const EASE = { lin: k => k, in: k => k * k, out: k => 1 - (1 - k) * (1 - k), io: k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k) };

function loopPos(d, t) {
  const l = d.lp, f = t / l.n + (l.p || 0), k = f - Math.floor(f);
  if (l.m === 'arc' || l.m === 'rot') {
    const a = l.m === 'rot' ? k * Math.PI * 2 * (l.d || 1) : l.A * Math.sin(k * Math.PI * 2);
    return [(d.x + Math.sin(a) * l.R) * T, (d.y + Math.cos(a) * l.R) * T];
  }
  const e = l.m === 'lin' ? k : l.m === 'pis' ? (k < .4 ? 0 : k < .48 ? ((k - .4) / .08) ** 2 : k < .66 ? 1 : 1 - EASE.io((k - .66) / .34)) : .5 - .5 * Math.cos(k * Math.PI * 2);
  return [(d.x + (l.dx || 0) * e) * T, (d.y + (l.dy || 0) * e) * T];
}

// cp = Nummer des Rücksetzpunkts, bei dem es weitergeht (0 = Anfang)
function newState(L, cp = 0) {
  const at = cp ? L.cp[cp - 1] : L.at || [L.start || 2.5, L.o.filter(o => o.k === 'b' && o.y > 6 && o.x <= 2 && o.x + o.w > 3)[0].y];
  return {
    t: 0, dead: 0, won: 0, ev: [], cp,
    p: { x: at[0] * T - PW / 2, y: at[1] * T - PH, vx: 0, vy: 0, on: -1, coy: 0, buf: 0, held: false, cut: true, face: 1 },
    m: { inv: 0, g: 1, spd: 1, dark: 0, flip: 0, ...L.mod },
    o: L.o.map(o => { const [x, y] = o.lp ? loopPos(o, 0) : [o.x * T, o.y * T]; return { x, y, tw: null }; }), got: false,
    f: L.t.map(() => 0), arm: L.t.map(() => true), q: [],
    wall: L.chase ? at[0] * T - 330 : null, sh: [],
    b: (L.boss || []).map(B => ({ x: B.x * T, y: (B.f - B.h) * T, st: 'wait', t: B.lag || -50, i: 0, hp: B.hp, x0: 0, x1: 0, face: -1 })),
  };
}
function cloneState(s) { // Objekte werden nie verändert, nur ersetzt, deshalb reichen flache Kopien
  return { ...s, ev: [], p: { ...s.p }, m: { ...s.m }, o: s.o.slice(), f: s.f.slice(), arm: s.arm.slice(), q: s.q.slice(), sh: s.sh.map(q => ({ ...q })), b: s.b.map(b => ({ ...b })) };
}

// inp: {l, r, j}
function step(s, L, inp) {
  if (s.dead || s.won) return;
  s.t++; s.ev.length = 0;
  const p = s.p, D = L.o, O = s.o, m = s.m, g = m.g;
  const hit = i => p.x < O[i].x + D[i].w * T - .01 && p.x + PW > O[i].x + .01 && p.y < O[i].y + D[i].h * T - .01 && p.y + PH > O[i].y + .01;
  const die = why => { if (!s.dead) { s.dead = s.t; s.why = why; s.ev.push('die'); } };

  // Auslöser
  const hp = s.b.reduce((n, b) => n + b.hp, 0);
  const cx = (p.x + PW / 2) / T, cy = (p.y + PH / 2) / T, onId = p.on >= 0 ? D[p.on].id : null;
  L.t.forEach((t, i) => {
    const ok = (!t.x || (cx >= t.x[0] && cx <= t.x[1])) && (!t.y || (cy >= t.y[0] && cy <= t.y[1])) && (!t.air || p.on < 0) && (!t.gnd || p.on >= 0)
      && (!t.on || t.on === onId) && (!t.key || s.got) && (!t.btn || hit(D.findIndex(o => o.id === t.btn))) && (t.hp === undefined || hp <= t.hp) && (!t.need || s.f[L.t.findIndex(q => q.n === t.need)] > 0);
    if (!ok) { if (t.re) s.arm[i] = true; return; }
    if (!s.arm[i]) return;
    // wiederholbare Auslöser warten, bis ihre alten Bewegungen durch sind
    if (t.re && s.q.some(q => q.i === i)) return;
    s.arm[i] = false; s.f[i] = s.t;
    for (const a of t.do) s.q.push({ i, at: s.t + (Array.isArray(a) ? a[4] || 0 : 0), a });
  });
  if (s.q.length) {
    const due = s.q.filter(q => q.at <= s.t);
    if (due.length) {
      s.q = s.q.filter(q => q.at > s.t);
      for (const { a } of due) {
        if (!Array.isArray(a)) { Object.assign(m, a); s.ev.push('rule'); continue; }
        const i = D.findIndex(o => o.id === a[0]), o = O[i], d = D[i];
        O[i] = { x: o.x, y: o.y, tw: { x0: o.x, y0: o.y, x1: a[1] === null ? o.x : (d.x + a[1]) * T, y1: a[2] === null ? o.y : (d.y + a[2]) * T, t0: s.t, n: Math.max(1, a[3]), e: a[5] || 'lin' } };
        s.ev.push(d.k === 'b' ? 'rumble' : d.k === 's' ? 'spike' : d.k === 'w' ? 'saw' : 'move');
      }
    }
  }

  // Bewegliches
  for (let i = 0; i < O.length; i++) {
    const tw = O[i].tw, lp = !tw && D[i].lp; if (!tw && !lp) continue;
    let nx, ny, end = false;
    if (lp) [nx, ny] = loopPos(D[i], s.t);
    else {
      const k = Math.min(1, (s.t - tw.t0) / tw.n), e = EASE[tw.e](k);
      nx = tw.x0 + (tw.x1 - tw.x0) * e; ny = tw.y0 + (tw.y1 - tw.y0) * e; end = k >= 1;
      if (end && D[i].k === 'b' && tw.e === 'in') s.ev.push('thud');
    }
    const dx = nx - O[i].x, dy = ny - O[i].y, o = O[i] = { x: nx, y: ny, tw: end ? null : tw };
    if (D[i].k !== 'b') continue;
    if (p.on === i && dy * g < 3) { p.x += dx; p.y += dy; }
    else if (hit(i)) {
      if (Math.abs(dy) >= Math.abs(dx)) p.y = dy > 0 ? o.y + D[i].h * T : o.y - PH;
      else p.x = dx > 0 ? o.x + D[i].w * T : o.x - PW;
    }
    for (let j = 0; j < O.length; j++) if (j !== i && D[j].k === 'b' && hit(j)) {
      const ox = Math.min(p.x + PW - O[j].x, O[j].x + D[j].w * T - p.x), oy = Math.min(p.y + PH - O[j].y, O[j].y + D[j].h * T - p.y);
      if (p.on === i && dy * g > 0 && oy < 6) { p.y = g > 0 ? O[j].y - PH : O[j].y + D[j].h * T; p.on = j; continue; } // Nachbar trägt noch
      if (Math.abs(dx) + Math.abs(dy) > 0 && Math.min(ox, oy) > .5) {
        if (ox < 7 && Math.abs(dy) > 0) p.x += p.x + PW / 2 < O[j].x + D[j].w * T / 2 ? -ox : ox; // knapp daneben: rausschieben
        else return die('crush');
      }
    }
  }

  // Steuerung
  const dir = ((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * (m.inv ? -1 : 1), max = RUN * m.spd;
  if (dir) { p.face = dir; p.vx += (dir * max - p.vx) * .32; } else { p.vx *= .62; if (Math.abs(p.vx) < .1) p.vx = 0; }
  if (inp.j && !p.held) p.buf = 7; else if (p.buf) p.buf--;
  p.held = !!inp.j;
  p.coy = p.on >= 0 ? 6 : Math.max(0, p.coy - 1);
  if (p.buf && p.coy) {
    p.buf = 0; p.coy = 0; p.cut = false;
    if (m.flip) { m.g = -g; p.vy = -2 * g; } else p.vy = -JUMP * g;
    s.ev.push('jump');
  }
  if (!inp.j && !p.cut && p.vy * g < -4.2) { p.vy = -4.2 * g; p.cut = true; }
  p.vy += GRAV * m.g; p.vy = Math.max(-16, Math.min(16, p.vy)); if (p.vy * m.g > 13) p.vy = 13 * m.g;

  const vx = p.vx; p.x += vx;
  for (let i = 0; i < O.length; i++) if (D[i].k === 'b' && hit(i)) {
    const sunk = m.g > 0 ? p.y + PH - O[i].y : O[i].y + D[i].h * T - p.y;
    if (sunk < 8 && p.vy * m.g >= 0) { p.y -= sunk * m.g; continue; } // kleine Kante hochsteigen
    p.x = vx > 0 ? O[i].x - PW : O[i].x + D[i].w * T; p.vx = 0;
  }
  const was = p.on, fall = p.vy; p.on = -1; p.y += p.vy;
  for (let i = 0; i < O.length; i++) if (D[i].k === 'b' && hit(i)) {
    const down = p.vy > 0; p.y = down ? O[i].y - PH : O[i].y + D[i].h * T;
    if (down === m.g > 0) p.on = i;
    p.vy = 0;
  }
  if (p.on >= 0 && was < 0 && Math.abs(fall) > 3) s.ev.push('land');

  // Berührungen
  for (let i = 0; i < O.length; i++) {
    const d = D[i], o = O[i]; if (d.k === 'b') continue;
    const w = d.w * T, h = d.h * T;
    if (d.k === 'w') {
      const r = w / 2 - 3, x = o.x + w / 2, y = o.y + h / 2;
      const nx = Math.max(p.x, Math.min(x, p.x + PW)), ny = Math.max(p.y, Math.min(y, p.y + PH));
      if ((x - nx) ** 2 + (y - ny) ** 2 < r * r) return die('saw');
    } else if (d.k === 's') {
      const a = o.x + 7, b = o.x + w - 7, c = o.y + (d.dir === 'u' ? 9 : 0), e = o.y + h - (d.dir === 'd' ? 9 : 0);
      if (p.x + 3 < b && p.x + PW - 3 > a && p.y < e && p.y + PH > c) return die('spike');
    } else if (d.k === 'j') {
      if (p.vy >= 0 && m.g > 0 && hit(i)) { p.vy = -14.2; p.on = -1; p.coy = 0; p.cut = true; s.ev.push('spring'); }
    } else if (d.k === 'u') {
      // Knopf: wirkt nur über Auslöser
    } else if (d.k === 'k') {
      if (!s.got && hit(i)) { s.got = true; s.ev.push('key'); }
    } else {
      const inside = p.x + PW - 6 > o.x && p.x + 6 < o.x + w && p.y + PH > o.y + 14 && p.y < o.y + h;
      if (inside && d.k === 'f') { s.bite = i; return die('bite'); }
      if (inside && (!d.lock || s.got)) { s.won = s.t; s.ev.push('win'); return; }
    }
  }
  if (p.y > H + 20 || p.y < -60) return die('fall');

  // Rücksetzpunkte
  if (L.cp && s.cp < L.cp.length && p.on >= 0 && p.x + PW / 2 > L.cp[s.cp][0] * T) { s.cp++; s.ev.push('save'); }
  // Das Maul, das von links nachrückt. Es lässt sich nie weit abhängen.
  if (s.wall !== null && !s.f[L.t.findIndex(t => t.n === 'stop')]) {
    s.wall = Math.max(s.wall + L.chase * T, p.x - 410);
    if (p.x + 4 < s.wall) return die('maw');
  }
  // Geschosse
  for (const q of s.sh) {
    q.x += q.vx; q.y += q.vy; q.vy += q.g || 0; q.n--;
    const nx = Math.max(p.x, Math.min(q.x, p.x + PW)), ny = Math.max(p.y, Math.min(q.y, p.y + PH));
    if ((q.x - nx) ** 2 + (q.y - ny) ** 2 < (q.r - 2) ** 2) return die('shot');
  }
  if (s.sh.length) s.sh = s.sh.filter(q => q.n > 0 && q.y < q.end && q.x > T && q.x < (L.w || 32) * T - T);
  for (let i = 0; i < s.b.length; i++) { const why = bossStep(s, L, L.boss[i], s.b[i]); if (why) return die(why); }
}

// ── Bosse ── Ablauf: warten, Angriff (aus B.seq), benommen (nur dann verwundbar: auf den Kopf springen), wieder warten
function bossStep(s, L, B, b) {
  const p = s.p, w = B.w * T, h = B.h * T, floor = B.f * T, top = floor - h, lo = T + 2, hi = (L.w || 32) * T - T - w - 2;
  const lost = B.hp - b.hp, m = (B.m || 1) * (1 + lost * .07), px = Math.max(lo, Math.min(hi, p.x + PW / 2 - w / 2));
  const go = st => { b.st = st; b.t = 0; }, wave = () => { for (const d of [-1, 1]) s.sh.push({ x: b.x + w / 2 + d * w * .4, y: floor - 11, vx: d * 4.6, vy: 0, r: 11, n: 170, end: 999, k: 'wave' }); };
  const land = () => { b.y = top; s.ev.push('slam'); if (B.shock && lost >= B.shock - 1) wave(); go('daze'); };
  if (b.st === 'dead') { b.t++; b.y += b.t * .25; return; }
  b.t++; const t = b.t;
  switch (b.st) {
    case 'wait': b.y = top; b.face = p.x + PW / 2 < b.x + w / 2 ? -1 : 1;
      if (t > (B.rest || 34) / m) { const q = Array.isArray(B.seq[0]) ? B.seq[Math.min(lost, B.seq.length - 1)] : B.seq; go(q[b.i++ % q.length]); b.x0 = b.x; } break;
    case 'daze': if (t > (B.daze || 84) / m) go('wait'); break;
    case 'hurt': if (t > 46) go('wait'); break;
    case 'hop': { const a = 28 / m, n = 48 / m; if (t < a) { b.x1 = px; break; } const k = Math.min(1, (t - a) / n); b.x = b.x0 + (b.x1 - b.x0) * k; b.y = top - 4 * (B.jump || 130) * k * (1 - k); if (k >= 1) land(); break; }
    case 'roll': if (t < 34 / m) break; b.x += b.face * 5.6 * m; if (b.x <= lo || b.x >= hi) { b.x = Math.max(lo, Math.min(hi, b.x)); s.ev.push('slam'); go('daze'); } break;
    case 'emerge': { const c = 46 / m, d = c + 26 / m; if (t < 16) b.y = top + (h + 14) * t / 16; else if (t < c) { b.y = top + h + 14; b.x += Math.max(-9, Math.min(9, px - b.x)); } else if (t < d) { b.x1 = 1; } else { b.x1 = 0; const k = Math.min(1, (t - d) / 6); b.y = top + (h + 14) * (1 - k); if (k >= 1) land(); } break; }
    case 'drop': { const up = (B.c || 5) * T + 4, a = 24, c = a + 56 / m, d = c + 13; if (t <= a) b.y = top + (up - top) * EASE.io(t / a); else if (t < c) b.x += Math.max(-3.9 * m, Math.min(3.9 * m, px - b.x)); else if (t >= d) { const k = Math.min(1, (t - d) / 12); b.y = up + (top - up) * k * k; if (k >= 1) land(); } break; }
    case 'shoot': { const gap = Math.round(24 / m); if (t >= 26 && (t - 26) % gap === 0) { const i = (t - 26) / gap, high = B.high && i % 2; s.sh.push({ x: b.x + w / 2, y: high ? floor - 74 : floor - 14, vx: b.face * 5.2 * m, vy: 0, r: 10, n: 240, end: 999, k: 'fire' }); s.ev.push('fire'); if (i >= (B.shots || 3) - 1) go('daze'); } break; }
    case 'rain': if (t >= 20 && (t - 20) % 20 === 0) { s.sh.push({ x: p.x + PW / 2 + p.vx * 6, y: (B.c || 5) * T + 8, vx: 0, vy: .4, g: .17, r: 10, n: 240, end: floor - 4, k: 'fire' }); s.ev.push('fire'); if (t >= 100) go('daze'); } break;
  }
  const over = p.x + PW - 4 > b.x + 5 && p.x + 4 < b.x + w - 5 && p.y + PH > b.y + 4 && p.y < b.y + h - 4 && b.y < floor - 12;
  if (!over || b.st === 'hurt') return;
  if (b.st === 'daze') {
    if (p.vy > 0 && p.y + PH < b.y + h * .5 + 8) {
      b.hp--; p.vy = -10.5; p.cut = true; p.on = -1; p.coy = 0; go(b.hp ? 'hurt' : 'dead'); if (s.b.every(q => !q.hp)) s.sh = []; s.ev.push(b.hp ? 'hit' : 'bossdead');
    }
    return;
  }
  return 'boss';
}
