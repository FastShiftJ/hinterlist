// Beweist für jedes Level, dass es zu schaffen ist: Suche nach einem Weg mit grober Reaktion (8 Schritte = 0,13 s).
// Ein Level: node pruefen.js 37     Alle: node pruefen.js     Bausteine einzeln: node pruefen.js teile
const fs = require('fs'), path = require('path'), { fork } = require('child_process'), os = require('os');
const src = ['core.js', 'levels.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const G = new Function(src + '\nreturn { LEVELS: typeof LEVELS === "undefined" ? [] : LEVELS, PARTS, build, newState, cloneState, step, T, PW, PH };')();
const { LEVELS, PARTS, build, newState, cloneState, step, T, PW } = G;
const ACT = [[0, 1, 0], [0, 1, 1], [1, 0, 0], [1, 0, 1], [0, 0, 0], [0, 0, 1]].map(([l, r, j]) => ({ l, r, j })), HOLD = 8;

// goal(s) = fertig, score(s) = je höher, desto eher weiterverfolgen
function search(L, s0, { goal, score, beam = 1500, max = 1500, cap = 900000, until = Infinity }) {
  let front = [{ s: s0, up: null }], n = 0; const seen = new Set(), loops = L.o.some(o => o.lp) || L.boss || L.chase;
  const trail = nd => { const p = []; for (; nd.up; nd = nd.up) p.push(nd.a); return p.reverse(); };
  while (front.length && n < cap && Date.now() < until) {
    const next = [];
    for (const nd of front) for (let a = 0; a < 6; a++) {
      const s = cloneState(nd.s); n++;
      for (let i = 0; i < HOLD && !s.dead && !s.won && !goal(s); i++) step(s, L, ACT[a]);
      if (goal(s)) return { path: trail({ up: nd, a }), n, s };
      if (s.dead || s.won || s.t - s0.t > max) continue;
      const busy = loops || s.q.length || s.o.some(o => o.tw), p = s.p;
      const k = [p.x / 9 | 0, p.y / 9 | 0, Math.round(p.vx / 2.5), Math.round(p.vy / 3), p.held, p.on, s.m.g, s.m.inv, s.got, s.f.map(x => x ? 1 : 0).join(''), busy ? s.t : 0, s.b.map(b => b.st + b.hp + (b.x / 20 | 0)).join()].join();
      if (seen.has(k)) continue; seen.add(k); next.push({ s, up: nd, a });
    }
    front = next;
    if (front.length > beam) { // die Hälfte nach Punkten, die andere Hälfte breit gestreut
      front.sort((a, b) => score(b.s) - score(a.s)); const top = front.slice(0, beam / 2), rest = front.slice(beam / 2), st = rest.length / (beam / 2);
      for (let i = 0; i < beam / 2; i++) top.push(rest[i * st | 0]); front = top;
    }
  }
  return { fail: 1, n };
}
const fired = s => s.f.reduce((n, x) => n + (x ? 1 : 0), 0);
// Nur der Ausschnitt eines Levels, der für den Abschnitt zählt. Gleiche Physik, viel weniger Arbeit.
function cut(L, c) {
  if (!L.cp || L.w < 45) return L;
  const a = (c ? L.cp[c - 1][0] : 0) - 8, b = (L.cp[c] ? L.cp[c][0] : L.w) + 6, near = (x, w) => x < b && x + w > a;
  const o = L.o.filter(o => near(o.x, o.w)), has = id => o.some(q => q.id === id);
  return { ...L, o, t: L.t.filter(t => (!t.btn || has(t.btn)) && (!t.x || near(t.x[0], t.x[1] - t.x[0]))).map(t => ({ ...t, do: t.do.filter(v => !Array.isArray(v) || has(v[0])) })) };
}
function solve(L, limit = 60) {
  const legs = [], N = (L.cp || []).length, until = Date.now() + limit * 1000; let t = 0;
  for (let c = 0; c <= N; c++) { // jeder Abschnitt frisch vom Rücksetzpunkt aus, genau wie nach einem Tod
    const Q = cut(L, c), s0 = newState(Q, c), hp = s0.b.reduce((n, b) => n + b.hp, 0);
    const score = L.boss ? s => { const h = s.b.reduce((n, b) => n + b.hp, 0), d = s.b.filter(b => b.st === 'daze'); return (hp - h) * 5000 + (h ? (d.length ? 300 - Math.abs(s.p.x - d[0].x - 25) : 0) : -Math.abs(s.p.x - L.w * 15)) + s.p.x % 7; } : s => s.p.x + fired(s) * 60;
    const goal = c < N ? s => s.cp > c : s => s.won;
    let r; for (const beam of L.boss ? [200, 800, 3000] : [300, 1500, 6000]) { r = search(Q, s0, { goal, score, beam, max: L.boss ? 5000 : 2400, cap: 3e6, until }); if (!r.fail) break; }
    if (r.fail) return { fail: 1, leg: c, legs }; legs.push(r.path); t += r.s.t;
  }
  return { t, legs };
}
// Wer nur nach rechts läuft und über sichtbare Löcher springt, soll nicht durchkommen
function naive(L) {
  const s = newState(L), s0 = newState(L); let h = 0;
  const at = (x, f) => L.o.some((o, i) => f(o, s0.o[i]) && s0.o[i].x <= x && s0.o[i].x + o.w * T > x);
  while (!s.dead && !s.won && s.t < 2400) {
    const x = s.p.x + PW + 14, y = s.p.y + 26;
    if (s.p.on >= 0 && (!at(x, (o, q) => o.k === 'b' && Math.abs(q.y - y) < 40) || at(x, (o, q) => (o.k === 's' || o.k === 'b') && q.y < y - 5 && q.y + o.h * T > y - 20))) h = 18;
    step(s, L, { r: 1, j: h-- > 0 });
  }
  return s.dead ? s.why + '@' + (s.p.x / T | 0) : s.won ? 'GEWONNEN' : 'hängt@' + (s.p.x / T | 0);
}
module.exports = { ...G, solve, naive, ACT, HOLD };

function report(i) {
  const L = LEVELS[i], a = Date.now(), r = solve(L);
  if (process.env.OUT && !r.fail) fs.writeFileSync(`${process.env.OUT}/${i + 1}.json`, JSON.stringify(r.legs));
  return `${String(i + 1).padStart(3)} ${L.name.padEnd(26)} Breite ${String(L.w || 32).padStart(3)}  ${r.fail ? `KEIN WEG (Abschnitt ${r.leg})` : `${(r.t / 60).toFixed(1)}s`}  naiv ${naive(L)}  [${((Date.now() - a) / 1000).toFixed(1)}s]`;
}
if (require.main === module) {
  const arg = process.argv.slice(2);
  if (process.send) process.on('message', job => process.send({ job, out: typeof job === 'number' ? report(job) : part(job) }));
  else if (arg.length && arg[0] !== 'teile') arg.forEach(a => console.log(report(a - 1)));
  else {
    const jobs = arg[0] ? Object.keys(PARTS).filter(k => !/^(end|cp|trap)/.test(k)).flatMap(k => [1, 2, 3].map(d => k + d)).concat(['end1', 'end2', 'end3', 'end4', 'end5']) : LEVELS.map((_, i) => i), all = jobs.slice(), out = {};
    let live = 0;
    for (let k = 0; k < Math.min(os.cpus().length, 8); k++) {
      const c = fork(__filename, arg); live++; const feed = () => jobs.length ? c.send(jobs.shift()) : (c.kill(), --live || (console.log(all.filter(j => /KEIN WEG/.test(out[j])).length + ' ohne Weg')));
      c.on('message', m => { out[m.job] = m.out; console.log(m.out); feed(); }); feed();
    }
  }
}
function part(tok) {
  const L = build(tok, '', tok.startsWith('end') ? tok : tok + ' end1', {}, 3), a = Date.now(), r = solve(L);
  return `${tok.padEnd(9)} ${r.fail ? 'KEIN WEG' : (r.t / 60).toFixed(1) + 's'}  naiv ${naive(L)}  [${((Date.now() - a) / 1000).toFixed(1)}s]`;
}
