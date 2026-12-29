const CHAPTERS = [
  { name: 'Falsche Böden', solid: '#3a0c1c', cave: '#ff6b4a', far: '#ff9a63', rim: '#7a1d2c' },
  { name: 'Neue Regeln', solid: '#0f3436', cave: '#79d2c1', far: '#b4ead2', rim: '#1f6361' },
  { name: 'Lügende Türen', solid: '#2c1a52', cave: '#b8a2ff', far: '#dcc6ff', rim: '#5839a0' },
  { name: 'Die Werkstatt', solid: '#4b2203', cave: '#ffc13b', far: '#ffe07a', rim: '#8e4a0c' },
  { name: 'Die Flucht', solid: '#1b0a12', cave: '#f0355b', far: '#ff7a78', rim: '#6d1530' },
  { name: 'Federn und Feuer', solid: '#4a0f35', cave: '#ff9ec7', far: '#ffd0de', rim: '#8a2563' },
  { name: 'Kopfstand', solid: '#0e2a5c', cave: '#6fc3ff', far: '#b5e6ff', rim: '#24549c' },
  { name: 'Finsternis', solid: '#14141a', cave: '#cfc6b4', far: '#ece4d2', rim: '#4a4650' },
  { name: 'Verkehrte Welt', solid: '#2d3305', cave: '#d3dc4a', far: '#eef08c', rim: '#66701a' },
  { name: 'Ganz unten', solid: '#1b0206', cave: '#ff2a1f', far: '#ff8a1c', rim: '#7d0a10' },
];

// Die ersten 20 Räume sind von Hand gebaut, ein Bildschirm groß.
const ROOMS = [
  // ── Boden ─────────────────────────────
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
  { name: 'Kellertür', say: 'Ganz einfach. Fast.', eye: [16, 2.1, .72], o: [
      ...hull(4, 9, [[0, 10], [13, 24]]), piece('a', 10, 13, 9), block('e', 24, 9, 7, 17), spike('s', 17, 9), saw('w', -3, 8.2), door('d', 28.6, 9)],
    t: [{ x: [9.2, 32], do: [drop('a')] }, { x: [14, 32], do: [['w', 40, 0, 125, 0, 'lin']] },
      { n: 'e', x: [21.5, 32], do: [['e', 0, 6, 22, 0, 'in'], ['d', 0, 6, 22, 0, 'in']] },
      { n: 'u', x: [24.4, 32], y: [9.6, 18], need: 'e', do: [['d', 0, 9, 9, 0, 'in'], ['d', -24.8, 3, 1, 14, 'lin'], ['d', -24.8, 0, 10, 60, 'out'], ['e', 0, -4.6, 95, 30, 'lin']] },
      { x: [0, 19.6], need: 'u', do: [pop('s')] }] },
];


// ── Bausteine ────────────────────────────────────────────────────────────────
// Ab Level 23 bestehen die Level aus Fallen-Bausteinen. Jeder Baustein rechnet lokal: x ab 0, Boden bei y = 0, Decke bei -7.
// w = Breite, g = Löcher im Boden, cg = Löcher in der Decke, o = Objekte, t = Auslöser. d = Stufe 1 bis 3.
const fl = (id, a, b) => block(id, a, 0, b - a, 8);
const up1 = (id, delay = 0) => [id, 0, -1, 5, delay, 'out'];
const PARTS = {
  // Boden
  fall: d => d < 2 ? { w: 10.5, g: [[4, 8]], o: [fl('a', 4, 8)], t: [{ x: [3.3, 10], do: [drop('a')] }] }
    : { w: 16, g: [[4, 8], [9.6, 13.4]], o: [fl('a', 4, 8), fl('b', 9.6, 13.4), spike('s', 14.6, 0)], t: [{ x: [3.3, 16], do: [drop('a')] }, { x: [8.6, 16], do: [drop('b')] }, ...(d > 2 ? [{ x: [12.6, 16], do: [up1('s')] }] : [])] },
  shift: d => ({ w: 15, g: [[3, 9], [11, 14]], o: [fl('a', 3, 6), block('b', 6, 8, 3, 8), fl('c', 11, 14)],
    t: [{ x: [2, 15], do: [drop('a'), ['b', 0, -8, 14, 0, 'out']] }, ...(d > 1 ? [{ x: [d > 2 ? 10.3 : 9.8, 15], do: [drop('c')] }] : [])] }),
  crumble: d => { const n = 3 + d; return { w: n * 2 + 6, g: [[2, n * 2 + 2]], o: [...Array.from({ length: n }, (_, i) => fl('p' + i, 2 + i * 2, 4 + i * 2)), spike('s', n * 2 + 4, 0)],
    t: [...Array.from({ length: n - 1 }, (_, i) => ({ on: 'p' + i, do: [drop('p' + i, 17 - d * 2)] })), { x: [n * 2 - 3.4, n * 2 + 6], do: [drop('p' + (n - 1))] }, ...(d > 1 ? [{ x: [n * 2 + 1.8, n * 2 + 6], do: [up1('s')] }] : [])] }; },
  isl: d => ({ w: 17, g: [[2, 15]], o: [fl('a', 4.6, 6.4), fl('b', 8.6, 10.6), fl('c', 12, 13.4)],
    t: [{ on: 'a', do: [drop('a', 24 - d * 4)] }, ...(d > 1 ? [{ x: [6.2, 9], air: 1, do: [['b', 1.1, 0, 14, 0, 'out']] }] : []), { on: 'b', do: [drop('b', 24 - d * 4)] }, { x: [d > 1 ? 10 : 9.5, 17], do: d > 1 ? [['c', 0, 5, 14, 0, 'in'], ['c', 0, 0, 14, 40, 'out']] : [drop('c', 34)] }] }),
  ferry: d => d < 3 ? { w: 15, g: [[2.5, 12.5]], o: [{ ...block('m', 2.7, 0, 2.6, .8), lp: { m: 'sin', dx: 7, n: 220 - d * 30 } }, ...(d > 1 ? [{ ...saw('s', 7.5, -4.4, .7), lp: { m: 'sin', dy: 3.2, n: 110 } }] : [])], t: [] }
    : { w: 20, g: [[2.5, 17.5]], o: [{ ...block('m', 2.7, 0, 2.4, .8), lp: { m: 'sin', dx: 4.4, n: 150 } }, { ...block('n', 10.4, 0, 2.4, .8), lp: { m: 'sin', dx: 4.6, n: 150, p: .5 } }], t: [] },
  // Stacheln und Sägen
  hop: d => ({ w: 13, o: [spike('s', 4, -1), spike('z', 10.6, 0)], t: [{ n: 'j', x: [1, 4.6], air: 1, do: [['s', 3, 0, 10, 6, 'out']] }, { n: 'g', x: [1, 7], gnd: 1, need: 'j', do: [] },
    ...(d > 1 ? [{ x: [4.6, 8.6], air: 1, need: 'g', do: [['s', 5.6, 0, 11, 6, 'out']] }] : []), ...(d > 2 ? [{ x: [9.4, 13], do: [up1('z', 14)] }] : [])] }),
  pops: d => { const n = d + 1, q = 3.4; return { w: n * q + 3.5, o: Array.from({ length: n }, (_, i) => spike('s' + i, 3 + i * q, 0)), t: Array.from({ length: n }, (_, i) => ({ x: [3 + i * q - 1.7 + d * .15, n * q + 3], do: [up1('s' + i)] })) }; },
  ceil: d => ({ w: 13.5, o: [spike('', 3.4, -1), spike('', 8.4, -1), spike('a', 4.8, -8, 1, 'd'), spike('b', 7, -8, 1, 'd'), spike('c', 9.8, -8, 1, 'd')],
    t: [{ x: [1.8, 5], air: 1, do: [['a', 0, 9, 24, 0, 'in']] }, { x: [6, 13], do: [['b', 0, 9, 20, 0, 'in']] }, ...(d > 1 ? [{ x: [6.8, 10], air: 1, do: [['c', 0, 9, 24, 0, 'in']] }] : [])] }),
  saw: d => ({ w: 14, o: [saw('a', 12.6, 1.2), saw('b', 12.6, 1.2)], t: [{ x: [2.6, 14], do: [['a', 0, -2, 7, 0, 'out'], ['a', -11.4, -2, 44 - d * 3, 8, 'lin'], ...(d > 1 ? [['a', 0, -2, 46, 74, 'lin']] : []), ['a', d > 1 ? 0 : -11.4, 0, 7, d > 1 ? 121 : 54, 'in'],
    ...(d > 2 ? [['b', 0, -2, 7, 26, 'out'], ['b', -11.4, -2, 36, 34, 'lin'], ['b', -11.4, 0, 7, 71, 'in']] : [])] }] }),
  chaser: d => ({ w: 17, o: [saw('a', .9, 1.2), spike('s', 10.5, -1)], t: [{ x: [4, 17], do: [['a', 0, -2, 7, 0, 'out'], ['a', 15, -2, 64 - d * 6, 8, 'lin'], ['a', 15, 0, 7, 73 - d * 6, 'in']] }] }),
  patrol: d => ({ w: 4 + d * 5, o: Array.from({ length: d }, (_, i) => ({ ...saw('w' + i, 3 + i * 5, -.8, .75), lp: { m: 'sin', dx: 3.6, n: 128 - d * 14, p: i * .37 } })), t: [] }),
  swing: d => ({ w: 4.5 + d * 3.6, o: Array.from({ length: d }, (_, i) => ({ ...saw('w' + i, 4 + i * 3.6, -6.4, .85), lp: { m: 'arc', R: 5.5, A: .85, n: 132 - d * 8, p: i * .3 } })), t: [] }),
  rotor: d => { const n = d > 1 ? 2 : 1; return { w: 5 + n * 6, o: Array.from({ length: n }, (_, k) => [block('', 4.6 + k * 6, -3.1, .8, .8), ...[1, 1.9, 2.8].map((R, i) => ({ ...saw(`r${k}${i}`, 5 + k * 6, -2.7, .42), lp: { m: 'rot', R, n: 170 - d * 20, d: k ? -1 : 1, p: k * .25 } }))]).flat(), t: [] }; },
  // Decke und Pressen
  crush: d => ({ w: 6.5 + (d > 1 ? 5 : 0) + (d > 2 ? 4 : 0), o: [block('a', 3, -13, 3, 6), ...(d > 1 ? [block('b', 7.6, -13, 2.6, 6)] : []), ...(d > 2 ? [block('c', 11.8, -13, 2.4, 6)] : [])],
    t: [{ x: [2.3, 16], do: [['a', 0, 7, 11, 0, 'in'], ['a', 0, 0, 34, 52, 'io']] }, ...(d > 1 ? [{ x: [6.9, 16], do: [['b', 0, 7, 10, 0, 'in'], ['b', 0, 0, 28, 44, 'io']] }] : []), ...(d > 2 ? [{ x: [10.9, 16], do: [['c', 0, 7, 9, 0, 'in'], ['c', 0, 0, 26, 40, 'io']] }] : [])] }),
  piston: d => { const n = d + 1; return { w: 3.5 + n * 3.6, o: Array.from({ length: n }, (_, i) => ({ ...block('p' + i, 2.6 + i * 3.6, -12.6, 2, 6), lp: { m: 'pis', dy: 6.6, n: 150 - d * 14, p: i * .28 } })), t: [] }; },
  riser: d => ({ w: 10, o: [block('s', 4, 0, 2, 2), ...(d > 1 ? [spike('z', 7.6, 0)] : [])], t: [{ x: [2.4, 10], do: [['s', 0, -2, 10, 0, 'out']] }, { on: 's', need: 'u', do: [['s', 0, -6.6, 16, 34 - d * 6, 'in'], ['s', 0, 0, 20, 90, 'io']] }, { n: 'u', x: [2.4, 10], do: [] }, ...(d > 1 ? [{ x: [5.4, 10], do: [up1('z')] }] : [])] }),
  box: d => ({ w: 13, o: [block('', 7.4, -4, 1.8, 4), block('b', 3.4, -9, 2, 2), spike('z', 10.6, 0)], t: [{ x: [2.6, 7.3], do: [['b', 0, 7, 11, 0, 'in']] },
    { on: 'b', re: 1, do: [['b', 0, 0, 13, 48 - d * 5, 'in'], ['b', 0, 7, 11, 130, 'in']] }, ...(d > 1 ? [{ x: [8.4, 13], do: [up1('z')] }] : [])] }),
  // Mechanik
  spring: d => ({ w: 12, o: [block('', 5.6, -4.2, 2, 4.2), spring('j', 2.8, 0), spike('z', 9, 0, 2)], t: [...(d > 1 ? [{ n: 'j', x: [1.7, 5.6], do: [['j', 1.2, 0, 10, 0, 'out']] }] : []), { x: [6, 12], do: [up1('z', 4)] }] }),
  tramp: d => ({ w: 16, g: [[3.6, 13.4]], o: [spring('i', 2, 0), block('', 7, 1, 2.4, 7), spring('j', 7.5, 1), ...(d > 1 ? [{ ...saw('s', 5.2, -5, .65), lp: { m: 'sin', dx: 6, n: 170 - d * 20 } }] : [])], t: [] }),
  lift: d => ({ w: 9 + (d > 1 ? 4 : 0), g: [[2.5, d > 1 ? 11 : 7.2]], o: [{ ...block('m', 4, -2.6, 1.8, .8), lp: { m: 'sin', dy: 5.6, n: 130 - d * 8 } }, ...(d > 1 ? [{ ...block('n', 7.6, -2.6, 1.8, .8), lp: { m: 'sin', dy: 5.6, n: 130 - d * 8, p: .5 } }] : [])], t: [] }),
  cannon: d => ({ w: 16, o: [block('', 13, -1.6, 1.4, 1.6), { ...saw('f', 13.2, -.65, .42), fire: 1, lp: { m: 'lin', dx: -12.4, n: 104 - d * 12 } }, ...(d > 1 ? [{ ...saw('e', 13.2, d > 2 ? -2.5 : -.65, .42), fire: 1, lp: { m: 'lin', dx: -12.4, n: 104 - d * 12, p: .5 } }] : [])], t: [] }),
  gate: d => ({ w: 18, o: [block('', 3, -2.4, 2.4, .7), button('u', 3.6, -2.4), block('t', 14, -7, 1.4, 7), ...(d > 1 ? [spike('s', 8.6, 0)] : []), ...(d > 2 ? [spike('r', 11.6, 0)] : [])],
    t: [{ btn: 'u', re: 1, do: [['t', 0, -6.6, 14, 0, 'out'], ['t', 0, 0, 14, 124 - d * 8, 'in']] }, ...(d > 1 ? [{ x: [7.2, 14], do: [up1('s')] }] : []), ...(d > 2 ? [{ x: [10.2, 14], do: [up1('r')] }] : [])] }),
  // Türen
  door: d => ({ w: 11, o: [fake('f', 4.6, 0)], t: [...(d > 1 ? [{ x: [1.8, 4.4], air: 1, do: [['f', 2.6, 0, 16, 8, 'out']] }] : []), ...(d > 2 ? [{ x: [5.4, 11], gnd: 1, do: [['f', -1.6, 0, 20, 0, 'io']] }] : [])] }),
  // Regeln
  inv: d => ({ w: d > 1 ? 17 : 12, g: [[5, 7.4], ...(d > 1 ? [[11, 13.4]] : [])], o: d > 2 ? [spike('s', 9, 0)] : [], t: [{ x: [2, 17], do: [{ inv: 1 }] }, ...(d > 2 ? [{ x: [7.4, 12], do: [up1('s')] }] : []), { x: [d > 1 ? 14.6 : 9.4, 17], do: [{ base: 'inv' }] }] }),
  flip: d => ({ w: 20, g: [[5, 9.6], [12.4, 16.8]], o: [spike('s', 14, -8, 1, 'd'), ...(d > 1 ? [spike('z', 8, -7, 1, 'd')] : [])], t: [{ x: [1.6, 20], do: [{ flip: 1 }] }, { x: [12.4, 20], do: [['s', 0, 1, 5, 0, 'out']] }, { x: [17.6, 20], gnd: 1, do: [{ base: 'flip', g: 1 }] }] }),
  grav: d => ({ w: 21, g: [[6, 13]], o: [spike('a', 9.4, -7, 1, 'd'), ...(d > 1 ? [spike('b', 12.6, -8, 1, 'd')] : []), spike('c', 17.7, 0)],
    t: [{ x: [3.6, 21], do: [{ g: -1 }] }, ...(d > 1 ? [{ x: [11.2, 14], do: [['b', 0, 1, 5, 0, 'out']] }] : []), { x: [14.2, 21], do: [{ g: 1 }] }, { x: [15, 21], do: [up1('c', 6)] }] }),
  fast: d => ({ w: 19, g: [[5, 11], ...(d > 1 ? [[14.8, 17]] : [])], o: [spike('s', 13.2, 0)], t: [{ x: [1, 19], do: [{ spd: 1.8 }] }, { x: [11, 19], gnd: 1, do: [d > 1 ? { spd: .7 } : { base: 'spd' }, up1('s', 5)] }, { x: [17.2, 19], do: [{ base: 'spd' }] }] }),
  slow: d => ({ w: 13, o: [block('c', 2, -13, 9, 6), spike('', 6, -1)], t: [{ x: [2.2, 13], do: [{ spd: .7 }, ['c', 0, 6.4, 128 - d * 9, 0, 'lin'], ['c', 0, 0, 40, 190, 'io']] }, { x: [11.2, 13], do: [{ base: 'spd' }] }] }),
  dark: d => ({ w: 18, g: d > 1 ? [[13, 15]] : [], o: [spike('a', 5.6, -1), spike('b', 10.4, -1)], t: [{ x: [1.6, 18], do: [{ dark: 1 }, ['a', -1.2, 0, 20, 12, 'io'], ['b', -1.8, 0, 20, 12, 'io']] }, { x: [16, 18], do: [{ base: 'dark' }] }] }),
  // Ende einer Verfolgungsjagd: hinter der Kerze fällt ein Block und klemmt das Maul ein
  trap: () => ({ w: 22, o: [block('b', 7, -12, 3, 5), door('d', 17, 3)], t: [{ n: 'stop', x: [12, 22], do: [['b', 0, 7, 10, 0, 'in'], ['d', 0, -3, 20, 50, 'out']] }] }),
  // Rücksetzpunkt und Schluss
  cp: () => ({ w: 4, cp: 1.6, o: [], t: [] }),
  end1: () => ({ w: 6, o: [door('d', 3.4, 0)], t: [] }),
  end2: () => ({ w: 11.5, o: [fake('f', 4, 0), door('d', 8.8, 0)], t: [] }),
  end3: () => ({ w: 11, g: [[3, 6.4]], o: [fl('a', 3, 6.4), door('d', 8.4, 0)], t: [{ x: [2.4, 11], do: [drop('a')] }] }),
  end4: () => ({ w: 12.5, o: [door('d', 9.8, 0), spike('s', 5.4, 0)], t: [{ n: 'r', x: [6.8, 12], do: [['d', 0, 3, 9, 0, 'in'], ['d', -7.8, 3, 1, 12, 'lin'], ['d', -7.8, 0, 10, 16, 'out']] }, { x: [0, 7.6], need: 'r2', do: [up1('s')] }, { n: 'r2', x: [8, 12], need: 'r', do: [] }] }),
  end5: () => ({ w: 13, o: [fake('f', 3.6, 0), fake('g', 10.6, 0), door('d', 7, 3)], t: [{ x: [8.6, 13], do: [['d', 0, -3, 10, 10, 'out'], ['g', -.8, 0, 30, 0, 'io']] }] }),
};

// Baut aus einer Bausteinliste ("fall1 saw2 | crush1 end1", | = Rücksetzpunkt) ein ganzes Level
function build(name, say, plan, opt = {}, seed = 1) {
  const o = [], t = [], cp = []; let X = 4, F = 12, r = seed * 48271 % 2147483647;
  const mod = opt.mod || {}, base = { inv: 0, g: 1, spd: 1, dark: 0, flip: 0, ...mod };
  const rnd = () => (r = r * 48271 % 2147483647) / 2147483647;
  const ground = (a, b, f) => { if (b > a) o.push(block('', a, f, b - a, 26 - f)); }, roof = (a, b, f) => { if (b > a) o.push(block('', a, -8, b - a, f + 1)); };
  o.push(block('', -4, -8, 5, 34)); ground(0, 4, F); roof(0, 4, F);
  plan.split(' ').forEach((tok, i) => {
    const M = tok === '|' ? PARTS.cp() : tok.startsWith('end') ? PARTS[tok]() : PARTS[tok.slice(0, -1)](+tok.slice(-1)), id = n => n === '' ? '' : /^(end|trap)/.test(tok) && n === 'd' ? 'd' : `m${i}${n}`;
    if (i) F = Math.max(10, Math.min(13, F + [0, -1, 1, 0, 1, -1][rnd() * 6 | 0]));
    let a = X; for (const [p, q] of M.g || []) { ground(a, X + p, F); a = X + q; } ground(a, X + M.w, F);
    roof(X, X + M.w, F);
    for (const q of M.o) o.push({ ...q, id: id(q.id), x: q.x + X, y: q.y + F });
    for (const q of M.t) {
      const n = { ...q }; if (q.x) n.x = [q.x[0] + X, q.x[1] + X]; if (q.y) n.y = [q.y[0] + F, q.y[1] + F];
      for (const k of ['n', 'need', 'on', 'btn']) if (q[k] !== undefined) n[k] = q[k] === 'stop' ? 'stop' : id(q[k]);
      n.do = q.do.map(v => Array.isArray(v) ? [id(v[0]), ...v.slice(1)] : v.base ? (({ base: b, ...w }) => ({ ...w, [b]: base[b] }))(v) : v); t.push(n);
    }
    if (M.cp) cp.push([X + M.cp, F]);
    X += M.w;
  });
  const w = Math.ceil(X) + 1; ground(X, w, F); roof(X, w, F); o.push(block('', w - 1, -8, 5, 34));
  return { name, say, ...opt, o, t, cp, w, at: [2.5, 12], plan };
}

// ── Level 23 bis 99 ──────────────────────────────────────────────────────────
const DARK = { mod: { dark: 1 } }, INV = { mod: { inv: 1 } }, FAST = { mod: { spd: 1.25 } };
const PLANS = [
  // 3 Lügende Türen
  ['Falscher Fünfziger', 'Eine davon ist echt.', 'door1 fall1 pops1 end2'],
  ['Bitte drücken', 'Der Knopf macht schon was.', 'gate1 shift1 crush1 end1'],
  ['Inselhopping', 'Schöne Inseln. Noch.', 'isl1 door1 crumble1 end3'],
  ['Türsteher', 'Heute nur mit Einladung.', 'door2 hop1 door1 ceil1 end2'],
  ['Pendelverkehr', 'Bitte zurückbleiben.', 'ferry1 saw1 gate1 end4'],
  ['Zimmer frei', 'Such dir eins aus.', 'box1 door2 isl1 pops1 end5'],
  ['Hausordnung', 'Er wartet nebenan.', 'gate2 door2 crush2 shift2 end4'],
  // 4 Die Werkstatt
  ['Frühschicht', 'Helm auf.', 'piston1 patrol1 fall1 | swing1 end1'],
  ['Pendelleuchte', 'Alles schwingt.', 'swing1 pops1 swing2 | crush1 end3'],
  ['Hebebühne', 'Rauf. Runter. Rauf.', 'lift1 saw1 lift1 | patrol1 end2'],
  ['Pressluft', 'Gut getaktet.', 'piston1 hop1 piston2 | box1 end4'],
  ['Kreisverkehr', 'Immer im Kreis.', 'rotor1 fall2 patrol2 | rotor1 end1'],
  ['Fließband', 'Bleib in Bewegung.', 'crumble2 piston2 ferry1 | saw2 end5'],
  ['Kettenreaktion', 'Eins führt zum anderen.', 'swing2 riser2 crush2 | lift2 pops2 end3'],
  ['Nachtschicht', 'Strom ist gerade aus.', 'dark1 patrol2 gate2 | rotor1 swing2 end2'],
  ['Feierabend', 'Der Chef will dich sprechen.', 'piston2 lift2 saw2 | rotor2 crush2 end4'],
  // 5 Die Flucht
  ['Lauf', 'Dreh dich nicht um.', 'fall1 pops1 shift1 hop1 end1', { chase: .085 }],
  ['Sägespur', 'Hinter dir sägt was.', 'chaser1 fall2 chaser1 | crumble2 end3'],
  ['Kein Zurück', 'Er hat Hunger.', 'crumble1 isl1 pops2 fall2 door1 end1', { chase: .09 }],
  ['Abkürzung', 'Hier entlang. Ehrlich.', 'spring1 chaser2 door2 | isl2 saw2 end5'],
  ['Atemlos', 'Schneller.', 'shift2 hop2 fall2 crumble2 pops2 end3', { chase: .095 }],
  ['Falltürflur', 'Der Boden hat Urlaub.', 'fall2 shift2 crumble3 | isl2 fall2 ferry2 end4'],
  ['Mittagspause', 'Du bist das Menü.', 'hop1 fall2 spring1 door1 isl1 pops2 end1', { chase: .095 }],
  ['Zange', 'Von vorn und von hinten.', 'chaser2 saw3 patrol2 | crush3 chaser2 swing2 end2'],
  ['Letzte Reserve', 'Die Walze läuft warm.', 'fall2 crumble2 shift2 door2 fall2 hop2 end3', { chase: .1 }],
  // 6 Federn und Feuer
  ['Hopsasa', 'Federn sind Freunde.', 'spring1 tramp1 fall2 | spring2 cannon1 end1'],
  ['Feuerprobe', 'Du bist aus Wachs. Nur so.', 'cannon1 pops2 cannon2 | tramp1 crush2 end3'],
  ['Trampolinpark', 'Schuhe ausziehen.', 'tramp1 spring2 tramp2 | lift2 spring2 end5'],
  ['Zündschnur', 'Es wird warm.', 'cannon2 chaser2 isl2 | cannon2 swing2 tramp2 end4'],
  ['Hüpfburg', 'Weich landen.', 'spring3 ferry2 tramp2 | door2 spring2 patrol2 end2'],
  ['Kreuzfeuer', 'Von überall.', 'cannon3 rotor2 fall2 | cannon2 piston2 tramp2 end3'],
  ['Schleudersitz', 'Anschnallen.', 'spring2 gate2 tramp2 | spring3 cannon3 lift2 end5'],
  ['Funkenflug', 'Nicht anstecken.', 'tramp2 cannon3 crumble3 | swing2 cannon3 spring3 end4'],
  ['Hochofen', 'Oben wohnt der Lange.', 'cannon3 tramp3 piston2 rotor2 | spring3 cannon3 crush3 end2'],
  // 7 Kopfstand
  ['Oben ist unten', 'Das legt sich wieder.', 'grav1 fall2 flip1 | pops2 grav1 end3'],
  ['Deckenlampe', 'Du hängst ja herum.', 'flip1 swing2 grav1 | spring2 flip1 end1'],
  ['Purzelbaum', 'Und noch einmal.', 'grav2 cannon2 grav2 | flip2 crush2 isl2 end4'],
  ['Falsch herum', 'Wo war noch mal der Boden?', 'flip2 shift3 flip2 | gate2 grav2 saw2 end5'],
  ['Schwerelos', 'Alles schwebt.', 'tramp2 grav2 lift2 | ferry2 flip2 grav3 end3'],
  ['Kopfnuss', 'Die Decke schlägt zurück.', 'crush3 flip2 piston2 | grav3 rotor2 ceil2 end2'],
  ['Achterbahn', 'Hände in die Luft.', 'grav3 fast1 flip3 chaser2 | tramp3 grav2 fall3 end4'],
  ['Fledermaus', 'Schlafen kannst du später.', 'flip3 patrol3 grav3 | door2 flip2 cannon3 isl3 end5'],
  ['Drehwurm', 'Gleich wird dir schlecht.', 'grav3 flip3 swing3 | rotor2 grav3 flip3 shift3 end3'],
  // 8 Finsternis
  ['Stromausfall', 'Nur du und deine Flamme.', 'pops2 fall2 patrol2 | crush2 isl1 hop2 end1', DARK],
  ['Kellertreppe', 'Hörst du das?', 'swing2 crumble2 saw2 door2 | lift2 pops2 spring2 end3', DARK],
  ['Schattenspiel', 'Mal hell, mal nicht.', 'dark2 cannon3 dark3 rotor2 | flip2 dark2 piston3 end4'],
  ['Nachtwanderung', 'Leise treten.', 'shift2 gate2 patrol3 | tramp2 crush2 ferry2 ceil2 end2', DARK],
  ['Blindflug', 'Vertrau mir.', 'grav2 pops3 spring2 hop2 | fall3 flip2 swing2 end5', DARK],
  ['Mondfinsternis', 'Dauert nicht lange.', 'dark3 grav3 rotor3 crumble3 | dark2 tramp3 cannon3 saw3 end3'],
  ['Schwarzarbeit', 'Bar auf die Kralle.', 'piston2 riser3 lift2 patrol3 | crush3 isl2 box3 cannon2 end4', DARK],
  ['Im Schlund', 'Er sieht dich besser als du ihn.', 'pops2 fall2 hop1 crumble2 shift2 door1 spring1 fall1 end1', { mod: { dark: 1 }, chase: .085 }],
  ['Geisterstunde', 'Zwei Augen im Dunkeln.', 'swing3 door3 rotor2 chaser2 | gate2 flip2 piston2 crumble3 end2', DARK],
  // 9 Verkehrte Welt
  ['Spiegelbild', 'Links ist das neue Rechts.', 'inv1 fall2 inv2 pops3 | inv3 crush3 swing3 end3'],
  ['Schleichweg', 'Immer mit der Ruhe.', 'slow1 fast2 slow2 patrol3 | inv2 slow3 cannon3 end4'],
  ['Linkshänder', 'Den ganzen Weg.', 'fall1 pops1 shift1 patrol1 | hop1 swing1 crush1 fall2 end1', INV],
  ['Tempolimit', 'Gilt nicht für dich.', 'fast2 chaser3 fast3 rotor3 | saw3 fast2 tramp3 isl3 end2'],
  ['Kurzschluss', 'Welche Regel gilt gerade?', 'inv3 grav3 slow3 flip3 | dark3 fast2 inv2 ferry3 end5'],
  ['Überdosis Zucker', 'Alles etwas flotter.', 'pops2 fall2 swing2 piston1 | crumble2 patrol2 hop2 shift2 door1 end3', FAST],
  ['Spiegelkeller', 'Verkehrt und finster.', 'pops1 fall1 patrol1 crumble1 | swing1 shift1 crush1 lift1 end1', { mod: { inv: 1, dark: 1 } }],
  ['Zugluft', 'Etwas holt auf.', 'fall3 shift3 spring2 isl2 fast2 door2 crumble3 pops3 hop3 end3', { chase: .105 }],
  ['Regelwerk', 'Paragraf eins: Pech gehabt.', 'inv3 crush3 slow3 rotor3 grav3 | fast3 inv3 gate3 flip3 saw3 end4'],
  // 10 Ganz unten
  ['Vorhölle', 'Willkommen zu Hause.', 'fall3 cannon3 grav3 piston3 tramp3 | crush3 inv3 swing3 crumble3 end3'],
  ['Fegefeuer', 'Schön warm hier.', 'cannon3 rotor3 spring3 cannon3 lift3 | chaser3 cannon3 isl3 patrol3 end5'],
  ['Knochenmühle', 'Sie mahlt fein.', 'piston3 crush3 saw3 swing3 gate3 | rotor3 piston3 chaser3 patrol3 crush3 end2'],
  ['Höllenritt', 'Er ist direkt hinter dir.', 'pops3 fall3 crumble3 spring3 shift3 door3 isl3 hop3 fall3 tramp1 end3', { chase: .108 }],
  ['Seelenfänger', 'Türen, Türen, Türen.', 'door3 gate3 door3 flip3 door2 | ceil3 door3 grav3 box3 door3 end5'],
  ['Schwarzes Loch', 'Kein Licht, kein Boden.', 'fall3 grav3 crumble3 isl3 tramp3 | flip3 shift3 ferry3 lift3 fall3 end4', DARK],
  ['Neunter Kreis', 'Fast unten.', 'inv3 dark3 fast3 slow3 grav3 flip3 | swing3 rotor3 cannon3 piston3 saw3 end3'],
  ['Teufelsküche', 'Alles auf einmal.', 'crush3 tramp3 inv3 chaser3 gate3 cannon3 | grav3 piston3 door3 lift3 rotor3 shift3 end5'],
  ['Die Schwelle', 'Dahinter sitzt er.', 'fall3 swing3 flip3 cannon3 crumble3 spring3 | dark3 inv3 patrol3 crush3 grav3 ferry3 end4'],
];

// ── Bosse ────────────────────────────────────────────────────────────────────
// Arena mit Tür unter dem Boden, die erst auftaucht, wenn alle Leben weg sind.
const arena = (name, say, boss, { w = 32, o = [], t = [], ...opt } = {}) => ({ name, say, w, boss, ...opt, at: [3.5, 13],
  o: [block('', -2, -8, w + 4, 13), block('', -4, -8, 5, 34), block('', w - 1, -8, 5, 34), block('', 0, 13, w, 13), door('d', w / 2 - .6, 16), ...o],
  t: [...t, { hp: 0, do: [{ inv: 0, dark: 0, flip: 0, g: 1, spd: 1 }, ['d', 0, -3, 24, 50, 'out']] }] });
const B = (look, x, w, h, hp, seq, o = {}) => ({ look, x, w, h, hp, seq, f: 13, c: 5, ...o });
const BOSSES = [
  arena('Der Plumpser', 'Wenn er sitzt, spring ihm auf den Kopf.', [B('toad', 22, 3, 2.1, 3, ['hop'])]),
  arena('Die Kugel', 'Sie bremst nur an der Wand.', [B('ball', 24, 2.2, 2.2, 3, [['roll'], ['roll', 'hop'], ['roll', 'roll', 'hop']])]),
  arena('Der Türsteher', 'Du kommst hier nicht raus.', [B('door', 23, 2, 2.4, 4, [['emerge'], ['emerge', 'hop'], ['emerge', 'emerge', 'shoot']], { m: 1.05 })]),
  arena('Hammer und Amboss', 'Zwei gegen eine Kerze.', [B('hammer', 23, 2.4, 2.2, 2, ['drop'], { daze: 100, rest: 60 }), B('toad', 14, 2.4, 1.9, 2, ['hop'], { daze: 100, rest: 60, lag: -110 })], { w: 36 }),
  null, // Die Walze: Verfolgungsjagd
  arena('Der Lange', 'An den kommst du so nicht ran.', [B('tall', 23, 2.4, 3.9, 4, [['hop'], ['shoot', 'hop'], ['roll', 'hop']], { shock: 3, jump: 60, daze: 120, shots: 3 })], { w: 36, o: [spring('i', 6, 13), spring('j', 17.3, 13), spring('k', 28.6, 13)] }),
  arena('Der Kopfstand', 'Springen dreht dich um. Fall ihm auf den Kopf.', [B('hammer', 23, 2.6, 2.2, 4, [['roll'], ['drop', 'roll'], ['shoot', 'drop'], ['roll', 'drop', 'shoot']], { daze: 100, high: 1 })], { mod: { flip: 1 } }),
  arena('Der im Dunkeln', 'Such die Augen.', [B('shade', 24, 2.6, 2.1, 5, [['hop'], ['emerge'], ['roll', 'emerge'], ['rain', 'hop'], ['emerge', 'roll', 'hop']], { m: 1.05, daze: 90 })], { mod: { dark: 1 } }),
  null, // Das Maul: Verfolgungsjagd
  arena('Der Teufel', 'Na schön. Dann eben ich selbst.', [B('devil', 28, 3.4, 2.4, 8, [['hop'], ['roll', 'hop'], ['drop', 'rain'], ['roll', 'emerge'], ['shoot', 'drop'], ['rain', 'emerge', 'roll'], ['drop', 'hop', 'shoot'], ['roll', 'rain', 'drop', 'emerge']], { shock: 3, daze: 96, high: 1 })],
    { w: 40, t: [{ hp: 6, do: [{ dark: 1 }] }, { hp: 5, do: [{ dark: 0 }] }, { hp: 4, do: [{ inv: 1 }] }, { hp: 3, do: [{ inv: 0 }] }, { hp: 2, do: [{ spd: 1.25 }] }] }),
];
const CHASES = {
  4: build('Die Walze', 'Lauf. Diesmal wirklich.', 'fall1 shift1 hop1 crumble1 pops1 isl1 door1 fall2 trap1', { chase: .102, maw: 1 }, 50),
  8: build('Das Maul', 'Diesmal kaut es schneller.', 'crumble2 fall2 spring1 inv1 shift2 door2 isl2 pops2 fast1 hop2 crumble3 trap1', { chase: .11, maw: 1 }, 90),
};
const OLD_AT = [[0, 9], [10, 9], [20, 2]]; // wo die 20 alten Räume liegen: [ab Level, Anzahl]
const LEVELS = Array(100).fill(null);
{
  let k = 0, p = 0; for (const [a, n] of OLD_AT) for (let i = 0; i < n; i++) LEVELS[a + i] = ROOMS[k++];
  for (let i = 0; i < 100; i++) { if (i % 10 === 9) LEVELS[i] = BOSSES[i / 10 | 0] || CHASES[i / 10 | 0]; else if (!LEVELS[i]) LEVELS[i] = build(PLANS[p][0], PLANS[p][1], PLANS[p][2], PLANS[p++][3], i + 1); }
}
