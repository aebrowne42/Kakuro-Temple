// An exercise (see drills.js): the player finds one step in a real puzzle, and hears why something is not right.
import { ALL, bit, only, size } from '../kakuro/sums.js';
import { Board } from './board.js';
import { clueNotes } from '../kakuro/coach.js';
import { DRILLS, boardOf } from './drills.js';
import { STRATEGIES } from '../kakuro/strategies.js';
import { explain, stillPossible, whyNot } from '../kakuro/words.js';
import { follow } from '../kakuro/whatif.js';

export class Drill {
  /** `e` comes from exercise() in drills.js. `done(alone)` is called at the end, `alone` is false when the player had to be shown. */
  constructor(place, e, { say, done, sounds }) {
    Object.assign(this, { e, say, done, sounds, digits: [...e.digits], over: false, shown: 0 });
    this.start = boardOf(e);
    this.notes = e.notes ? this.start.notes.map((set, c) => (e.digits[c] ? 0 : set)) : e.digits.map(() => 0);
    this.board = new Board(place, e.puzzle, { digits: this.digits, notes: this.notes, most: 80, onCell: (c, d) => this.click(c, d) });
    this.crossing = Boolean(e.step.cross);
    // The same strategy may work in several places. Any of them is fine.
    const { by } = e.step, { look, whole } = STRATEGIES[by] ?? {};
    this.goals = this.crossing && !whole ? e.puzzle.runs.map((_, run) => ({ by, run, ...look(this.start, run) })).filter((step) => step.cross) : [e.step];
  }

  get ask() { return DRILLS[this.e.id].ask; }
  now() { return boardOf({ puzzle: this.e.puzzle, digits: this.digits, notes: this.e.notes && this.notes.map((set, c) => set || (this.digits[c] ? 0 : ALL)) }); }

  click(c, digit) {
    if (this.over) return;
    if (this.crossing && this.notes[c] & bit(digit)) this.crossOut(c, digit); else this.choose(c);
  }
  choose(c) { if (!this.digits[c]) { this.board.chosen = c; this.around(); } }
  move(dx, dy) { this.board.move(dx, dy); this.around(); }
  around() { const at = this.e.puzzle.cells[this.board.chosen]; this.board.near = at && !this.shown ? [at.across, at.down] : []; this.board.draw(); }

  type(digit) {
    const c = this.board.chosen;
    if (this.over || c < 0 || this.digits[c]) return;
    if (this.crossing) { if (this.notes[c] & bit(digit)) this.crossOut(c, digit); } else this.fill(c, digit);
  }

  wrong(c, text) { this.sounds.no(); this.board.shake(c); this.say(text, 'no'); }

  fill(c, digit) {
    const { puzzle, step, id } = this.e, t = this.now(), other = whyNot(t, c, digit);
    if (digit !== puzzle.solution[c]) return this.wrong(c, other ?? `Nothing speaks against the ${digit} yet, but it is not certain either. Look for a better place.`);
    const mine = step.place[0][0] === c, sure = mine || size(t.notes[c]) === 1 || size(clueNotes(t, c)) === 1 || this.certain(t, c, digit);
    if (!sure && id !== 'area') return this.wrong(c, 'That is right, but it does not follow in one step. Look for a cell where you can be sure at once.');
    this.digits[c] = digit;
    const found = mine ? step : size(clueNotes(t, c)) === 1 ? { by: 'cross', place: [[c, only(clueNotes(t, c))]] } : null;
    this.end(found, c);
  }
  /** Is there a run that needs this digit, and has no other cell for it? */
  certain(t, c, digit) {
    const { across, down } = this.e.puzzle.cells[c];
    return [across, down].some((r) => {
      const { cells, ways } = t.rest(r);
      return ways.length && ways.every((w) => w & bit(digit)) && cells.every((x) => x === c || !(t.notes[x] & bit(digit)));
    });
  }

  crossOut(c, digit) {
    const t = this.now(), { step } = this.e, has = (goal) => goal.cross.some(([x, set]) => x === c && set & bit(digit));
    let fine = has(step) || whyNot(t, c, digit);
    if (!fine && (step.runs || step.by === 'whatif')) fine = follow(t, c, digit, 40);   // these look at more than one run, so other notes may go too
    if (!fine) return this.wrong(c, stillPossible(t, c, digit) ?? `The ${digit} is still possible here.`);
    this.notes[c] &= ~bit(digit);
    this.board.struck[c] |= bit(digit);
    this.sounds.cross();
    const left = this.goals.map((goal) => goal.cross.reduce((sum, [x, set]) => sum + size(this.notes[x] & set), 0));   // so many notes are still there
    const done = left.indexOf(0), begun = this.goals.findIndex(has);
    if (done >= 0) return this.end(this.goals[done]);
    this.board.draw();
    this.say(begun >= 0 ? `Right. ${left[begun] === 1 ? 'One more note' : `${left[begun]} more notes`} can go there.` : 'Right, that one can go too.', 'yes');
  }

  end(step, c) {
    this.over = true;
    this.board.near = [];
    this.board.chosen = -1;
    const x = step && explain(this.start, step);
    if (x) this.board.marks = x.marks;
    this.say(`<b>Right!</b> ${x ? x.text : 'That follows as well.'}`, 'yes');
    if (c !== undefined) { this.sounds.put(); this.board.draw(); this.board.pop(c); } else this.board.draw();
    this.done(!this.shown);
  }

  /** First where to look, then everything. */
  tip() {
    if (this.over) return;
    const x = explain(this.start, this.e.step);
    this.board.marks = this.shown++ ? x.marks : { runs: x.marks.runs };
    this.board.near = [];
    this.say(this.shown > 1 ? x.text : x.where, 'tip');
    this.board.draw();
  }
}
