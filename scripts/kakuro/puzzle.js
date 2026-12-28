// A Kakuro: the white cells, and the runs they are in. No pictures in here.

/**
 * `rows` is a list of texts such as ['#97', '898']. A digit is a white cell and its solution, everything else is a dark tile.
 * The clues are not written down: they follow from the digits. The row and the column of tiles around the puzzle come by themselves.
 */
export class Puzzle {
  constructor(rows) {
    this.rows = rows;
    this.wide = rows[0].length;
    this.high = rows.length;
    this.cells = [];      // { x, y, across, down }: its place, counted from 1, and the numbers of its two runs
    this.runs = [];       // { across, cells, sum, x, y, loose }: x and y are the place of the tile with the clue. `loose`: a single cell, has no clue. Only in small examples
    this.solution = [];   // the right digit of every cell
    this.at = new Map();  // which cell is at 'x,y'
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (!/[1-9]/.test(c)) return;
      this.at.set(`${x + 1},${y + 1}`, this.cells.length);
      this.cells.push({ x: x + 1, y: y + 1, across: -1, down: -1 });
      this.solution.push(Number(c));
    }));
    this.cells.forEach(({ x, y }, i) => {
      if (!this.at.has(`${x - 1},${y}`)) this.addRun(i, true);
      if (!this.at.has(`${x},${y - 1}`)) this.addRun(i, false);
    });
  }

  addRun(first, across) {
    const { x, y } = this.cells[first], cells = [], number = this.runs.length;
    for (let i = first, n = 0; i !== undefined; n++, i = this.at.get(across ? `${x + n},${y}` : `${x},${y + n}`)) {
      cells.push(i);
      this.cells[i][across ? 'across' : 'down'] = number;
    }
    this.runs.push({ across, cells, sum: cells.reduce((sum, i) => sum + this.solution[i], 0), x: across ? x - 1 : x, y: across ? y : y - 1, loose: cells.length < 2 });
  }

  /** The number of the run that crosses run `r` in a cell. */
  other(cell, r) { const { across, down } = this.cells[cell]; return across === r ? down : across; }

  /** Puts another digit into the solution. The two clues follow. */
  change(cell, digit) {
    const more = digit - this.solution[cell], { across, down } = this.cells[cell];
    this.solution[cell] = digit;
    this.runs[across].sum += more;
    this.runs[down].sum += more;
  }

  /** The puzzle as a list of texts again, to save it. */
  toRows() { return this.rows.map((row, y) => [...row].map((c, x) => { const i = this.at.get(`${x + 1},${y + 1}`); return i === undefined ? '#' : this.solution[i]; }).join('')); }
}
