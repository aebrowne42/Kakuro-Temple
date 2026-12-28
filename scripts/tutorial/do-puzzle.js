// Playing a whole puzzle: digits, notes, taking back, and the coach. Used by the puzzle screen and by the last page of most lessons.
import { ALL, bit, setOf } from '../kakuro/sums.js';
import { Board } from './board.js';
import { think } from './pages.js';
import { clueNotes, help, nextStep } from '../kakuro/coach.js';
import { Thinker } from '../kakuro/solver.js';
import { a, cap, clueInfo, count, explain, ideaOf, stillPossible } from '../kakuro/words.js';

const title = (name) => `<b>${name}${name.endsWith('?') ? '' : '.'}</b>`;

export class Play {
  /**
   * `saved`: { digits, notes, wiped, asked } of a puzzle that was begun. `allow`: the strategies that the coach may use.
   * `trail`: lights up the runs that have just changed.
   * `say(text, kind, buttons)` shows something, `changed` is called after every move, `done` when it is solved.
   */
  constructor(place, puzzle, { saved, allow, trail = false, cleanNotes = true, say, changed = () => {}, done, sounds }) {
    Object.assign(this, { puzzle, allow, trail, cleanNotes, say, changed, done, sounds });
    this.digits = saved?.digits ?? puzzle.cells.map(() => 0);
    this.notes = saved?.notes ?? puzzle.cells.map(() => 0);
    this.wiped = saved?.wiped ?? {};   // for every digit: the notes that went away because of it, to bring them back when it is taken out
    this.asked = saved?.asked ?? {};   // how often the coach had to explain which strategy
    this.before = [];                  // for taking back
    this.pencil = false;               // are digits written as notes?
    this.hint = null;                  // what the coach is explaining: { stage, kind, ... }
    this.board = new Board(place, puzzle, { digits: this.digits, notes: this.notes, most: 80, onCell: (c, d) => this.click(c, d), onClue: (r) => this.look(r) });
    this.board.check();
    this.board.draw();
  }

  get left() { return this.digits.filter((d) => !d).length; }
  now() { return think(this.puzzle, this.digits, this.notes); }

  // ---- What the player does ----

  click(c, digit) {
    if (this.over) return;
    // With the pencil, a second click writes the note under the mouse, or crosses it out.
    if (this.pencil && this.board.chosen === c && !this.digits[c]) this.type(digit); else this.choose(c);
  }
  choose(c) { this.board.chosen = c; this.around(); }
  move(dx, dy) { this.board.move(dx, dy); this.around(); }
  around() { const at = this.puzzle.cells[this.board.chosen]; if (!this.hint) this.board.near = at ? [at.across, at.down] : []; this.board.draw(); }

  /** `other`: the other way round than the pencil says (with Shift). */
  type(digit, other = false) {
    const c = this.board.chosen;
    if (this.over || c < 0) return;
    if (this.pencil !== other) {
      if (this.digits[c]) return;
      this.remember();
      this.notes[c] ^= bit(digit);
      this.sounds.cross();
      return this.update();
    }
    this.remember();
    if (this.digits[c] === digit) { this.clear(c); this.sounds.cross(); return this.update(); }
    this.put(c, digit);
    this.update();
  }

  put(c, digit) {
    this.clear(c);
    const from = this.cleanNotes ? this.beside(c).filter((x) => this.notes[x] & bit(digit)) : [];
    this.wiped[c] = { own: this.notes[c], from };
    this.digits[c] = digit;
    this.notes[c] = 0;
    for (const x of from) this.notes[x] &= ~bit(digit);
    this.last = c;
    this.sounds.put();
    this.board.pop(c);
  }
  runsOf(c) { const { across, down } = this.puzzle.cells[c]; return [across, down]; }
  /** The other cells in its two runs. */
  beside(c) { return this.runsOf(c).flatMap((r) => this.puzzle.runs[r].cells).filter((x) => x !== c); }

  /** Takes a digit out of a cell. The notes that went away because of it come back. */
  clear(c) {
    const digit = this.digits[c], { own = 0, from = [] } = this.wiped[c] ?? {};
    if (!digit) return;
    this.digits[c] = 0;
    delete this.wiped[c];
    for (const [x, set] of [[c, own], ...from.map((x) => [x, bit(digit)])]) {
      const used = setOf(this.beside(x).map((y) => this.digits[y]).filter(Boolean));
      if (!this.digits[x]) this.notes[x] |= set & ~used;
    }
  }

  erase() {
    const c = this.board.chosen;
    if (this.over || c < 0 || !(this.digits[c] || this.notes[c])) return;
    this.remember();
    if (this.digits[c]) this.clear(c); else this.notes[c] = 0;
    this.sounds.cross();
    this.update();
  }

  toggleNotes() { this.pencil = !this.pencil; this.changed(); }

  remember() { this.before.push({ digits: [...this.digits], notes: [...this.notes], wiped: { ...this.wiped } }); if (this.before.length > 300) this.before.shift(); }
  undo() {
    const old = this.before.pop();
    if (!old || this.over) return;
    this.digits.splice(0, Infinity, ...old.digits);   // the same lists, because the board uses them too
    this.notes.splice(0, Infinity, ...old.notes);
    this.wiped = old.wiped;
    this.sounds.cross();
    this.update();
  }

  /** Writes everything that the clues allow into the empty cells. Notes that are crossed out already stay crossed out. */
  writeNotes() {
    if (this.over) return;
    this.remember();
    const t = this.now();
    this.puzzle.cells.forEach((_, c) => { if (!this.digits[c]) this.notes[c] = clueNotes(t, c) & (this.notes[c] || ALL) || clueNotes(t, c); });
    this.sounds.put();
    this.update();
  }

  /** After every change. */
  update() {
    const { board, puzzle } = this;
    this.clearHint();
    board.check();
    if (this.trail && this.last !== undefined && this.digits[this.last]) board.marks = { runs: this.runsOf(this.last) };
    this.around();
    this.changed();
    if (this.digits.every((d, c) => d === puzzle.solution[c])) this.finish();
    else if (!this.left) this.say('Every cell is full, but something does not add up. The clues that are wrong are marked. Shall I look?', 'tip', [['hint', 'Look']]);
  }

  finish() {
    this.over = true;
    Object.assign(this.board, { chosen: -1, near: [], marks: {} });
    this.board.draw();
    this.sounds.solved();
    this.board.cells.forEach((el, i) => el.animate({ transform: ['none', 'translateY(-6px)', 'none'] }, { duration: 380, delay: i * 14 }));
    this.done();
  }

  /** Which strategies did this puzzle need? The coach plays it from the beginning and counts: [[name of a lesson strategy, how often]]. */
  needed() {
    const t = new Thinker(this.puzzle), count = {};
    for (let s = nextStep(t, this.allow); s; s = nextStep(t, this.allow)) { const by = ideaOf(s); count[by] = (count[by] ?? 0) + 1; t.apply(s); }
    return Object.entries(count).sort((x, y) => y[1] - x[1]);
  }

  // ---- The coach ----

  /** Shows what can be said about a clue. */
  look(r) {
    if (this.over) return;
    this.clearHint();
    this.board.near = [];
    this.board.marks = { runs: [r] };
    this.board.draw();
    this.say(clueInfo(this.now(), r), 'info');
  }

  clearHint() { this.hint = null; this.board.marks = {}; this.board.faint = []; this.say(); }

  /** Every call says a little more: where to look, which strategy, and then everything. */
  askHint() {
    if (this.over) return;
    this.hint ??= { stage: 0, ...help(this.puzzle, this.digits, this.notes, this.allow) };
    const { hint, board } = this, stage = ++hint.stage;
    board.near = [];
    board.chosen = -1;
    if (hint.kind === 'wrong') this.showWrong(hint, stage);
    else if (hint.kind === 'lost') this.showLost(hint);
    else if (hint.kind === 'step') this.showStep(hint, stage);
    board.draw();
  }

  showWrong({ cells }, stage) {
    const one = cells.length === 1;
    if (stage === 1) return this.say(`${cap(count(cells.length, 'digit'))} ${one ? 'is' : 'are'} not right. Do you want to find ${one ? 'it' : 'them'} yourself?`, 'tip', [['hint', 'Show me']]);
    this.board.marks = { bad: cells };
    this.say(`${one ? 'It is the cell' : 'They are the cells'} with the ✕.`, 'tip', [['takeOut', 'Take out']]);
  }

  showLost({ cells: [[c, digit]] }) {
    const t = think(this.puzzle, this.digits, this.notes.map((set, x) => (x === c ? set | bit(digit) : set)));
    const why = stillPossible(t, c, digit)?.replace('Not yet: the', 'The') ?? `It can still be ${a(digit)}.`;
    this.board.marks = { gold: [c] };
    this.say(`A note is missing in the golden cell. ${why}`, 'tip', [['putBack', 'Put it back']]);
  }

  showStep({ step, t }, stage) {
    const x = explain(t, step), { board } = this;
    this.hint.x = x;
    if (stage === 1) {   // only where to look: a run or an area, otherwise a cell
      board.marks = step.runs || step.run !== undefined ? { runs: x.marks.runs } : { gold: x.marks.gold };
      return this.say(x.where, 'tip', [['hint', 'Which strategy?']]);
    }
    if (stage === 2) {   // the strategy, and from here on it counts as help
      const idea = ideaOf(step);
      this.asked[idea] = (this.asked[idea] ?? 0) + 1;
      this.changed();
      board.marks = { runs: x.marks.runs, gold: step.place && x.marks.gold };
      return this.say(`${title(x.name)} ${x.idea}`, 'tip', [['hint', 'Explain it']]);
    }
    board.marks = x.marks;
    board.faint = t.notes.map((set, c) => (t.digit[c] || this.crossesOut(step) ? set : 0));
    this.say(`${title(x.name)} ${x.text}`, 'tip', [['doIt', step.place ? 'Fill it in' : 'Cross it out']]);
  }
  /** Then the notes matter, so they are shown even if nobody wrote them down. */
  crossesOut(step) { return Boolean(step.cross) || ['must', 'home', 'single'].includes(step.by); }

  /** Does what the coach has explained. */
  doIt() {
    const { step, t } = this.hint ?? {};
    if (!step) return;
    this.remember();
    for (const [c, set] of step.cross ?? []) { this.notes[c] = t.notes[c] & ~set; this.last = c; }
    for (const [c, digit] of step.place ?? []) this.put(c, digit);
    this.sounds.put();
    this.update();
  }
  takeOut() { const { cells } = this.hint; this.remember(); for (const c of cells) this.clear(c); this.sounds.cross(); this.update(); }
  putBack() { const [[c, digit]] = this.hint.cells; this.remember(); this.notes[c] |= bit(digit); this.sounds.put(); this.update(); }
}
