// What should somebody learn after the easy strategies, and where on the board is the next step? Measured on the puzzles in pool.json (see make-pool.mjs).
//   node measure.mjs learn      node measure.mjs where      node measure.mjs levels (new puzzles of every level in the game)
import fs from 'node:fs'; import { GAME, run, working, average, percent } from './lab.mjs';
const { Puzzle } = await import(`${GAME}kakuro/puzzle.js`), { Thinker } = await import(`${GAME}kakuro/solver.js`), { STRATEGIES } = await import(`${GAME}kakuro/strategies.js`);
const { makeNow } = await import(`${GAME}kakuro/generator.js`), { LEVELS } = await import(`${GAME}kakuro/levels.js`);
const all = Object.keys(STRATEGIES), what = process.argv[2] ?? 'learn', easy = all.slice(0, all.indexOf('home') + 1), more = ['slack', 'must', 'partner', 'pair', 'reserved', 'area'], sort = (l) => all.filter((s) => l.includes(s));
const sets = Array.from({ length: 1 << more.length }, (_, m) => more.filter((_, i) => m & (1 << i)));   // every selection of them

/** How much of a puzzle can be filled in with every selection of strategies? */
function learn(random, { rows }) {
  const p = new Puzzle(rows), filled = (allow) => { const t = new Thinker(p, sort(allow)); t.solve(); return 1 - t.empty / p.cells.length; };
  return { sets: sets.map((s) => filled([...easy, ...s])), stairs: all.map((_, i) => filled(all.slice(0, i + 1))) };
}
/** After every step: is there something new in a run that has just changed? And if not, which runs have something, and which strategy finds it? */
function where(random, { rows }) {
  const p = new Puzzle(rows), t = new Thinker(p), c = { steps: 0, near: 0, open: 0, gives: 0, empty: {}, ways: {}, by: {} }, one = all.filter((s) => !STRATEGIES[s].whole);
  const add = (o, k, y) => { const a = (o[k] ??= [0, 0]); a[0]++; a[1] += y; };
  for (let step = t.next(); step; step = t.next()) {
    t.apply(step);
    if (!t.empty) break;
    const touched = [...(step.place ?? []), ...(step.cross ?? [])].map(([x]) => x), near = new Set(touched.flatMap((x) => [p.cells[x].across, p.cells[x].down]));
    const open = p.runs.map((_, r) => r).filter((r) => t.rest(r).cells.length), hits = new Set(open.filter((r) => one.some((s) => STRATEGIES[s].look(t, r))));
    c.steps++; c.open += open.length; c.gives += hits.size;
    if ([...hits].some((r) => near.has(r))) { c.near++; continue; }
    const next = t.copy().next(); if (next) c.by[next.by] = (c.by[next.by] ?? 0) + 1;
    for (const r of open) { const { cells, ways } = t.rest(r), y = hits.has(r) ? 1 : 0; add(c.empty, Math.min(cells.length, 7), y); add(c.ways, ways.length > 6 ? '7+' : ways.length, y); }
  }
  return c;
}

/** The same stairs for new puzzles of a level, in the order of the lessons. */
const stairs = [['easy strategies', easy], ['slack', ['slack']], ['partner', ['partner']], ['area', ['area']], ['certain', ['must', 'reserved']], ['pair', ['pair']], ['list', ['list']], ['seat', ['seat']], ['areas', ['areas']]];
function levels(random, { rows, level }) {
  const p = rows ? new Puzzle(rows) : makeNow({ ...level, wide: 8, high: 8 }, random); let know = [];
  return stairs.map(([, s]) => { know = sort([...know, ...s]); const t = new Thinker(p, know); t.solve(); return 1 - t.empty / p.cells.length; });
}

const job = { learn, where, levels }[what];
if (!working(job)) {
  if (what === 'levels') {
    const out = await run(import.meta.url, LEVELS.map((level) => ({ level })), { seconds: Number(process.argv[3]) || 25, rounds: 200 });
    console.log(''.padEnd(16), stairs.map(([n]) => n.slice(0, 8).padStart(9)).join('')); LEVELS.forEach((l, i) => console.log(`${l.id} (${out[i].length})`.padEnd(16), stairs.map((_, k) => percent(average(out[i], (x) => x[k])).padStart(9)).join('')));
    process.exit();
  }
  const pool = JSON.parse(fs.readFileSync(new URL('pool.json', import.meta.url))), inputs = Object.entries(pool).flatMap(([kind, list]) => list.map((rows) => ({ kind, rows }))).sort((a, b) => a.rows.join('').localeCompare(b.rows.join(''))), out = await run(import.meta.url, inputs, { rounds: 1 });
  for (const kind of [...Object.keys(pool), 'all']) {
    const l = out.flatMap((x, i) => (inputs[i].kind === kind || kind === 'all' ? x : []));
    if (what === 'learn') {
      const hard = l.filter((x) => x.sets[0] < 1), have = [];
      console.log(`\n${kind.toUpperCase()}: ${hard.length} puzzles. The easy strategies fill ${percent(average(hard, (x) => x.sets[0]))} of the cells.`);
      while (have.length < more.length) {
        const score = more.filter((s) => !have.includes(s)).map((s) => { const at = sets.findIndex((x) => x.length === have.length + 1 && [...have, s].every((y) => x.includes(y))); return { s, fill: average(hard, (x) => x.sets[at]), done: average(hard, (x) => +(x.sets[at] === 1)) }; }).sort((a, b) => b.fill - a.fill);
        console.log(`   ${have.length + 1}. ${score[0].s.padEnd(9)} fills ${percent(score[0].fill).padStart(4)}, finishes ${percent(score[0].done).padStart(4)}   instead: ${score.slice(1).map((x) => `${x.s} ${percent(x.fill)}`).join(', ')}`); have.push(score[0].s);
      }
      console.log('   finished with everything up to:', all.map((s, a) => `${s} ${percent(average(hard, (x) => +(x.stairs[a] === 1)))}`).slice(4).join(', '));
    } else {
      const sum = (f) => l.reduce((s, x) => s + f(x), 0), by = {}; for (const x of l) for (const [s, n] of Object.entries(x.by)) by[s] = (by[s] ?? 0) + n; const cold = Object.values(by).reduce((a, b) => a + b, 0);
      console.log(`\n${kind.toUpperCase()}: ${l.length} puzzles, ${sum((x) => x.steps)} steps. Something new in a run that has just changed: ${percent(sum((x) => x.near) / sum((x) => x.steps))}. In any one run: ${percent(sum((x) => x.gives) / sum((x) => x.open))}.`);
      for (const k of ['empty', 'ways']) { const o = {}; for (const x of l) for (const [m, [a, b]] of Object.entries(x[k])) { (o[m] ??= [0, 0])[0] += a; o[m][1] += b; } console.log(`   if not, runs with this many ${k === 'empty' ? 'empty cells' : 'ways left  '} have something: ${Object.entries(o).map(([m, [a, b]]) => `${m}: ${percent(b / a)}`).join('  ')}`); }
      console.log(`   and it was found by: ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} ${percent(n / cold)}`).join(', ')}`);
    }
  }
  process.exit();
}
