// Area sums. Take some across runs and the down runs that cover the same cells. Both add up the same digits, so if their clues
// do not make the same total, the difference is in the cells that only one side counts: the ones that stick out.
// Cells that are filled in already do not matter: they are subtracted from both sides. So a big puzzle falls apart into small areas while you solve it.
import { bit, digits, setOf, ways } from './sums.js';

/** The smallest area where exactly `out` cells stick out, and that tells something new. `most`: how many runs somebody can keep in mind. */
export function area(t, out, most = 9) {
  const { puzzle } = t, side = new Int8Array(puzzle.runs.length);   // 1: this run belongs to the area, -1: it does not, 0: not decided yet
  const empty = (r) => t.rest(r).cells, crossing = (r, what) => empty(r).filter((c) => side[puzzle.other(c, r)] === what).length;
  let best = null;
  puzzle.runs.forEach((run, r) => { if (run.loose) side[r] = -1; });

  /** Takes the first cell whose other run is not decided, and tries both: leave that run out (then the cell sticks out), or take it in. */
  function grow(runs, sticking) {
    for (const r of runs) for (const c of empty(r)) {
      const other = puzzle.other(c, r);
      if (side[other]) continue;
      side[other] = -1;
      const more = crossing(other, 1);
      if (sticking + more <= out) grow(runs, sticking + more);
      if (runs.length + 1 < (best ? best.runs.length : most + 1)) {
        side[other] = 1;
        const lost = crossing(other, -1);
        if (sticking + lost <= out) grow([...runs, other], sticking + lost);
      }
      side[other] = 0;
      return;
    }
    if (runs.length > 1 && sticking === out) best = conclude(t, runs, side) ?? best;
  }

  for (let r = 0; r < side.length; r++) {
    if (empty(r).length && !side[r]) { side[r] = 1; grow([r], crossing(r, -1)); }
    side[r] = -1;   // all areas with this run have been looked at
  }
  return best;
}

const union = (sets) => sets.reduce((a, b) => a | b, 0);
/** The digits that go with the notes of another cell to make a sum. */
const partners = (notes, sum) => setOf(digits(notes).map((d) => sum - d).filter((d) => d > 0 && d < 10));

/** The runs in the order in which one reads them: across from top to bottom, then down from left to right. */
function inOrder(puzzle, runs) {
  const place = ({ across, x, y }) => (across ? y * 100 + x : 10000 + x * 100 + y);
  return [...runs].sort((a, b) => place(puzzle.runs[a]) - place(puzzle.runs[b]));
}

/** What an area says about the cells that stick out. null if that is nothing new. */
function conclude(t, runs, side) {
  const { puzzle } = t, total = (across) => runs.reduce((sum, r) => sum + (puzzle.runs[r].across === across ? t.rest(r).sum : 0), 0);
  const across = total(true), down = total(false), plus = [], minus = [];
  for (const r of runs) for (const c of t.rest(r).cells) if (side[puzzle.other(c, r)] === -1) (puzzle.runs[r].across ? plus : minus).push(c);
  const found = { runs: inOrder(puzzle, runs), across, down, plus, minus }, more = across - down;

  if (plus.length + minus.length === 1) {
    const cell = plus[0] ?? minus[0], digit = Math.abs(more);
    return t.notes[cell] & bit(digit) && digit === (plus.length ? more : -more) ? { place: [[cell, digit]], ...found } : null;
  }
  const cross = [], trim = (cell, keep) => { const gone = t.notes[cell] & ~keep; if (gone) cross.push([cell, gone]); };
  if (plus.length && minus.length) {   // one on each side: the two cells differ by a fixed number
    if (plus.length > 1 || minus.length > 1) return null;
    trim(plus[0], setOf(digits(t.notes[minus[0]]).map((d) => d + more).filter((d) => d > 0 && d < 10)));
    trim(minus[0], setOf(digits(t.notes[plus[0]]).map((d) => d - more).filter((d) => d > 0 && d < 10)));
    return cross.length ? { cross, ...found, differ: more } : null;
  }
  // All on the same side: together they make the difference.
  const cells = plus.length ? plus : minus, sum = Math.abs(more), at = puzzle.cells[cells[0]];
  const run = [at.across, at.down].find((r) => cells.every((c) => puzzle.runs[r].cells.includes(c)));
  if (run === undefined) {
    if (cells.length > 2) return null;
    const [a, b] = cells;
    trim(a, partners(t.notes[b], sum));
    trim(b, partners(t.notes[a], sum));
    return cross.length ? { cross, ...found, make: sum } : null;
  }
  // They are in the same run. So the area cuts that run into two short ones, each with a clue of its own.
  const rest = t.rest(run), others = rest.cells.filter((c) => !cells.includes(c));
  if (!others.length) return null;
  for (const [group, clue] of [[cells, sum], [others, rest.sum - sum]]) for (const c of group) {
    const fits = union(ways(group.length, clue, rest.used));
    trim(c, group.length === 2 ? fits & partners(t.notes[group.find((x) => x !== c)], clue) : fits);
  }
  return cross.length ? { cross, ...found, make: sum, cut: run, others, rest: rest.sum - sum } : null;
}
