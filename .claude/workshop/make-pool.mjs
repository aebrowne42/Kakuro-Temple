// Makes the puzzles for measure.mjs, once, and keeps them in pool.json. Four kinds: light, medium and hard ones, and "natural" ones: random puzzles
// that a brute force solver found to have one solution, without the strategies having any say in it.
import fs from 'node:fs'; import { GAME, run, working } from './lab.mjs'; import { solutions } from './brute.mjs';
const { makeNow, pattern, fill, tighten, reroll, finish } = await import(`${GAME}kakuro/generator.js`), { STRATEGIES } = await import(`${GAME}kakuro/strategies.js`), { stuck } = await import(`${GAME}kakuro/solver.js`);
const all = Object.keys(STRATEGIES), upTo = (s) => all.slice(0, all.indexOf(s) + 1);
const inputs = [{ kind: 'light', allow: upTo('reserved'), not: upTo('home'), loose: 2.4 }, { kind: 'medium', allow: upTo('list'), not: upTo('reserved'), loose: 2.6 }, { kind: 'hard', allow: upTo('seat'), not: upTo('list'), loose: 3 }, { kind: 'natural' }];
function job(random, { allow, not, loose }) {
  const n = 7 + Math.floor(random() * 3), shape = { wide: n, high: n, longest: 5 + (random() < 0.3), dark: 0.3 };
  if (allow) for (;;) { const p = makeNow({ ...shape, loose: loose + random() * 0.8, allow }, random); if (stuck(p, not)) return p.toRows(); }
  for (const t0 = Date.now(); Date.now() - t0 < 6000;) {
    const m = Math.min(n, 8), p = finish(fill(finish(pattern(m, m, shape, random)), random)); finish(tighten(p, 2 + random() * 1.5, random));
    for (let k = 0; k < 150; k++) { const s = solutions(p, 2, 6e4); if (!s) break; if (s.length === 1) return p.toRows(); const o = s.find((x) => x.join() !== p.solution.join()) ?? s[1], d = p.solution.flatMap((v, i) => (v === o[i] ? [] : [i])); reroll(p, d[Math.floor(random() * d.length)], random); }
  }
  return null;
}
if (!working(job)) { const out = await run(import.meta.url, inputs, { seconds: Number(process.argv[2]) || 40, seed: 77 }), pool = {}; inputs.forEach((i, k) => { pool[i.kind] = out[k].filter(Boolean); console.log(i.kind, pool[i.kind].length); }); fs.writeFileSync(new URL('pool.json', import.meta.url), JSON.stringify(pool)); process.exit(); }
