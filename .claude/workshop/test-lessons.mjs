// Checks every page of the lessons: the boards, the marks, what the player has to do, and the arithmetic in the texts. node test-lessons.mjs
import { GAME } from './lab.mjs'; import { solutions } from './brute.mjs';
const load = (f) => import(`${GAME}${f}.js`), [{ LESSONS, PARTS }, { openPage, nameOf, think }, { digits, bit, setOf, ways, ALL, slackSays }, { Thinker, stuck }, { DRILLS }, words, coach, { STRATEGIES }] = await Promise.all(['tutorial/lessons', 'tutorial/pages', 'kakuro/sums', 'kakuro/solver', 'tutorial/drills', 'kakuro/words', 'kakuro/coach', 'kakuro/strategies'].map(load));
let bad = 0, pages = 0, sums = 0; const wrong = (where, what) => { bad++; console.log(`WRONG ${where}: ${what}`); };

/** Which digits can each cell have, if all clues and notes are kept? By trying everything. */
function possible({ puzzle, digits: filled, notes }) {
  const can = puzzle.cells.map((_, c) => (filled[c] ? [filled[c]] : notes[c] ? digits(notes[c]) : digits(ALL))), left = puzzle.runs.map((r) => r.cells.length), sum = puzzle.runs.map((r) => r.sum), used = puzzle.runs.map(() => 0), out = puzzle.cells.map(() => 0), now = [];
  const fits = (r) => puzzle.runs[r].loose || (left[r] ? sum[r] >= left[r] * (left[r] + 1) / 2 && sum[r] <= left[r] * (19 - left[r]) / 2 : sum[r] === 0);
  (function go(c) {
    if (c === can.length) { now.forEach((d, i) => { out[i] |= bit(d); }); return; }
    const { across: a, down: b } = puzzle.cells[c];
    for (const d of can[c]) {
      if ((used[a] | used[b]) & bit(d)) continue;
      for (const r of [a, b]) { left[r]--; sum[r] -= d; used[r] |= bit(d); }
      now[c] = d; if (fits(a) && fits(b)) go(c + 1);
      for (const r of [a, b]) { left[r]++; sum[r] += d; used[r] ^= bit(d); }
    }
  })(0);
  return out;
}

const ORDER = ['single', 'last', 'fixed', 'left', 'home'], TAUGHT = { rules: ORDER, fixed: ORDER, cross: ORDER, left: ORDER, slack: ['slack'], partner: ['partner'], area: ['area'], certain: ['must', 'reserved'], pair: ['pair'], list: ['list'], look: [], seat: ['seat'], areas: ['areas'], whatif: ['whatif'] };
let know = [];
for (const lesson of LESSONS) {
  know = Object.keys(STRATEGIES).filter((s) => know.includes(s) || TAUGHT[lesson.id].includes(s));
  if (!PARTS[lesson.part]) wrong(lesson.id, 'no such part'); if (lesson.drill && !DRILLS[lesson.drill]) wrong(lesson.id, `no exercise ${lesson.drill}`);
  lesson.pages.forEach((page, k) => {
    const where = `${lesson.id} ${k + 1}`, all = [page.text, page.done, page.tip, page.tip2, page.then, page.after].filter(Boolean).join(' '), plain = all.replace(/<[^>]+>/g, ' ');
    pages++;
    for (const [, left, right] of plain.matchAll(/(\d+(?: [+−] \d+)+)(?: \w+)? = (\d+)/g)) { sums++; const value = left.split(' ').reduce(([v, op], x) => (/[+−]/.test(x) ? [v, x] : [op === '−' ? v - x : v + Number(x), op]), [0, '+'])[0]; if (value !== Number(right)) wrong(where, `${left} is ${value}, not ${right}`); }
    if (/ - |--/.test(plain)) wrong(where, 'a hyphen instead of a minus sign');
    if ((all.match(/<p>/g) ?? []).length !== (all.match(/<\/p>/g) ?? []).length || (all.match(/<b[ >]/g) ?? []).length !== (all.match(/<\/b>/g) ?? []).length) wrong(where, 'a tag is not closed');
    if (!page.rows) return;
    let p; try { p = openPage(page); } catch (e) { return wrong(where, `does not open: ${e.message}`); }
    const { puzzle, digits: filled, notes, marks, task } = p, sol = puzzle.solution, name = (c) => nameOf(puzzle, c);
    if (page.rows.some((r) => r.length !== page.rows[0].length)) wrong(where, 'rows of different length');
    for (const r of puzzle.runs) if (new Set(r.cells.map((c) => sol[c])).size < r.cells.length) wrong(where, `a digit twice in the ${r.sum}`);
    if ([...marks.runs, ...marks.gold, ...marks.area, ...marks.out.flat(), ...marks.good.flat()].some((x) => x === undefined)) wrong(where, 'a mark at a place that does not exist');
    notes.forEach((set, c) => { if (set && !(set & bit(sol[c]))) wrong(where, `the notes of ${name(c)} do not have its digit`); });
    if (task?.solve) {
      const s = solutions(puzzle, 2); if (s?.length !== 1) wrong(where, `${s?.length} solutions`);
      if (stuck(puzzle, know)) wrong(where, `cannot be solved with what was taught so far: ${know}`);
      const t = new Thinker(puzzle), used = {}; for (let s = coach.nextStep(t, know); s; s = coach.nextStep(t, know)) { used[s.by] = (used[s.by] ?? 0) + 1; t.apply(s); }
      const need = TAUGHT[lesson.id].filter((s) => !ORDER.includes(s)), without = know.filter((s) => !need.includes(s));
      console.log(`${where.padEnd(12)} ${puzzle.cells.length} cells, ${JSON.stringify(used)}${need.length && !stuck(puzzle, without) ? '   DOES NOT NEED THE LESSON' : ''}`); return;
    }
    const can = possible(p);   // the truth about this board
    for (const [c, set] of marks.out) { if (!page.step && set & can[c]) wrong(where, `${digits(set & can[c])} in ${name(c)} is struck out, but possible`); if (set & bit(sol[c])) wrong(where, 'the right digit is struck out'); if (notes[c] && !(notes[c] & set)) wrong(where, `struck out in ${name(c)}, but not in the notes`); }
    if (task?.fill.length) for (const c of task.fill) if (can[c] !== bit(sol[c])) wrong(where, `${name(c)} can be ${digits(can[c])}`);
    if (task?.cross.length) {
      const want = new Map(task.cross); notes.forEach((set, c) => { const gone = set & ~can[c]; if (gone !== (want.get(c) ?? 0)) wrong(where, `${name(c)}: ${digits(gone)} is impossible, the task says ${digits(want.get(c) ?? 0)}`); });
      const t = think(puzzle, filled, notes); for (const [c, set] of task.cross) for (const d of digits(set)) if (!words.whyNot(t, c, d)) wrong(where, `no reason why ${d} is impossible in ${name(c)}`);
    }
    if (task?.answer && !task.together) { const { cells, sum } = puzzle.runs[0], s = slackSays(cells.length, sum); const right = task.certain ? s.certain : [s.limit]; if (right.length !== 1 || right[0] !== task.answer || s.low === Boolean(task.lowest || task.certain)) wrong(where, `the answer is ${right}`); }
    if (task?.together) { const s = [...new Set(marks.gold.map((c) => sol[c]))].reduce((a, b) => a + b, 0); if (s !== task.answer) wrong(where, `together they make ${s}`); }
    if (task?.ways !== undefined || page.list === 'why') { const r = task?.ways ?? marks.runs[0], t = think(puzzle, filled, notes), out = words.waysOf(t, r), left = out.filter((w) => !w.why).length; if (!left || left === out.length) wrong(where, `${left} of ${out.length} ways are left`); }
  });
}
// The quick questions: many of them, each one checked against all ways to make the clue.
const { QUIZ } = await import(`${GAME}tutorial/quiz.js`), asked = {};
for (const [id, make] of Object.entries(QUIZ)) for (let k = 0; k < 3000 && bad < 20; k++) {
  const page = make(), { puzzle, task } = openPage(page), { cells, sum } = puzzle.runs[0], all = ways(cells.length, sum), any = digits(all.reduce((a, b) => a | b, 0)), must = digits(all.reduce((a, b) => a & b, ALL)), where = `quiz ${id}, ${sum} in ${cells.length}`;
  const right = task.order !== undefined ? all.length === 1 : task.certain ? must.length === 1 && must[0] === task.answer : task.lowest ? any[0] === task.answer && any[0] > 1 : any.at(-1) === task.answer && any.at(-1) < 9;
  if (!right) wrong(where, `answer ${task.answer}, possible ${any}, certain ${must}`); asked[`${id} ${task.certain ? 'certain' : task.lowest ? 'lowest' : task.answer ? 'highest' : 'digits'}`] = (asked[`${id} ${task.certain ? 'certain' : task.lowest ? 'lowest' : task.answer ? 'highest' : 'digits'}`] ?? 0) + 1;
  for (const text of [page.text, page.tip, page.done]) if (/undefined|NaN|null/.test(text)) wrong(where, text);
  for (const [, left, r] of page.done.replace(/<[^>]+>/g, '').matchAll(/(\d+(?: [+−] \d+)+) = (\d+)/g)) { const v = left.split(' ').reduce(([v, op], x) => (/[+−]/.test(x) ? [v, x] : [op === '−' ? v - x : v + Number(x), op]), [0, '+'])[0]; if (v !== Number(r)) wrong(where, page.done); }
}
console.log('quick questions', JSON.stringify(asked));
console.log(`${LESSONS.length} lessons, ${pages} pages, ${sums} calculations in the texts. ${bad ? `${bad} WRONG` : 'All fine.'}`); process.exitCode = bad ? 1 : 0;
