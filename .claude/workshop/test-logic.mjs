// Tests everything that has no pictures: node test-logic.mjs [seconds]
// Each kind of check gets its turn again and again with new random puzzles until the time is up. Nothing here trusts the game's own arithmetic: the plain
// functions below do it once more, slowly and simply.
import fs from 'node:fs'; import { GAME, average, part, run, working } from './lab.mjs'; import { solutions } from './brute.mjs';
const load = (f) => import(`${GAME}${f}.js`);
const [{ digits, setOf, bit, ALL, slack, slackSays, ways, size, total }, { Puzzle }, { Thinker, stuck }, { STRATEGIES, seats }, { makeNow, finish }, { LEVELS, SIZES }, { exercise, boardOf, DRILLS }, coach, words] =
  await Promise.all(['kakuro/sums', 'kakuro/puzzle', 'kakuro/solver', 'kakuro/strategies', 'kakuro/generator', 'kakuro/levels', 'tutorial/drills', 'kakuro/coach', 'kakuro/words'].map(load));

// ---- plain arithmetic, on purpose not taken from the game ----
/** All lists of different digits, in every order, for cells with these possible digits. */
function* orders(can, sum, used = new Set(), done = []) {
  if (done.length === can.length) { if (sum === 0) yield done; return; }
  for (const d of can[done.length]) if (!used.has(d) && d <= sum) yield* orders(can, sum - d, new Set([...used, d]), [...done, d]);
}
const NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9], pool = JSON.parse(fs.readFileSync(new URL('pool.json', import.meta.url))), choose = (random, list) => list[Math.floor(random() * list.length)];
const strange = (text) => /undefined|NaN|\[object|null|  |\.\.|,\.|\s[.,]| ,/.test(text.replace(/<[^>]+>/g, ''));

/** Is this step right, and do its reasons hold? Returns what is wrong with it, or null. `told`: false leaves out the explanation. */
function faults(t, step, told = true) {
  const { puzzle } = t, { solution } = puzzle;
  for (const [c, d] of step.place ?? []) if (solution[c] !== d) return `${step.by} puts a wrong digit`;
  for (const [c, set] of step.cross ?? []) if (set & bit(solution[c])) return `${step.by} crosses out the right digit`;
  if (!(step.place ?? step.cross)?.length) return `${step.by} does nothing`;
  if ((step.cross ?? []).some(([c, set]) => !(t.notes[c] & set))) return `${step.by} crosses out what is gone already`;
  if (!told) return null;
  const x = words.explain(t, step);
  for (const key of ['name', 'idea', 'where', 'text']) if (!x[key] || strange(x[key])) return `${step.by}: strange text in ${key}: ${x[key]}`;
  if (step.by === 'cross') {   // every fact in the explanation is true, and together they leave this digit only
    const [[cell, digit]] = step.place, why = words.whyOnly(t, cell, digit);
    if (why.set !== bit(digit)) return 'cross: the reasons do not lead to the digit';
    if (step.fixed && /allows/.test(why.text)) return `cross: called a crossing, but explained with slack: ${why.text}`;
    for (const { r, set } of why.facts) {
      const { cells, sum } = puzzle.runs[r], there = cells.map((c) => t.digit[c]).filter(Boolean), left = cells.length - there.length, free = NINE.filter((d) => !there.includes(d));
      for (const o of orders(Array(left).fill(free), sum - there.reduce((a, b) => a + b, 0))) if (o.some((d) => !(set & bit(d)))) return `cross: not true: ${why.text}`;
    }
  }
  if (step.by === 'must' || step.by === 'home') {   // the digit really is in all ways, and no other cell can have it
    const [[cell, digit]] = step.place, { cells, sum, used } = t.rest(step.run), free = NINE.filter((d) => !(used & bit(d)));
    for (const o of orders(cells.map(() => free), sum)) if (!o.includes(digit)) return `${step.by}: the digit is not certain`;
    if (cells.some((c) => c !== cell && t.notes[c] & bit(digit))) return `${step.by}: another cell can have it`;
  }
  if (step.by === 'whatif') {   // the short chain really ends in something impossible, and every digit in it follows
    const trial = t.copy(); trial.place(step.cell, step.digit);
    for (const s of step.chain) { if (trial.check()) return 'whatif: goes on after it broke'; const again = trial.look(s.by, s.run); if (JSON.stringify([again?.place, again?.cross]) !== JSON.stringify([s.place, s.cross])) return `whatif: ${s.by} does not follow`; trial.apply(s); }
    if (!trial.check()) return 'whatif: nothing breaks';
  }
  return null;
}

const JOBS = {
  /** Shares out random digits over random notes: the fast version against trying everything. */
  seats(random) {
    let n = 0;
    for (; n < 1500; n++) {
      const k = 2 + Math.floor(random() * 5), way = setOf([...NINE].sort(() => random() - 0.5).slice(0, k)), notes = Array.from({ length: k }, () => NINE.reduce((s, d) => (random() < 0.45 ? s | bit(d) : s), 0));
      const plain = Array(k).fill(0); let any = false;
      for (const o of orders(notes.map((s) => digits(s & way)), total(way))) if (setOf(o) === way) { any = true; o.forEach((d, i) => { plain[i] |= bit(d); }); }
      const quick = seats(notes, way);
      if (any ? !quick || quick.join() !== plain.join() : quick) return { n, wrong: `seats(${notes}, ${way}) says ${quick}, should be ${any ? plain : null}` };
    }
    return { n };
  },
  /** A new puzzle: one solution, solvable with what the level promises, and not without what it promises to need. */
  puzzle(random, { level, cells }) {
    const p = makeNow({ ...level, wide: cells, high: cells }, random), found = solutions(p, 2, 3e6), rows = p.toRows(), name = `${level.id} ${cells}: ${rows.join('/')}`;
    if (!found) return { n: 0, unsure: 1 };
    if (found.length !== 1 || found[0].join() !== p.solution.join()) return { n: 1, wrong: `not one solution: ${name}` };
    if (stuck(p, level.allow)) return { n: 1, wrong: `cannot be solved as promised: ${name}` };
    if (level.need.length && !stuck(p, level.allow.filter((s) => !level.need.includes(s)))) return { n: 1, wrong: `too easy: ${name}` };
    if (p.runs.some((r) => r.cells.length < 2 || r.cells.length > level.longest || new Set(r.cells.map((c) => p.solution[c])).size < r.cells.length)) return { n: 1, wrong: `bad run: ${name}` };
    const dark = rows.map((row) => row.replace(/\d/g, '.'));
    if ([...dark].reverse().map((row) => [...row].reverse().join('')).join() !== dark.join()) return { n: 1, wrong: `not symmetrical: ${name}` };
    return { n: 1 };
  },
  /** Follows a whole solution and checks every single step and its explanation. */
  steps(random, { kind }) {
    const p = new Puzzle(kind ? choose(random, pool[kind]) : makeNow({ ...choose(random, LEVELS), wide: 7, high: 7 }, random).toRows()), plain = new Thinker(p), hinted = new Thinker(p);
    let n = 0; const used = {};
    // The plain solver also takes steps that the coach never shows (it writes down the notes of a clue first), so only the coach has to explain them.
    for (const [t, next] of [[plain, () => plain.next()], [hinted, () => coach.nextStep(hinted)]]) for (let step = next(); step; step = next()) {
      const wrong = faults(t, step, t === hinted);
      if (wrong) return { n, wrong: `${wrong} in ${p.toRows().join('/')}` };
      t.apply(step); n++; if (t === hinted) used[step.by] = (used[step.by] ?? 0) + 1;
    }
    return { n, used, open: hinted.empty ? 1 : 0 };
  },
  /** The coach finishes a puzzle of a level with the strategies of that level, and never speaks of others. */
  coach(random, { level }) {
    const p = makeNow({ ...level, wide: 8, high: 8 }, random), t = new Thinker(p); let n = 0;
    for (let s = coach.nextStep(t, level.allow); s; s = coach.nextStep(t, level.allow)) { n++; const idea = words.ideaOf(s); if (idea !== 'cross' && !level.allow.includes(idea)) return { n, wrong: `${level.id}: speaks of ${idea} in ${p.toRows().join('/')}` }; const wrong = faults(t, s); if (wrong) return { n, wrong }; t.apply(s); }
    return t.empty ? { n, wrong: `${level.id}: stops with ${t.empty} empty cells in ${p.toRows().join('/')}` } : { n };
  },
  /** Asks for help in the middle of a puzzle, with some digits and some notes, and sometimes a mistake. */
  help(random, { level }) {
    const p = makeNow({ ...level, wide: 8, high: 8 }, random), share = random(), filled = p.solution.map((d) => (random() < share ? d : 0)), some = random();
    const notes = p.cells.map((_, c) => (filled[c] || random() < some ? 0 : ALL & ~NINE.reduce((s, d) => (d !== p.solution[c] && random() < 0.4 ? s | bit(d) : s), 0))), t0 = performance.now(), h = coach.help(p, filled, notes), ms = performance.now() - t0;
    if (filled.every(Boolean)) return h.kind === 'done' ? { n: 1 } : { n: 1, wrong: 'does not see that it is finished' };
    if (h.kind !== 'step') return { n: 1, wrong: `no help (${h.kind}) for ${level.id} ${p.toRows().join('/')} ${filled.join('')} ${notes}` };
    const wrong = faults(h.t, h.step);
    if (wrong) return { n: 1, wrong };
    const open = filled.findIndex((d) => !d), bad = [...filled]; bad[open] = (p.solution[open] % 9) + 1;
    const h2 = coach.help(p, bad, notes), lost = [...notes]; lost[open] = ALL & ~bit(p.solution[open]);
    const h3 = coach.help(p, filled, lost);
    if (h2.kind !== 'wrong' || h2.cells.join() !== `${open}`) return { n: 1, wrong: 'does not find the wrong digit' };
    if (h3.kind !== 'lost' || h3.cells[0][0] !== open) return { n: 1, wrong: 'does not find the note that is missing' };
    // An example for why a note may not go yet has to be a real way to fill the run.
    for (const [c, { across, down }] of p.cells.entries()) if (!filled[c]) for (const r of [across, down]) for (const d of digits(h.t.notes[c])) {
      const e = coach.example(h.t, r, c, d), { cells, sum, used } = h.t.rest(r), can = cells.map((x) => (x === c ? [d] : digits(h.t.notes[x] & ~used))), any = !orders(can, sum).next().done;
      if (any !== Boolean(e)) return { n: 1, wrong: 'example: wrong about whether it is possible' };
      if (e && (e.length !== cells.length || new Set(e.map(([, x]) => x)).size < e.length || e.reduce((s, [, x]) => s + x, 0) !== sum || e.some(([x, y]) => !(h.t.notes[x] & bit(y))) || !e.some(([x, y]) => x === c && y === d))) return { n: 1, wrong: 'example: not a real one' };
    }
    return { n: 1, ms };
  },
  /** An exercise: its step has to be found on the board that the player gets. */
  drill(random, { id }) {
    const t0 = performance.now(), e = finish(exercise(id, 6, random)), ms = performance.now() - t0, t = boardOf(e), wrong = faults(t, e.step);
    if (wrong) return { n: 1, wrong: `${id}: ${wrong}` };
    if (t.check()) return { n: 1, wrong: `${id}: impossible board` };
    if (e.digits.some((d, c) => d && d !== e.puzzle.solution[c])) return { n: 1, wrong: `${id}: wrong digit on the board` };
    return { n: 1, ms };
  },
};

const inputs = [
  { job: 'seats' }, ...LEVELS.flatMap((level) => SIZES.map(({ cells }) => ({ job: 'puzzle', level, cells }))), { job: 'steps', kind: 'light' }, { job: 'steps', kind: 'medium' }, { job: 'steps', kind: 'hard' }, { job: 'steps', kind: 'natural' }, { job: 'steps' },
  ...LEVELS.map((level) => ({ job: 'help', level })), ...LEVELS.map((level) => ({ job: 'coach', level })), ...Object.keys(DRILLS).map((id) => ({ job: 'drill', id })),
];
const job = (random, input) => JOBS[input.job](random, input);

if (!working(job)) {
  // The slack rules against every clue there is. This is quick, so it needs no other cores.
  let clues = 0, fixed = 0, trims = 0, nothing = 0, more = 0; const bad = [];
  for (let n = 2; n <= 9; n++) for (let sum = 3; sum <= 45; sum++) {
    const all = [...new Set([...orders(Array(n).fill(NINE), sum)].map((o) => setOf(o)))].sort((a, b) => a - b); if (!all.length) continue;
    clues++; if (all.join() !== [...ways(n, sum)].sort((a, b) => a - b).join()) bad.push(`ways(${n}, ${sum})`);
    const any = all.reduce((x, y) => x | y, 0), must = all.reduce((x, y) => x & y, ALL), s = slackSays(n, sum), limit = s.low ? Math.max(...digits(any)) : Math.min(...digits(any));
    if (limit !== s.limit) bad.push(`limit of ${sum} in ${n}`); if (setOf(s.certain) & ~must) bad.push(`certain digits of ${sum} in ${n}`); if (setOf(s.certain) !== must) more++;
    if (n < 7 && s.slack < 4 && n > 2 && all.length !== [1, 1, 2, 3][s.slack]) bad.push(`number of ways of ${sum} in ${n}`);
    if (all.length === 1) fixed++; else if (size(any) < 9) trims++; else nothing++;
  }
  console.log(`clues ${clues}: ${fixed} fixed, ${trims} leave out digits, ${nothing} allow every digit. The slack rule misses a certain digit in ${more}. ${bad.length ? `WRONG: ${bad.join(', ')}` : 'All rules hold.'}`);
  if (bad.length) process.exitCode = 1;
  const out = await run(import.meta.url, inputs, { seconds: Number(process.argv[2]) || 30, seed: Number(process.env.SEED) || Date.now() % 100000 }), used = {};
  inputs.forEach((input, i) => {
    const list = out[i], wrong = list.filter((x) => x.wrong), n = list.reduce((s, x) => s + x.n, 0), ms = list.flatMap((x) => (x.ms === undefined ? [] : [x.ms]));
    for (const x of list) for (const [k, v] of Object.entries(x.used ?? {})) used[k] = (used[k] ?? 0) + v;
    console.log(`${input.job} ${input.level?.id ?? input.id ?? input.kind ?? ''} ${input.cells ?? ''}`.padEnd(20), `${n} checked`.padStart(15), wrong.length ? `  WRONG ${wrong.length}: ${wrong[0].wrong}` : '  fine', ms.length ? `  ${average(ms).toFixed(0)} ms, 90% ${part(ms, 0.9).toFixed(0)}, longest ${Math.max(...ms).toFixed(0)}` : '', list.some((x) => x.open) ? `  ${list.filter((x) => x.open).length} of ${list.length} not finished` : '', list.some((x) => x.unsure) ? `  ${list.filter((x) => x.unsure).length} too hard to check` : '');
    if (wrong.length || !n) process.exitCode = 1;
  });
  console.log('steps explained:', Object.entries(used).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  process.exit();
}
