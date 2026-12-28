// The main script: shows one screen after the other, passes on clicks and keys, and keeps what the player has reached.
import { Script, input, save, ui } from 'spritez';
import { Maker } from './kakuro/maker.js';
import { exercise } from './tutorial/drills.js';
import { HomeScreen } from './tutorial/home-screen.js';
import { LessonScreen } from './tutorial/lesson-screen.js';
import { ROUTINE, lantern, showClue } from './tutorial/pictures.js';
import { PracticeScreen } from './tutorial/practice-screen.js';
import { PuzzleScreen } from './tutorial/puzzle-screen.js';
import { button } from './tutorial/screen.js';
import { Sounds } from './tutorial/sounds.js';
import { STYLE } from './tutorial/style.js';

export default class Tutorial extends Script {
  static props = {
    sound: true,
    cleanNotes: true,     // a digit that is filled in is crossed out in the notes of its two runs
    goal: 5,              // so many exercises have to be right before the game suggests to go on
    exerciseSize: 6,      // how big the puzzles in the exercises are, in cells
    background: 6,        // milliseconds of every frame for making puzzles while somebody plays (a frame has 16)
    waiting: 24,          // the same while somebody waits for one
  };

  start() {
    this.progress = { done: {}, practised: {}, solved: {}, level: 'medium', size: 8, muted: false, ...save.get('progress', {}) };
    this.begun = save.get('puzzle', null);   // the puzzle that is not finished yet
    this.sounds = new Sounds(this.sound && !this.progress.muted, (seconds, fn) => this.after(seconds, fn));
    this.maker = new Maker();
    this.page = ui.html('kakuro', `<style>${STYLE}</style><div class="kakuro"></div>`, { at: 'screen' }).querySelector('.kakuro');
    this.page.onclick = (e) => this.click(e.target);
    this.page.onmouseover = (e) => {   // the table of clues also answers without a click
      const clue = e.target.closest('.lantern button');
      if (clue) this.act('clue', clue.dataset.arg);
    };
    this.home();
  }

  click(target) {
    const b = target.closest('[data-do]');
    if (b) {
      b.blur();   // otherwise the space bar would press it again
      this.act(b.dataset.do, b.dataset.arg);
    } else if (target.matches('.sheet')) this.closeSheet();
  }

  /** Does what a button says. The screen knows most of them, some belong to the puzzle on it, and the rest is here. */
  act(name, arg) {
    const who = [this.sheetEl && this.onSheet, this.screen, this.screen.play, this].find((x) => typeof x?.[name] === 'function');
    who?.[name](arg);
  }

  update() {
    this.maker.slice = this.maker.waited ? this.waiting : this.background;
    this.maker.work();
    for (const key of input.justDown) {
      const digit = /^(?:numpad)?([1-9])$/.exec(key)?.[1];
      if (key === 'escape') this.closeSheet();
      else if (this.sheetEl) continue;   // the cheat sheet keeps all other keys to itself
      else if (digit) this.screen.digit?.(digit, input.held('shift'));
      else this.screen.key?.(key);
    }
  }

  // ---- The screens ----
  show(make) {
    this.maker.forget();
    this.screen = null;
    this.screen = make();
  }
  home() { this.show(() => new HomeScreen(this)); }
  lesson(id) { this.show(() => new LessonScreen(this, id)); }
  practise(id, kind) { this.show(() => new PracticeScreen(this, id, kind)); }
  goOn() { this.show(() => new PuzzleScreen(this, this.begun)); }
  newPuzzle(level, size) {
    Object.assign(this.progress, { level, size });
    this.store();
    this.show(() => new PuzzleScreen(this, { level, cells: size }));
  }
  /** What to ask the maker for to get an exercise for a lesson: a name and the wish. */
  exerciseOf(id) { return [`drill ${id}`, () => exercise(id, this.exerciseSize)]; }

  // ---- What is kept when the game is closed ----
  store() { save.set('progress', this.progress); }
  finished(id) { this.progress.done[id] = true; this.store(); }
  practised(id, kind) { this.progress.practised[`${id} ${kind}`] = true; this.store(); }
  solved(level) { this.progress.solved[level] = (this.progress.solved[level] ?? 0) + 1; this.store(); }
  keep(puzzle) { this.begun = puzzle; save.set('puzzle', puzzle); }

  mute() {
    this.sounds.on = !this.sounds.on;
    this.progress.muted = !this.sounds.on;
    this.store();
    this.page.querySelector('[data-do=mute]').textContent = `Sound ${this.sounds.on ? 'on' : 'off'}`;
  }

  // ---- The cheat sheet lies on top of the other screens ----
  sheet() {
    this.closeSheet();
    this.sheetEl = document.createElement('div');
    this.sheetEl.className = 'sheet';
    this.sheetEl.innerHTML = `<div>
      <div class="head"><h2>Cheat sheet</h2>${button('closeSheet', 'Close', 'main')}</div>
      <div class="cols">
        <div><h3>Where to look, in this order</h3>${ROUTINE}</div>
        <div>
          <h3>All clues, by number of cells</h3>${lantern()}
          <div class="answer">Click a clue to see all ways to make it.</div>
          <div class="rule">
            Slack = how far a clue is from the smallest or the largest total.<br>
            Highest digit = cells + slack. Certain: 1 up to cells − slack.<br>
            Near the largest total: the same, counted down from the 9.
          </div>
        </div>
      </div>
    </div>`;
    this.page.append(this.sheetEl);
    this.onSheet = { closeSheet: () => this.closeSheet(), clue: (which) => showClue(this.sheetEl, which) };
  }
  closeSheet() {
    this.sheetEl?.remove();
    this.sheetEl = null;
  }
}
