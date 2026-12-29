// Spiellogik ohne Grafik. Reiner Zustand + step(), damit sich jeder Raum automatisch prüfen lässt.
// Räume rechnen in Kacheln (32 x 18), die Physik in Pixeln (1 Kachel = 30 px, 60 Schritte pro Sekunde).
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

// Aktion: [id, dx, dy, dauer, verzögerung, kurve]. dx/dy zählen ab Startposition, null = bleibt.
// Auslöser: x/y = Bereich der Kerze, air/gnd, on = steht auf, need = anderer Auslöser war schon, key = Schlüssel genommen
const drop = (id, delay = 0) => [id, null, 8, 26, delay, 'in'];
const pop = (id, delay = 0) => [id, 0, -1, 5, delay, 'out'];

const CHAPTERS = [
  { name: 'Der Boden', solid: '#3a0c1c', cave: '#ff6b4a', far: '#ff9a63', rim: '#7a1d2c' },
  { name: 'Die Stacheln', solid: '#0f3436', cave: '#79d2c1', far: '#b4ead2', rim: '#1f6361' },
  { name: 'Die Decke', solid: '#2c1a52', cave: '#b8a2ff', far: '#dcc6ff', rim: '#5839a0' },
  { name: 'Die Regeln', solid: '#4b2203', cave: '#ffc13b', far: '#ffe07a', rim: '#8e4a0c' },
  { name: 'Die Tür', solid: '#1b0a12', cave: '#f0355b', far: '#ff7a78', rim: '#6d1530' },
];

const LEVELS = [
  // ── Der Boden ─────────────────────────────
  { name: 'Geradeaus', say: 'Einfach nach rechts.', o: [
      ...hull(6, 12, [[0, 14], [18, 25], [27, 32]]), piece('a', 14, 18, 12), piece('b', 25, 27, 12), door('d', 28.6, 12)],
    t: [{ x: [13.4, 32], do: [drop('a')] }, { x: [24.3, 32], do: [drop('b')] }] },
  { name: 'Nur ein Loch', say: 'Ein Loch. Mehr nicht.', o: [
      ...hull(6, 12, [[0, 10], [16, 19], [22, 32]]), piece('a', 10, 13, 12), block('b', 13, 19, 3, 6), piece('c', 19, 22, 12), door('d', 28.6, 12)],
    t: [{ x: [9, 32], do: [drop('a'), ['b', 0, -7, 14, 0, 'out']] }, { x: [18, 32], do: [drop('c')] }] },
  { name: 'Morsche Dielen', say: 'Nicht stehen bleiben.', o: [
      ...hull(6, 12, [[0, 8], [24, 32]]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => piece('p' + i, 8 + i * 2, 10 + i * 2, 12)),
      spike('s', 26, 12), door('d', 28.6, 12)],
    t: [...[0, 1, 2, 3, 4, 5, 6].map(i => ({ on: 'p' + i, do: [drop('p' + i, 16)] })),
      { x: [18.5, 32], do: [drop('p7')] }, { x: [24.2, 32], do: [pop('s')] }] },
  { name: 'Die Fähre', say: 'Warten kann sich lohnen.', o: [
      ...hull(6, 12, [[0, 20], [28, 32]]), piece('a', 20, 25, 12), piece('m', 25, 28, 12), door('d', 29.2, 12)],
    t: [{ n: 'a', x: [18.5, 32], do: [drop('a')] },
      { x: [17, 19.9], need: 'a', re: 1, do: [['m', -5, 0, 50, 30, 'io']] },
      { on: 'm', re: 1, do: [['m', 0, 0, 60, 8, 'io']] },
      { on: 'm', x: [23.6, 32], do: [drop('m')] }] },

  // ── Die Stacheln ─────────────────────────
  { name: 'Hüpf doch', say: 'Den siehst du ja.', o: [
      ...hull(6, 12, [[0, 32]]), spike('s', 14, 11), spike('z', 24, 12), door('d', 28.6, 12)],
    t: [{ n: 'j', x: [11, 14.5], air: 1, do: [['s', 3, 0, 10, 6, 'out']] }, { n: 'g', x: [9, 17], gnd: 1, need: 'j', do: [] },
      { x: [15, 18.5], air: 1, need: 'g', do: [['s', 6, 0, 10, 6, 'out']] }, { x: [22.4, 32], do: [pop('z')] }] },
  { name: 'Hinter dir', say: 'Schau dich nicht um.', o: [
      ...hull(6, 12, [[0, 32]]), ...Array.from({ length: 27 }, (_, i) => spike('w' + i, i + 1, 12)),
      spike('', 12, 11), block('', 18, 11, 2, 1), spike('q', 24, 12), door('d', 28.6, 12)],
    t: [{ x: [4.5, 32], do: Array.from({ length: 27 }, (_, i) => pop('w' + i, 14 + i * 6.6 | 0)) }, { x: [22, 32], do: [pop('q')] }] },
  { name: 'Von oben', say: 'Hoch hinaus?', o: [
      ...hull(7, 12, [[0, 32]]), spike('', 10, 11), spike('', 15, 11), spike('', 21, 11),
      spike('a', 11.3, 6, 1, 'd'), spike('b', 14, 6, 1, 'd'), spike('c', 22.3, 6, 1, 'd'), spike('e', 25.5, 12), door('d', 28.6, 12)],
    t: [{ x: [8.5, 12], air: 1, do: [['a', 0, 7, 20, 0, 'in']] }, { x: [12.9, 32], do: [['b', 0, 7, 16, 0, 'in']] },
      { x: [19, 23], air: 1, do: [['c', 0, 7, 20, 0, 'in']] }, { x: [24, 32], do: [pop('e')] }] },
  { name: 'Sägewerk', say: 'Es kommt was ins Rollen.', o: [
      ...hull(6, 12, [[0, 32]]), saw('a', 34, 11.2), saw('b', 23.5, 4.8), door('d', 28.6, 12)],
    t: [{ x: [7, 32], do: [['a', -38, 0, 130, 0, 'lin'], ['a', 0, 0, 105, 140, 'lin']] },
      { x: [21, 32], do: [['b', 0, 6.4, 13, 0, 'in'], ['b', -27, 6.4, 100, 22, 'lin']] }] },

  // ── Die Decke ────────────────────────────
  { name: 'Kopf einziehen', say: 'Die Decke hält. Bestimmt.', o: [
      ...hull(5, 12, [[0, 32]]), block('a', 13, -2, 3, 7), block('b', 20, 3, 3, 2), door('d', 28.6, 12)],
    t: [{ x: [12.4, 32], do: [['a', 0, 7, 11, 0, 'in'], ['a', 0, 0, 40, 60, 'io']] },
      { x: [19.4, 32], do: [['b', 0, 7, 10, 0, 'in']] }, { on: 'b', re: 1, do: [['b', 0, 0, 12, 32, 'in'], ['b', 0, 7, 10, 130, 'in']] }] },
  { name: 'Aufzug', say: 'Aussteigen nicht vergessen.', eye: [24.4, 11.6, .8], o: [
      ...hull(3, 14, [[0, 13]]), block('l', 13, 14, 3, 12), block('', 18, 8, 7, 18), block('', 27, 8, 5, 18), block('a', 25, 8, 2, 10),
      spike('s', 22, 8), door('d', 29, 8)],
    t: [{ on: 'l', re: 1, do: [['l', 0, -10.6, 58, 6, 'lin'], ['l', 0, 0, 50, 110, 'io']] },
      { x: [20, 32], y: [0, 8], do: [pop('s')] }, { x: [24, 32], y: [0, 8], do: [drop('a')] }] },
  { name: 'Es wird eng', say: 'Tief durchatmen.', o: [
      ...hull(5, 12, [[0, 11], [13, 32]]), block('c', 1, -7, 30, 12), block('s', 19, 12, 2, 2), door('d', 28.6, 12)],
    t: [{ x: [5, 32], do: [['c', 0, 6.4, 235, 0, 'lin']] }, { x: [16.8, 32], do: [['s', 0, -2, 10, 0, 'out']] }] },
  { name: 'Eine helfende Kiste', say: 'Ich helf dir hoch.', o: [
      ...hull(5, 12, [[0, 32]]), block('', 20, 8, 2, 4), block('b', 16, 3, 2, 2), spike('s', 23, 12, 2), door('d', 28.6, 12)],
    t: [{ x: [15.2, 19.9], do: [['b', 0, 7, 11, 0, 'in']] },
      { on: 'b', re: 1, do: [['b', 0, 0, 13, 45, 'in'], ['b', 0, 7, 11, 130, 'in']] }, { x: [21, 32], do: [['s', 0, -1, 5, 0, 'out']] }] },

  // ── Die Regeln ───────────────────────────
  { name: 'Rechts ist links', say: 'Blaue Flamme? Umdenken.', o: [
      ...hull(6, 12, [[0, 5], [8, 14], [16, 21], [24, 32]]), piece('a', 5, 8, 12), spike('s', 26.4, 12), door('d', 28.8, 12)],
    t: [{ x: [9.5, 32], do: [{ inv: 1 }, drop('a', 4)] }, { x: [18, 32], do: [{ inv: 0 }] }, { x: [24.6, 32], do: [{ inv: 1 }, pop('s')] }] },
  { name: 'Kopfüber', say: 'Springen war gestern.', mod: { flip: 1 }, eye: [25, 2.6, .9], o: [
      block('', -4, -8, 5, 34), block('', 31, -8, 5, 34), block('', 0, -8, 16, 13), block('', 19, -8, 13, 13), block('c', 16, -1, 3, 6),
      ...[[0, 8], [14, 17], [26, 32]].map(([a, b]) => block('', a, 13, b - a, 13)), piece('q', 17, 20, 13), spike('s', 24, 4, 1, 'd'), door('d', 29, 13)],
    t: [{ x: [14.4, 32], do: [['c', 0, -7, 18, 0, 'in']] }, { x: [15.6, 32], do: [drop('q')] }, { x: [20.6, 32], do: [['s', 0, 1, 5, 0, 'out']] }] },
  { name: 'Zu viel Schwung', say: 'Heute mal schneller.', o: [
      ...hull(6, 12, [[0, 11], [16, 20], [22, 32]]), spike('', 18.5, 11), spike('s', 26, 12), door('d', 28.8, 12)],
    t: [{ x: [6, 32], do: [{ spd: 1.8 }] }, { x: [16, 32], gnd: 1, do: [{ spd: .62 }] }, { x: [22, 32], gnd: 1, do: [{ spd: 1.8 }, pop('s', 4)] }] },
  { name: 'Licht aus', say: 'Merk dir alles gut.', o: [
      ...hull(6, 12, [[0, 24], [26, 32]]), spike('', 9, 11), spike('a', 15, 11), spike('b', 21, 11), door('d', 28.8, 12)],
    t: [{ x: [5.5, 32], do: [{ dark: 1 }, ['a', -1.8, 0, 20, 20, 'io'], ['b', -2.6, 0, 20, 20, 'io']] }] },

  // ── Die Tür ──────────────────────────────
  { name: 'Komm doch her', say: 'Die Tür wartet auf dich.', o: [
      ...hull(6, 12, [[0, 11], [14, 32]]), piece('a', 11, 14, 12), spike('s', 16, 12), door('d', 28.6, 12)],
    t: [{ n: 'r', x: [25.3, 32], do: [['d', 0, 3, 10, 0, 'in'], ['d', -26, 3, 1, 14, 'lin'], ['d', -26, 0, 10, 18, 'out']] },
      { x: [0, 17], need: 'r', do: [drop('a')] },
      { n: 'l', x: [0, 6.8], need: 'r', do: [['d', -26, 3, 9, 0, 'in'], ['d', -9.6, 3, 1, 12, 'lin'], ['d', -9.6, 0, 10, 16, 'out']] },
      { x: [13.4, 32], need: 'l', do: [pop('s')] }] },
  { name: 'Drei Türen', say: 'Such dir eine aus.', hint: 'Woher kamst du eigentlich?', start: 4.2, o: [
      ...hull(6, 12, [[0, 32]]), door('d', 1.5, 12, { plain: 1 }), fake('f', 12, 12), fake('g', 19.5, 12), fake('h', 28.6, 12)], t: [] },
  { name: 'Der Schlüssel', say: 'Abgeschlossen. So ein Pech.', o: [
      ...hull(5, 12, [[0, 23], [27, 32]]), piece('a', 23, 27, 12), block('', 10, 10.5, 2, 1.5), block('p', 14, 9, 4, .8),
      key('k', 16.5, 8), spike('s', 19.5, 12), door('d', 28.8, 12, { lock: 1 })],
    t: [{ n: 'k', x: [13.4, 18], y: [0, 9.2], do: [['k', 5.3, 2.6, 24, 0, 'io'], ['p', 0, 3.4, 16, 14, 'in']] },
      { x: [18, 32], need: 'k', do: [pop('s')] }, { key: 1, do: [drop('a')] }] },
  { name: 'Das letzte Wort', say: 'Fast geschafft. Fast.', eye: [16, 2.1, .72], o: [
      ...hull(4, 9, [[0, 10], [13, 24]]), piece('a', 10, 13, 9), block('e', 24, 9, 7, 17), spike('s', 17, 9), saw('w', -3, 8.2), door('d', 28.6, 9)],
    t: [{ x: [9.2, 32], do: [drop('a')] }, { x: [14, 32], do: [['w', 40, 0, 125, 0, 'lin']] },
      { n: 'e', x: [21.5, 32], do: [['e', 0, 6, 22, 0, 'in'], ['d', 0, 6, 22, 0, 'in']] },
      { n: 'u', x: [24.4, 32], y: [9.6, 18], need: 'e', do: [['d', 0, 9, 9, 0, 'in'], ['d', -24.8, 3, 1, 14, 'lin'], ['d', -24.8, 0, 10, 60, 'out'], ['e', 0, -4.6, 95, 30, 'lin']] },
      { x: [0, 19.6], need: 'u', do: [pop('s')] }] },
];

const EASE = { lin: k => k, in: k => k * k, out: k => 1 - (1 - k) * (1 - k), io: k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k) };

function newState(L) {
  const floor = L.o.filter(o => o.k === 'b' && o.y > 6 && o.x <= 2 && o.x + o.w > 3)[0];
  return {
    t: 0, dead: 0, won: 0, ev: [],
    p: { x: (L.start || 2.5) * T - PW / 2, y: floor.y * T - PH, vx: 0, vy: 0, on: -1, coy: 0, buf: 0, held: false, cut: true, face: 1 },
    m: { inv: 0, g: 1, spd: 1, dark: 0, flip: 0, ...L.mod },
    o: L.o.map(o => ({ x: o.x * T, y: o.y * T, tw: null })), got: false,
    f: L.t.map(() => 0), arm: L.t.map(() => true), q: [],
  };
}
function cloneState(s) {
  return { t: s.t, dead: s.dead, won: s.won, ev: [], got: s.got, p: { ...s.p }, m: { ...s.m }, f: s.f.slice(), arm: s.arm.slice(), q: s.q.slice(),
    o: s.o.map(o => ({ x: o.x, y: o.y, tw: o.tw })) };
}

// inp: {l, r, j}
function step(s, L, inp) {
  if (s.dead || s.won) return;
  s.t++; s.ev.length = 0;
  const p = s.p, D = L.o, O = s.o, m = s.m, g = m.g;
  const hit = i => p.x < O[i].x + D[i].w * T - .01 && p.x + PW > O[i].x + .01 && p.y < O[i].y + D[i].h * T - .01 && p.y + PH > O[i].y + .01;
  const die = why => { if (!s.dead) { s.dead = s.t; s.why = why; s.ev.push('die'); } };

  // Auslöser
  const cx = (p.x + PW / 2) / T, cy = (p.y + PH / 2) / T, onId = p.on >= 0 ? D[p.on].id : null;
  L.t.forEach((t, i) => {
    const ok = (!t.x || (cx >= t.x[0] && cx <= t.x[1])) && (!t.y || (cy >= t.y[0] && cy <= t.y[1])) && (!t.air || p.on < 0) && (!t.gnd || p.on >= 0)
      && (!t.on || t.on === onId) && (!t.key || s.got) && (!t.need || s.f[L.t.findIndex(q => q.n === t.need)] > 0);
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
        o.tw = { x0: o.x, y0: o.y, x1: a[1] === null ? o.x : (d.x + a[1]) * T, y1: a[2] === null ? o.y : (d.y + a[2]) * T, t0: s.t, n: Math.max(1, a[3]), e: a[5] || 'lin' };
        s.ev.push(d.k === 'b' ? 'rumble' : d.k === 's' ? 'spike' : d.k === 'w' ? 'saw' : 'move');
      }
    }
  }

  // Bewegliches
  for (let i = 0; i < O.length; i++) {
    const o = O[i], tw = o.tw; if (!tw) continue;
    const k = Math.min(1, (s.t - tw.t0) / tw.n), e = EASE[tw.e](k);
    const nx = tw.x0 + (tw.x1 - tw.x0) * e, ny = tw.y0 + (tw.y1 - tw.y0) * e, dx = nx - o.x, dy = ny - o.y;
    o.x = nx; o.y = ny;
    if (k >= 1) { o.tw = null; if (D[i].k === 'b' && tw.e === 'in') s.ev.push('thud'); }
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
  p.vy += GRAV * m.g; p.vy = Math.max(-13, Math.min(13, p.vy));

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
    } else if (d.k === 'k') {
      if (!s.got && hit(i)) { s.got = true; s.ev.push('key'); }
    } else {
      const inside = p.x + PW - 6 > o.x && p.x + 6 < o.x + w && p.y + PH > o.y + 14 && p.y < o.y + h;
      if (inside && d.k === 'f') { s.bite = i; return die('bite'); }
      if (inside && (!d.lock || s.got)) { s.won = s.t; s.ev.push('win'); return; }
    }
  }
  if (p.y > H + 20 || p.y < -60) die('fall');
}
if (typeof module !== 'undefined') module.exports = { LEVELS, CHAPTERS, newState, cloneState, step, T, PW, PH };
