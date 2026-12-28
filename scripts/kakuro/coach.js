// The coach looks at a board as it is now and finds the simplest step a person could take next.
import { ALL, bit, digits, only, size } from './sums.js';
import { Thinker } from './solver.js';
import { STRATEGIES } from './strategies.js';

/** The digits that a clue allows in its empty cells, judged by the clue alone and by what is filled in already. */
export const allowed = (t, r) => t.rest(r).ways.reduce((a, b) => a | b, 0);
/** The digits that both clues of a cell allow. These are the notes everybody would write down first. */
export const clueNotes = (t, cell) => { const { across, down } = t.puzzle.cells[cell]; return allowed(t, across) & allowed(t, down); };
/** Writes down these notes, without bringing back what is crossed out already. */
export function refresh(t) { t.puzzle.cells.forEach((_, c) => { if (!t.digit[c]) t.cross(c, ALL & ~clueNotes(t, c)); }); }

/** What anybody sees in a clue: the digits of a fixed sum, and otherwise everything that is not used up yet. */
const plain = (t, r) => { const { ways, used } = t.rest(r); return ways.length === 1 ? ways[0] : ALL & ~used; };

/**
 * The easiest cell with only one digit left: { by, place, across, down, effort, fixed }. `cross` if that follows from its two clues, `single` if it is
 * because of the notes. `fixed` is a crossing that needs no slack.
 */
function crossing(t) {
  let best = null;
  t.puzzle.cells.forEach(({ across, down }, c) => {
    if (t.digit[c] || size(t.notes[c]) !== 1) return;
    const byClues = size(clueNotes(t, c)) === 1, fixed = size(plain(t, across) & plain(t, down)) === 1;
    const many = Math.max(t.rest(across).ways.length, t.rest(down).ways.length);
    const effort = !byClues ? 50 : fixed ? Math.min(many, 2) : many + 1;   // two fixed sums are the easiest to see
    if (!best || effort < best.effort) best = { by: byClues ? 'cross' : 'single', place: [[c, only(t.notes[c])]], across, down, effort, fixed };
  });
  return best;
}

/**
 * The next step for somebody who first fills in what follows from the clues alone, and then does everything that needs notes.
 * `allow`: the strategies that may be used.
 */
export function nextStep(t, allow = Object.keys(STRATEGIES)) {
  refresh(t);
  if (t.check()) return null;
  const last = t.next(['last']);
  if (last) return last;
  const best = crossing(t), hard = best?.by === 'cross' && !best.fixed && !allow.includes('slack');
  return (!hard && best) || t.next(allow.filter((s) => s !== 'single')) || best;
}

/**
 * Help for a board: { kind, ... }.
 *   'wrong': these digits are wrong { cells }       'lost': the right digit of these cells was crossed out { cells: [[cell, digit]] }
 *   'step':  what to do next { step, t }            'done': nothing is left to do           'none': no idea (does not happen in puzzles of the generator)
 * `notes` has 0 where nothing is written down. `allow`: the strategies it may use. If they are not enough, it uses all of them.
 */
export function help(puzzle, filled, notes, allow) {
  const wrong = filled.flatMap((d, c) => (d && d !== puzzle.solution[c] ? [c] : []));
  if (wrong.length) return { kind: 'wrong', cells: wrong };
  const lost = notes.flatMap((set, c) => (!filled[c] && set && !(set & bit(puzzle.solution[c])) ? [[c, puzzle.solution[c]]] : []));
  if (lost.length) return { kind: 'lost', cells: lost };
  const t = new Thinker(puzzle);
  filled.forEach((d, c) => { if (d) t.place(c, d); });
  if (!t.empty) return { kind: 'done' };
  notes.forEach((set, c) => { if (set && !filled[c]) t.cross(c, ALL & ~set); });
  const step = nextStep(t, allow) ?? nextStep(t);
  return step ? { kind: 'step', step, t } : { kind: 'none' };
}

/** Shares out a set of digits over cells with these notes, one each: [[place in the list, digit]], or null if that is impossible. */
export function share(notes, set, i = 0) {
  if (i === notes.length) return [];
  for (const d of digits(set & notes[i])) {
    const more = share(notes, set & ~bit(d), i + 1);
    if (more) return [[i, d], ...more];
  }
  return null;
}

/** An example of how a run can be filled with this digit in this cell: [[cell, digit]], or null if that is impossible. Shows somebody why a note may not go yet. */
export function example(t, r, cell, digit) {
  const { cells, ways } = t.rest(r), others = cells.filter((c) => c !== cell), notes = others.map((c) => t.notes[c]);
  for (const way of ways) {
    const rest = way & bit(digit) && share(notes, way & ~bit(digit));
    if (rest) return [[cell, digit], ...rest.map(([i, d]) => [others[i], d])];
  }
  return null;
}
