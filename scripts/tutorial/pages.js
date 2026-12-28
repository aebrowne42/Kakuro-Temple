// Turns the short texts of a lesson page (see lessons.js) into a board: names such as a1 and a1> become numbers of cells and runs.
import { ALL, only, setOf } from '../kakuro/sums.js';
import { Puzzle } from '../kakuro/puzzle.js';
import { Thinker } from '../kakuro/solver.js';
import { nextStep, refresh } from '../kakuro/coach.js';
import { explain } from '../kakuro/words.js';

const names = (text = '') => text.split(' ').filter(Boolean);
export const cellAt = (puzzle, name) => puzzle.at.get(`${'abcdefghijkl'.indexOf(name[0]) + 1},${name.slice(1)}`);
export const nameOf = (puzzle, cell) => `${'abcdefghijkl'[puzzle.cells[cell].x - 1]}${puzzle.cells[cell].y}`;
export const cellsAt = (puzzle, text) => names(text).map((n) => cellAt(puzzle, n));
export const runsAt = (puzzle, text) => names(text).map((n) => puzzle.cells[cellAt(puzzle, n.slice(0, -1))][n.endsWith('>') ? 'across' : 'down']);
const setsAt = (puzzle, sets = {}) => Object.entries(sets).map(([n, d]) => [cellAt(puzzle, n), setOf([...String(d)].map(Number))]);

/** The board as the solver sees it. Cells without notes can be anything that the clues allow. */
export function think(puzzle, digits, notes) {
  const t = new Thinker(puzzle);
  digits.forEach((d, c) => { if (d) t.place(c, d); });
  notes.forEach((set, c) => { if (set && !digits[c]) t.cross(c, ALL & ~set); });
  refresh(t);
  return t;
}

/** Opens a page: { puzzle, digits, notes, marks, story, task }. `marks` is what lights up, in the same form as in words.js. */
export function openPage({ rows, given, notes, show = {}, do: task = null, step }) {
  const puzzle = new Puzzle(rows), at = (text) => cellsAt(puzzle, text), sets = (list) => setsAt(puzzle, list);
  const shown = new Set(given === 'all' ? puzzle.cells.keys() : at(given)), digits = puzzle.solution.map((d, c) => (shown.has(c) ? d : 0));
  const small = puzzle.cells.map(() => 0);
  for (const [c, set] of sets(notes)) small[c] = set;
  const ghost = sets(show.ghost).map(([c, set]) => [c, only(set)]);
  let story = '', marks = { runs: runsAt(puzzle, show.lit), gold: at(show.gold), area: at(show.area), out: sets(show.strike), good: sets(show.good), ghost, bad: [] };
  if (step) {   // what the coach would show and say
    const t = think(puzzle, digits, small), x = explain(t, nextStep(t));
    marks = { ...marks, ...x.marks };
    story = x.text;
  }
  return { puzzle, digits, notes: small, marks, story, task: task && {
    ...task, fill: at(task.fill), cross: sets(task.cross), order: task.order && runsAt(puzzle, task.order)[0], ways: task.ways && runsAt(puzzle, task.ways)[0],
  } };
}
