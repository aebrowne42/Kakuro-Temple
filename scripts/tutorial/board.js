// Draws a Kakuro on the screen and says what was clicked. What happens then is decided by whoever made the board: do-task.js, do-drill.js or do-puzzle.js.
const NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export class Board {
  /**
   * `place` is the element that it fills. `digits` and `notes` stay with whoever made the board: change them there and call draw().
   * `marks` is what lights up: { runs, gold, area, bad } are lists, { out, good } are [[cell, set of notes]], and { ghost } is [[cell, digit]] in grey
   * (with `numbers`, they are numbered). `most`: the biggest size of a cell.
   */
  constructor(place, puzzle, { digits, notes, marks = {}, most = 66, onCell, onClue }) {
    Object.assign(this, { place, puzzle, digits, notes, marks, onCell, onClue, most });
    this.chosen = -1;
    this.struck = puzzle.cells.map(() => 0);   // notes that the player has just crossed out, they stay visible
    this.faint = [];                           // notes that nobody wrote down, for hints
    this.near = [];                            // runs that are lit a little
    this.twice = new Set();                    // cells with a digit that is in a run twice
    this.state = [];                           // for every clue: '', 'full' or 'wrong'
    const { runs, wide, high, at } = puzzle, clues = new Map();
    runs.forEach((run, r) => { if (!run.loose) clues.set(`${run.x},${run.y}`, { ...clues.get(`${run.x},${run.y}`), [run.across ? 'across' : 'down']: r }); });
    // The first column and the first row only hold clues. Small examples may not need them.
    const left = runs.some((r) => !r.loose && r.x === 0) ? 0 : 1, top = runs.some((r) => !r.loose && r.y === 0) ? 0 : 1;
    this.wide = wide + 1 - left;
    this.high = high + 1 - top;
    const notesOf = NINE.map((d) => `<i>${d}</i>`).join(''), clueHtml = ([way, r]) => `<button class="clue ${way}" data-run="${r}"><span>${runs[r].sum}</span></button>`;
    let html = '';
    for (let y = top; y <= high; y++) for (let x = left; x <= wide; x++) {
      const cell = at.get(`${x},${y}`), clue = Object.entries(clues.get(`${x},${y}`) ?? {});
      html += cell !== undefined ? `<div class="cell" data-cell="${cell}"><b></b><span>${notesOf}</span></div>` : `<div class="tile">${clue.map(clueHtml).join('')}</div>`;
    }
    place.innerHTML = `<div class="board" style="--wide:${this.wide}">${html}</div>`;
    this.el = place.firstChild;
    this.cells = [...this.el.querySelectorAll('.cell')].sort((a, b) => a.dataset.cell - b.dataset.cell);
    this.clues = [...this.el.querySelectorAll('.clue')];
    this.el.onpointerdown = (e) => {
      const clue = e.target.closest('.clue'), cell = e.target.closest('.cell');
      if (clue) this.onClue?.(Number(clue.dataset.run));
      if (!cell) return;
      const box = cell.getBoundingClientRect(), third = (at, from, size) => Math.min(2, Math.max(0, Math.floor((at - from) / size * 3)));
      this.onCell?.(Number(cell.dataset.cell), third(e.clientY, box.top, box.height) * 3 + third(e.clientX, box.left, box.width) + 1);   // and the note under the mouse
    };
    new ResizeObserver(() => this.fit()).observe(place);
    this.fit();
    this.draw();
  }

  /** Makes it as big as its place allows. */
  fit() {
    const { clientWidth, clientHeight } = this.place, u = parseFloat(getComputedStyle(this.place).getPropertyValue('--u')) || 1;   // see GROW in style.js
    this.el.style.setProperty('--s', `${Math.max(18, Math.floor(Math.min(this.most * u, (clientWidth - 6) / this.wide - 1, (clientHeight - 6) / this.high - 1)))}px`);
  }

  draw() {
    const { puzzle, digits, notes, marks } = this, lit = new Set(marks.runs);
    const out = new Map(marks.out), good = new Map(marks.good), ghost = new Map(marks.ghost), order = marks.numbers ? [...ghost.keys()] : [];
    this.cells.forEach((el, c) => {
      const { across, down } = puzzle.cells[c], digit = digits[c] || ghost.get(c) || 0, small = digit ? 0 : notes[c] || this.faint[c] || 0;
      const names = {
        'on-across': lit.has(across), 'on-down': lit.has(down), near: this.near.includes(across) || this.near.includes(down), chosen: c === this.chosen, faint: !notes[c],
        gold: marks.gold?.includes(c), area: marks.area?.includes(c), bad: marks.bad?.includes(c), ghost: !digits[c] && ghost.has(c), twice: this.twice.has(c),
      };
      el.className = `cell ${Object.keys(names).filter((n) => names[n]).join(' ')}`;
      el.firstChild.textContent = digit || '';
      el.dataset.n = order.indexOf(c) > 0 ? order.indexOf(c) : '';
      el.lastChild.childNodes.forEach((note, i) => {
        const b = 1 << i;
        if (small & b) note.className = out.get(c) & b ? 'out' : good.get(c) & b ? 'good' : 'on';
        else note.className = !digit && this.struck[c] & b ? 'struck' : '';
      });
    });
    for (const el of this.clues) {
      const r = Number(el.dataset.run), light = lit.has(r) ? 'lit' : this.near.includes(r) ? 'near' : '';
      el.className = `clue ${puzzle.runs[r].across ? 'across' : 'down'} ${this.state[r] ?? ''} ${light}`;
    }
  }

  /** Marks the clues that are finished or cannot be right any more, and digits that are twice in a run. */
  check() {
    this.twice.clear();
    this.puzzle.runs.forEach(({ cells, sum, loose }, r) => {
      const now = cells.map((c) => this.digits[c]).filter(Boolean), made = now.reduce((a, b) => a + b, 0), full = now.length === cells.length;
      for (const c of cells) if (this.digits[c] && now.filter((d) => d === this.digits[c]).length > 1) this.twice.add(c);
      this.state[r] = loose ? '' : made > sum || (full && made !== sum) ? 'wrong' : full ? 'full' : '';
    });
  }

  /** Goes to the next white cell in this direction. */
  move(dx, dy) {
    const { cells, at, wide, high } = this.puzzle;
    if (this.chosen < 0) { this.chosen = 0; return; }
    let { x, y } = cells[this.chosen];
    for (x += dx, y += dy; x > 0 && y > 0 && x <= wide && y <= high; x += dx, y += dy) if (at.has(`${x},${y}`)) { this.chosen = at.get(`${x},${y}`); return; }
  }

  /** A cell shakes its head, or a new digit pops up. */
  shake(c) { this.cells[c]?.animate({ transform: ['none', 'translateX(-5px)', 'translateX(5px)', 'translateX(-3px)', 'none'] }, 260); }
  pop(c) { this.cells[c]?.firstChild.animate({ transform: ['scale(.5)', 'scale(1.18)', 'none'] }, 200); }
}
