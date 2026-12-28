// The puzzle screen: makes a new puzzle, or goes on with the one that was begun.
import { LEVELS } from '../kakuro/levels.js';
import { puzzleOf } from '../kakuro/maker.js';
import { Puzzle } from '../kakuro/puzzle.js';
import { IDEAS } from '../kakuro/words.js';
import { Play } from './do-puzzle.js';
import { LESSONS } from './lessons.js';
import { Screen, TOOLS, button, pad } from './screen.js';

export class PuzzleScreen extends Screen {
  /** `saved`: { level, cells, rows, digits, notes, wiped, asked } of a puzzle that was begun, or only { level, cells } for a new one. */
  constructor(game, saved) {
    super(game);
    this.level = LEVELS.find((l) => l.id === saved.level) ?? LEVELS[0];
    this.size = saved.cells;
    this.frame(`Puzzle, ${this.size} by ${this.size}`, this.level.name, 'One moment');
    // The intro goes away while the coach speaks, see style.js.
    this.text.innerHTML = `
      <div class="intro">
        <p>${this.level.about}. Click a clue to see all ways to make it.</p>
        <p class="keys">Keys: arrows and 1 to 9, with Shift as a note. N notes, Z undo, H hint.</p>
      </div>`;
    if (saved.rows) return void this.open(new Puzzle(saved.rows), saved);
    this.stage.innerHTML = '<div class="wait"><i></i>Making a new puzzle</div>';
    game.maker.get(...puzzleOf(this.level, this.size), (puzzle) => this.open(puzzle));
  }

  open(puzzle, saved) {
    this.old = Boolean(saved);
    this.play = this.desk = new Play(this.stage, puzzle, {
      saved,
      allow: this.level.allow,
      cleanNotes: this.game.cleanNotes,
      sounds: this.sounds,
      say: (...all) => this.say(...all),
      changed: () => this.changed(),
      done: () => this.done(),
    });
    this.low.innerHTML = `${pad()}${TOOLS}<div class="nav">${button('hint', 'Hint', 'wide')}</div>`;
    this.changed();
    this.game.maker.prepare(...puzzleOf(this.level, this.size));   // the next one
  }

  /** After every move: keep it, so that nobody loses a puzzle by closing the game. A new one only replaces the old one when something is filled in. */
  changed() {
    const { left, puzzle, before, digits, notes, wiped, asked } = this.play;
    this.sub.textContent = `${left} of ${puzzle.cells.length} cells to go`;
    this.tools();
    if (this.old || before.length) this.game.keep({ level: this.level.id, cells: this.size, rows: puzzle.toRows(), digits, notes, wiped, asked });
  }

  /** Solved: which strategies did it need, and which one did the coach have to explain most often? */
  done() {
    const { play, level, game } = this, harder = LEVELS[LEVELS.indexOf(level) + 1];
    const steps = play.needed().filter(([by]) => by !== 'single').map(([by, n]) => `${IDEAS[by].name} <b>${n}</b>`).join(', ');
    const [most] = Object.entries(play.asked).sort((x, y) => y[1] - x[1]), lesson = most && LESSONS.find((l) => l.id === IDEAS[most[0]].lesson);
    game.keep(null);
    game.solved(level.id);
    this.sub.textContent = 'Solved';
    this.text.innerHTML = '';
    this.say(`<b>Solved!</b> It can be done like this: ${steps}.<br><br>${lesson ? `The coach helped you most with <b>${lesson.name}</b>.` : 'And the coach did not have to explain a single strategy.'}`, 'yes');
    let html = '';
    if (lesson?.drill) html += button('practise', `Practise ${lesson.name}`, '', lesson.id);
    if (harder) html += button('newPuzzle', `Try ${harder.name}`, '', harder.id);
    this.low.innerHTML = html + button('newPuzzle', `Another ${level.name} one`, 'main', level.id);
  }

  // ---- What the buttons do ----
  hint() { this.play?.askHint(); }
  newPuzzle(level) { this.game.newPuzzle(level, this.size); }
  practise(id) { this.game.practise(id, 'drill'); }
}
