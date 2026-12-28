// Solves a Kakuro the way a person with a pencil does: one small step after the other, and always the simplest one it can find.
// It only looks at the clues, never at the solution. So everything it finds can be explained, and a puzzle it finishes has one solution only.
import { ALL, bit, only, size, ways } from './sums.js';
import { STRATEGIES } from './strategies.js';

const ANY = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(bit);   // a cell without a clue can be anything

export class Thinker {
  /** `allow`: the names of the strategies it knows, the simplest first (see strategies.js). */
  constructor(puzzle, allow = Object.keys(STRATEGIES)) {
    this.puzzle = puzzle;
    this.allow = allow;
    this.digit = puzzle.cells.map(() => 0);       // what is filled in, 0 is empty
    this.notes = puzzle.cells.map(() => ALL);     // the digits that are still possible, as a set
    this.turn = puzzle.runs.map(() => 1);         // goes up when something in a run changes, so that nothing is looked at twice for no reason
    this.changes = 0;
    this.seen = {};
    this.known = [];
    this.empty = puzzle.cells.length;
    this.broken = null;                           // set when something cannot be: { cell } without a digit, or { run } that cannot make its clue
    this.order = puzzle.runs.map((_, r) => r).sort((a, b) => puzzle.runs[a].cells.length - puzzle.runs[b].cells.length);   // people begin with the short ones
  }

  /** The same thoughts once more, to try something out. */
  copy() {
    const t = new Thinker(this.puzzle, this.allow);
    Object.assign(t, { digit: [...this.digit], notes: [...this.notes], turn: [...this.turn], empty: this.empty, changes: this.changes, order: this.order });
    for (const name in this.seen) t.seen[name] = Array.isArray(this.seen[name]) ? [...this.seen[name]] : this.seen[name];
    return t;
  }

  /** What is left of a run: its empty cells, what they have to make together, the digits that are used up, and all ways to do it. */
  rest(r) {
    if (this.known[r]?.turn === this.turn[r]) return this.known[r];
    const run = this.puzzle.runs[r], cells = [];
    let { sum } = run, used = 0;
    for (const c of run.cells) if (this.digit[c]) { sum -= this.digit[c]; used |= bit(this.digit[c]); } else cells.push(c);
    return (this.known[r] = { turn: this.turn[r], cells, sum, used, ways: run.loose ? ANY : cells.length ? ways(cells.length, sum, used) : [] });
  }

  touch(cell) { const { across, down } = this.puzzle.cells[cell]; this.turn[across]++; this.turn[down]++; this.changes++; }

  /** Fills in a digit. No other cell in its two runs can have it any more. */
  place(cell, digit) {
    if (this.digit[cell]) return;
    if (!(this.notes[cell] & bit(digit))) { this.broken ??= { cell }; return; }
    this.digit[cell] = digit;
    this.notes[cell] = bit(digit);
    this.empty--;
    this.touch(cell);
    const { across, down } = this.puzzle.cells[cell];
    for (const r of [across, down]) for (const c of this.puzzle.runs[r].cells) if (c !== cell) this.cross(c, bit(digit));
  }

  /** Crosses out notes. */
  cross(cell, set) {
    if (!(this.notes[cell] & set)) return;
    this.notes[cell] &= ~set;
    if (!this.notes[cell]) this.broken ??= { cell };
    this.touch(cell);
  }

  /** Looks at a single run with one strategy. */
  look(by, run) { const step = STRATEGIES[by].look(this, run); return step && { by, run, ...step }; }

  /** The next step: { by, run, place: [[cell, digit]], cross: [[cell, set]], ... }. null when it knows nothing more. */
  next(allow = this.allow) {
    for (const name of allow) {
      const { look, whole } = STRATEGIES[name];
      if (whole) {   // looks at more than one run at a time
        if (this.seen[name] === this.changes) continue;
        const step = look(this);
        if (step) return { by: name, ...step };
        this.seen[name] = this.changes;
        continue;
      }
      const seen = this.seen[name] ??= [];
      for (const r of this.order) {
        if (seen[r] === this.turn[r]) continue;
        const step = this.look(name, r);
        if (step) return step;
        seen[r] = this.turn[r];
      }
    }
    return null;
  }

  apply({ place = [], cross = [] }) {
    for (const [cell, set] of cross) this.cross(cell, set);
    for (const [cell, digit] of place) this.place(cell, digit);
  }

  /** Goes on until it is finished or stuck. Returns all steps. */
  solve(allow) {
    const steps = [];
    while (this.empty && !this.broken) {
      const step = this.next(allow);
      if (!step) break;
      this.apply(step);
      steps.push(step);
    }
    return steps;
  }

  /** Is there something that cannot be right? Only happens after a wrong digit. */
  check() {
    if (this.broken) return this.broken;
    for (let r = 0; r < this.puzzle.runs.length; r++) {
      const { cells, sum, ways } = this.rest(r);
      if (this.puzzle.runs[r].loose) continue;
      if (cells.length ? !ways.length : sum !== 0) return (this.broken = { run: r });
    }
    return null;
  }

  /** The only digit that is left in a cell, or 0. */
  sure(cell) { return size(this.notes[cell]) === 1 ? only(this.notes[cell]) : 0; }
}

/** How far do you get with these strategies? 0 is finished, otherwise the number of cells that stay empty. */
export function stuck(puzzle, allow) {
  const t = new Thinker(puzzle, allow);
  t.solve();
  return t.empty;
}
