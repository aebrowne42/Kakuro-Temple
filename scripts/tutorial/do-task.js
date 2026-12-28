// What the player has to do on a page of a lesson (`do` in lessons.js), and what is said about it.
import { bit, largest, size, smallest } from '../kakuro/sums.js';
import { Board } from './board.js';
import { openPage, think } from './pages.js';
import { share } from '../kakuro/coach.js';
import { a, clue, count, plus, stillPossible, waysOf, whyNot } from '../kakuro/words.js';

export class Task {
  /** `say(text, kind)` shows something: kind is 'yes', 'no' or 'tip'. `redraw` is called when the list of ways changes, `done` when everything is right. */
  constructor(place, page, { say, redraw, done, sounds }) {
    Object.assign(this, openPage(page), { page, say, redraw, sounds });
    this.finish = () => { this.over = true; say(page.done, 'yes'); done(); };
    this.over = !this.task;
    this.board = new Board(place, this.puzzle, { digits: this.digits, notes: this.notes, marks: this.marks, most: 92, onCell: (c, d) => this.click(c, d) });
    this.listed = this.task?.ways ?? (page.list ? this.marks.runs[0] : undefined);   // the run whose ways are written down
    if (this.listed !== undefined) this.ways = waysOf(this.now(), this.listed).map((w) => ({ ...w, out: page.list === 'why' && Boolean(w.why) }));
    const first = this.task?.fill[0] ?? this.puzzle.runs[this.task?.order]?.cells[0];
    if (first !== undefined) this.choose(first);
  }

  /** The board as the solver sees it now. */
  now() { return think(this.puzzle, this.digits, this.notes); }
  /** Is it time to cross out notes? First the list, if there is one. */
  get crossing() { return this.task?.cross.length && !this.ways?.some((w) => w.why && !w.out); }

  click(c, digit) {
    if (this.over) return;
    if (this.crossing) { if (this.notes[c] & bit(digit)) this.crossOut(c, digit); else this.choose(c); } else this.choose(c);
  }
  choose(c) { if (!this.digits[c]) { this.board.chosen = c; this.board.draw(); } }
  move(dx, dy) { this.board.move(dx, dy); this.board.draw(); }

  type(digit) {
    const { task, board } = this, c = board.chosen;
    if (this.over || !task) return;
    if (task.answer) this.answer(digit);
    else if (this.crossing) { if (this.notes[c] & bit(digit)) this.crossOut(c, digit); } else if (task.order !== undefined) this.anyOrder(c, digit);
    else if (task.fill.length && c >= 0) this.fill(c, digit);
  }

  wrong(c, text) { this.sounds.no(); this.board.shake(c); this.say(text, 'no'); }
  put(c, digit) { this.digits[c] = digit; this.sounds.put(); this.say(); this.board.draw(); this.board.pop(c); }

  fill(c, digit) {
    const { task, puzzle } = this;
    if (this.digits[c]) return;
    if (!task.fill.includes(c)) return this.wrong(c, 'This cell cannot be known yet. Look at the golden one.');
    if (digit !== puzzle.solution[c]) return this.wrong(c, whyNot(this.now(), c, digit) ?? `Nothing speaks against ${a(digit)} yet, but is it certain?`);
    this.put(c, digit);
    const next = task.fill.find((x) => !this.digits[x]);
    if (next === undefined) return this.finish();
    this.choose(next);
  }

  /** Here only the digits count, not their order. */
  anyOrder(c, digit) {
    const { cells, sum } = this.puzzle.runs[this.task.order], right = cells.map((x) => this.puzzle.solution[x]);
    if (this.digits.includes(digit)) return this.wrong(this.digits.indexOf(digit), `The ${digit} is there already.`);
    if (!right.includes(digit)) return this.wrong(c, `There is no way to make ${sum} in ${count(cells.length, 'cell')} with ${a(digit)}.`);
    this.put(c, digit);
    const next = cells.find((x) => !this.digits[x]);
    if (next === undefined) this.finish(); else this.choose(next);
  }

  /** A question with one digit as its answer. */
  answer(digit) {
    const { task, puzzle } = this, { cells, sum } = puzzle.runs[0], rest = cells.length - 1, others = `the other ${count(rest, 'cell')} would have to make ${sum - digit}`;
    if (digit === task.answer) { this.sounds.put(); this.finish(); return; }
    this.sounds.no();
    if (task.together) return this.say(`Not ${digit}. ${this.page.tip}`, 'no');
    if (task.certain) {
      const without = waysOf(this.now(), 0).find((w) => !(w.way & bit(digit)));
      return this.say(`You can do without ${a(digit)}: ${plus(without.way)}.`, 'no');
    }
    if (sum - digit < smallest(rest)) return this.say(`With ${a(digit)}, ${others}. They need at least ${smallest(rest)}.`, 'no');
    if (sum - digit > largest(rest)) return this.say(`With ${a(digit)}, ${others}. They can make ${largest(rest)} at most.`, 'no');
    this.say(`${digit} fits, but there is a ${task.lowest ? 'lower' : 'higher'} one.`, 'no');
  }

  crossOut(c, digit) {
    const { task, board, notes } = this, t = this.now();
    if (!whyNot(t, c, digit)) return this.wrong(c, stillPossible(t, c, digit));
    notes[c] &= ~bit(digit);
    board.struck[c] |= bit(digit);
    this.sounds.cross();
    board.draw();
    const left = task.cross.reduce((sum, [x, set]) => sum + size(notes[x] & set), 0);
    if (left) this.say(`Right. ${left === 1 ? 'One more' : `${left} more`} can go.`, 'yes'); else this.finish();
  }

  /** Strikes out a way to make the clue, or says how it would work. */
  strike(i) {
    const w = this.ways[i];
    if (this.over || w.out || this.task?.ways === undefined) return;
    if (!w.why) {
      const t = this.now(), { cells } = t.rest(this.listed), order = share(cells.map((c) => t.notes[c]), w.way);
      this.sounds.no();
      return this.say(`This one is possible: ${order.map(([, d]) => d).join(' + ')}, in this order.`, 'no');
    }
    w.out = true;
    this.sounds.cross();
    const left = this.ways.some((x) => x.why && !x.out);
    if (left) this.say(`Right, ${w.why}.`, 'yes'); else if (this.crossing) this.say(this.page.then, 'yes'); else this.finish();
    this.redraw();
  }

  tip() { if (!this.over) this.say(this.ways && this.crossing ? this.page.tip2 : this.page.tip ?? `Look at ${clue(this.now(), this.marks.runs[0])}.`, 'tip'); }
}
