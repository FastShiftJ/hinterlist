// Ein Raum: node pruefen.js 7   Alle parallel: seq 20 | xargs -P4 -n1 node pruefen.js
// Prüft jeden Raum: gibt es einen Weg, auch mit grober Reaktion? Und stirbt, wer naiv losläuft?
const { LEVELS, newState, cloneState, step, T, PW } = require('./core.js');
const ACT = [[0,1,0],[0,1,1],[1,0,0],[1,0,1],[0,0,0],[0,0,1]].map(([l,r,j]) => ({ l, r, j }));
function solve(L, hold, cap = 2500000, beam = 0) {
  let front = [{ s: newState(L), path: null }]; const seen = new Set(); let n = 0;
  while (front.length && n < cap) {
    const next = [];
    for (const nd of front) for (let a = 0; a < ACT.length; a++) {
      const s = cloneState(nd.s); n++;
      for (let i = 0; i < hold && !s.dead && !s.won; i++) step(s, L, ACT[a]);
      if (s.won) { const p = [a]; for (let q = nd; q.path; q = q.path.up) p.push(q.path.a); return { p: p.reverse(), n, t: s.t }; }
      if (s.dead || s.t > 900) continue;
      const busy = s.q.length || s.o.some(o => o.tw);
      const k = [s.p.x / 9 | 0, s.p.y / 9 | 0, Math.round(s.p.vx / 2.5), Math.round(s.p.vy / 3), s.p.held, s.p.on, s.m.g, s.m.inv, s.got, s.f.map(x => x ? 1 : 0).join(''), busy ? s.t / hold | 0 : 0, s.o.map(o => o.x + o.y | 0).reduce((h, v) => (h * 31 + v) | 0, 7) * (busy ? 0 : 1)].join();
      if (seen.has(k)) continue; seen.add(k);
      next.push({ s, path: { a, up: nd } });
    }
    front = beam && next.length > beam ? next.sort((a, b) => b.s.p.x - a.s.p.x).slice(0, beam) : next;
  }
  return { fail: 1, n };
}
function naive(L) { // läuft nach rechts und springt nur über das, was am Anfang sichtbar ist
  const s = newState(L), s0 = newState(L), floor = s.p.y + 26;
  const solid = x => L.o.some((o, i) => o.k === 'b' && s0.o[i].x <= x && s0.o[i].x + o.w * T > x && Math.abs(s0.o[i].y - floor) < 2);
  const spike = x => L.o.some((o, i) => o.k === 's' && s0.o[i].x <= x && s0.o[i].x + o.w * T > x && s0.o[i].y < floor - 5 && s0.o[i].y > floor - 40);
  const wall = x => L.o.some((o, i) => o.k === 'b' && s0.o[i].x <= x && s0.o[i].x + o.w * T > x && s0.o[i].y < floor - 5 && s0.o[i].y + o.h * T > floor - 20 && x < 920);
  let h = 0;
  while (!s.dead && !s.won && s.t < 700) { const x = s.p.x + PW + 14; if (s.p.on >= 0 && (!solid(x) || spike(x) || wall(x))) h = 18; step(s, L, { r: 1, j: h-- > 0 }); }
  return s.dead ? 'tot:' + s.why + '@' + (s.p.x / T).toFixed(1) : s.won ? 'GEWONNEN' : 'hängt';
}
const out = {}, only = process.argv[2];
LEVELS.forEach((L, i) => {
  if (only && +only !== i + 1) return;
  const r = [8].map(h => { const q = solve(L, h, 300000, 1500); return [h, q.fail ? solve(L, h) : q]; }) // erst Strahlsuche, dann Breitensuche
  ; out[i] = r[0][1].p;
  console.log(String(i + 1).padStart(2), L.name.padEnd(22), 'naiv', naive(L).padEnd(16), ...r.map(([h, q]) => q.fail ? `| ${h}f: KEIN WEG (${q.n})` : `| ${h}f: ${(q.t / 60).toFixed(1)}s (${q.n})`));
});
if (process.env.OUT && only) require('fs').writeFileSync(`${process.env.OUT}/${only}.json`, JSON.stringify(out[only - 1] || null));
