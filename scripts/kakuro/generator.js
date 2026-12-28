// Makes new puzzles. First a pattern of dark tiles, then digits, and then it repairs the digits until the solver (solver.js) can finish.
// The solver only takes steps that are proven. So a puzzle it can finish has exactly one solution, and never needs a guess.
// The functions with a * stop at every `yield` and go on when they are asked again. So the game does not freeze while a puzzle is made (see maker.js).
import { Puzzle } from './puzzle.js';
import { Thinker } from './solver.js';
import { size, ways } from './sums.js';

const shuffled = (list, random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };

/**
 * A pattern of white cells and dark tiles that looks the same when you turn it upside down, as in most puzzle books.
 * `longest`: no run is longer than this. `dark`: how much of it is dark, 0.3 is a third or so.
 */
export function* pattern(wide, high, { longest = 5, dark = 0.3 } = {}, random = Math.random) {
  for (;; yield) {
    let grid = Array.from({ length: high }, () => Array(wide).fill(true));
    const all = shuffled(Array.from({ length: wide * high }, (_, i) => [i % wide, Math.floor(i / wide)]), random);
    for (let round = 0; round < 3; round++) for (const [x, y] of all) {
      if (!grid[y][x]) continue;
      const long = reach(grid, x, y, 1, 0) > longest || reach(grid, x, y, 0, 1) > longest;
      if (!long && share(grid) >= dark) continue;
      const next = grid.map((row) => [...row]);
      if (darken(next, x, y) && share(next) < dark + 0.14 && connected(next)) grid = next;
    }
    const fits = grid.every((row, y) => row.every((white, x) => !white || (reach(grid, x, y, 1, 0) <= longest && reach(grid, x, y, 0, 1) <= longest)));
    if (fits && share(grid) >= dark - 0.06) return grid.map((row) => row.map((white) => (white ? '.' : '#')).join(''));
  }
}

const share = (grid) => grid.flat().filter((white) => !white).length / grid.flat().length;

/** How long is the run through this cell, in one direction? */
function reach(grid, x, y, dx, dy) {
  let n = 1;
  for (const s of [1, -1]) for (let i = 1; grid[y + dy * i * s]?.[x + dx * i * s]; i++) n++;
  return n;
}

/** Makes a cell dark, and the one opposite. A neighbour that would be alone in a run becomes dark as well. */
function darken(grid, x, y) {
  const high = grid.length, wide = grid[0].length, list = [[x, y]];
  while (list.length) {
    const [a, b] = list.pop();
    for (const [i, k] of [[a, b], [wide - 1 - a, high - 1 - b]]) {
      if (!grid[k][i]) continue;
      grid[k][i] = false;
      for (const [u, v] of [[i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]]) if (grid[v]?.[u] && (reach(grid, u, v, 1, 0) < 2 || reach(grid, u, v, 0, 1) < 2)) list.push([u, v]);
    }
  }
  return grid.some((row) => row.includes(true));
}

/** Can you walk from every white cell to every other one? */
function connected(grid) {
  const y = grid.findIndex((row) => row.includes(true));
  if (y < 0) return false;
  const seen = grid.map((row) => row.map(() => false)), list = [[grid[y].indexOf(true), y]];
  seen[y][list[0][0]] = true;
  let n = 0;
  while (list.length) {
    const [a, b] = list.pop();
    n++;
    for (const [u, v] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (grid[v]?.[u] && !seen[v][u]) { seen[v][u] = true; list.push([u, v]); }
  }
  return n === grid.flat().filter(Boolean).length;
}

/** Puts random digits into a pattern, so that no digit comes twice in a run. */
export function* fill(rows, random = Math.random) {
  const wide = rows[0].length, high = rows.length;
  for (;; yield) {
    const grid = rows.map((row) => [...row]);
    let fine = true;
    for (let y = 0; y < high && fine; y++) for (let x = 0; x < wide && fine; x++) {
      if (grid[y][x] === '#') continue;
      const taken = new Set();
      for (let i = x - 1; i >= 0 && grid[y][i] !== '#'; i--) taken.add(grid[y][i]);
      for (let i = y - 1; i >= 0 && grid[i][x] !== '#'; i--) taken.add(grid[i][x]);
      const free = '123456789'.split('').filter((d) => !taken.has(d));
      if (free.length) grid[y][x] = free[Math.floor(random() * free.length)]; else fine = false;
    }
    if (fine) return new Puzzle(grid.map((row) => row.join('')));
  }
}

/** Changes the digit of a cell to another one that is not in its two runs. Returns what it was, or 0 if there is no other. */
export function reroll(puzzle, cell, random) {
  const { across, down } = puzzle.cells[cell], taken = new Set([...puzzle.runs[across].cells, ...puzzle.runs[down].cells].map((c) => puzzle.solution[c]));
  const free = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !taken.has(d)), old = puzzle.solution[cell];
  if (!free.length) return 0;
  puzzle.change(cell, free[Math.floor(random() * free.length)]);
  return old;
}

/**
 * Pushes the clues towards the smallest and the largest totals, because those can be made in few ways. It goes on until a clue has `loose` ways
 * on average (1 would be fixed clues only). This is what makes a puzzle easy or hard, more than its size.
 */
export function* tighten(puzzle, loose, random) {
  const { cells, runs } = puzzle, count = (r) => ways(runs[r].cells.length, runs[r].sum).length;
  let now = runs.reduce((sum, _, r) => sum + count(r), 0);
  for (let tries = 0; now > loose * runs.length && tries < cells.length * 80; tries++) {
    const cell = Math.floor(random() * cells.length), { across, down } = cells[cell], before = count(across) + count(down), old = reroll(puzzle, cell, random);
    if (!old) continue;
    const more = count(across) + count(down) - before;
    if (more <= 0 || random() < 0.03) now += more; else puzzle.change(cell, old);
    if (tries % 200 === 199) yield;
  }
  return now / runs.length;
}

/**
 * Makes a puzzle. `allow`: the strategies that are enough to solve it. `need`: a group of strategies without which you get stuck.
 */
export function* make({ wide, high, longest, dark, loose = 9, allow, need = [], patience = 40 }, random = Math.random) {
  const without = allow.filter((s) => !need.includes(s)), stuck = (puzzle, these) => attempt(puzzle, these).empty;
  for (;;) {
    const puzzle = yield* fill(yield* pattern(wide, high, { longest, dark }, random), random);
    yield* tighten(puzzle, loose, random);
    let t = attempt(puzzle, allow), bad = doubt(t);
    // Repair it: another digit where the solver is stuck. Keep it if that is not worse. Now and then keep a worse one too: that gets it out of dead ends, and is five times as fast.
    for (let tries = 0, limit = puzzle.cells.length * patience; bad && tries < limit; tries++) {
      yield;
      const open = t.digit.flatMap((d, i) => (d ? [] : [i])), cell = open[Math.floor(random() * open.length)], old = reroll(puzzle, cell, random);
      if (!old) continue;
      const next = attempt(puzzle, allow), worse = doubt(next);
      if (worse <= bad || random() < 0.02) { t = next; bad = worse; } else puzzle.change(cell, old);
    }
    if (bad) continue;
    // It can be solved. Is it hard enough? If not, change digits as long as it stays solvable.
    let easy = need.length && !stuck(puzzle, without);
    for (let tries = 0; easy && tries < 5 * patience; tries++) {
      yield;
      const cell = Math.floor(random() * puzzle.cells.length), old = reroll(puzzle, cell, random);
      if (old && stuck(puzzle, allow)) puzzle.change(cell, old); else if (old) easy = !stuck(puzzle, without);
    }
    if (!easy) return new Puzzle(puzzle.toRows());
  }
}

const attempt = (puzzle, allow) => { const t = new Thinker(puzzle, allow); t.solve(); return t; };
/** How much is still open: all notes that are left over. */
const doubt = (t) => t.notes.reduce((sum, set, i) => sum + (t.digit[i] ? 0 : size(set)), 0);

/** Lets a function with a * work until it is finished. For tests and tools. */
export function finish(it) { for (;;) { const { done, value } = it.next(); if (done) return value; } }
export const makeNow = (wish, random) => finish(make(wish, random));
