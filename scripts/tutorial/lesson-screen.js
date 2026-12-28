// The screen of a lesson: one page after the other, and at the end what to practise.
import { Puzzle } from '../kakuro/puzzle.js';
import { STRATEGIES } from '../kakuro/strategies.js';
import { plus } from '../kakuro/words.js';
import { Play } from './do-puzzle.js';
import { Task } from './do-task.js';
import { LESSONS, PARTS } from './lessons.js';
import { PICTURES, showClue } from './pictures.js';
import { Screen, TOOLS, button, pad } from './screen.js';

/** The strategies that a lesson adds. The coach does not use any others before. */
const TEACHES = {
  rules: ['single', 'last', 'fixed', 'left', 'home'], slack: ['slack'], partner: ['partner'], area: ['area'], certain: ['must', 'reserved'],
  pair: ['pair'], list: ['list'], seat: ['seat'], areas: ['areas'], whatif: ['whatif'],
};
/** Everything that somebody knows after this lesson, the simplest strategies first. */
export function known(id) {
  const until = LESSONS.findIndex((l) => l.id === id), list = LESSONS.slice(0, until + 1).flatMap((l) => TEACHES[l.id] ?? []);
  return Object.keys(STRATEGIES).filter((s) => list.includes(s));
}

export class LessonScreen extends Screen {
  constructor(game, id) {
    super(game);
    this.lesson = LESSONS.find((l) => l.id === id);
    this.number = LESSONS.indexOf(this.lesson);
    if (this.lesson.drill) game.maker.prepare(...game.exerciseOf(id));   // ready when the lesson is over
    this.show(0);
  }

  /** Shows a page. After the last one comes the end of the lesson. */
  show(k) {
    const { lesson, number } = this, page = lesson.pages[k];
    const dots = lesson.pages.map((_, i) => `<i class="${i < k ? 'was' : i === k ? 'now' : ''}"></i>`).join('');
    this.k = k;
    this.page = page;
    this.desk = this.play = null;
    this.told = false;   // has the tip of this page been read?
    this.frame(`${PARTS[lesson.part].name}, lesson ${number + 1} of ${LESSONS.length}`, lesson.name, `<div class="dots">${dots}</div>`);
    if (!page) return this.end();
    this.ready = !page.do;   // may the player go on?
    this.text.innerHTML = page.text;
    if (page.picture) this.stage.innerHTML = PICTURES[page.picture]();
    else if (page.do?.solve) this.solve(page);
    else this.explain(page);
    this.buttons();
  }

  /** A page with a small board, and often with something to do on it. */
  explain(page) {
    this.desk = new Task(this.stage, page, {
      sounds: this.sounds,
      say: (text, kind) => this.say(text, kind),
      redraw: () => this.list(),
      done: () => { this.sounds.right(); this.ready = true; this.buttons(); },
    });
    this.text.innerHTML = page.text.replace('{story}', this.desk.story);
    this.list();
  }

  /** A page with a whole puzzle. */
  solve(page) {
    this.play = this.desk = new Play(this.stage, new Puzzle(page.rows), {
      allow: known(this.lesson.id),
      trail: page.do.trail,
      cleanNotes: this.game.cleanNotes,
      sounds: this.sounds,
      say: (...all) => this.say(...all),
      changed: () => this.tools(),
      done: () => { this.say(`<b>Solved!</b> ${page.done}`, 'yes'); this.ready = true; this.buttons(); },
    });
  }

  /** All ways to make a clue, if this page has such a list. With `do: { ways }` they are buttons. */
  list() {
    const { ways } = this.desk, pick = this.page.do?.ways;
    if (!ways) return;
    const items = ways.map(({ way, why, out }, i) => {
      const name = pick ? `<button data-do="way" data-arg="${i}">${plus(way)}</button>` : plus(way);
      return out ? `<li class="out">${name}<i>${why}</i></li>` : `<li>${name}</li>`;
    });
    this.text.innerHTML = `${this.page.text}<ul class="ways ${pick ? 'pick' : ''}">${items.join('')}</ul>${this.page.after ?? ''}`;
  }

  buttons() {
    const { ready, page, k, play } = this, task = page.do ?? {}, digits = task.fill || task.order || task.answer;
    let html = '';
    if (!ready && (play || digits)) html += pad();
    if (!ready && play && this.lesson.id !== 'rules') html += TOOLS;
    html += '<div class="nav">';
    if (k) html += button('back', 'Back');
    if (!ready) html += button('hint', play ? 'Hint' : 'Tip', 'wide');
    html += button('next', ready ? 'Next' : 'Skip', ready ? 'main' : '');
    this.low.innerHTML = `${html}</div>`;
    this.tools();
  }

  /** After the last page: the lesson in one sentence, and what to do now. */
  end() {
    const { quiz, drill, id, name, short } = this.lesson, next = LESSONS[this.number + 1], more = drill || id === 'look';
    this.ready = true;
    this.game.finished(id);
    this.stage.innerHTML = `<div class="picture"><h3>${name}${name.endsWith('?') ? ' I' : ', i'}n one sentence</h3><div class="rule big-rule">${short}</div></div>`;
    this.text.innerHTML = quiz || drill
      ? '<p>A strategy only helps when you see at once where it works. That takes some practice, and there is always another exercise.</p>'
      : '<p>That is all for this lesson.</p>';
    let html = '';
    if (quiz) html += button('practise', 'Quick questions', '', 'quiz');
    if (drill) html += button('practise', 'Practise in real puzzles', 'main', 'drill');
    if (id === 'look') html += button('puzzle', 'Play a medium puzzle', 'main', 'medium');
    html += `<div class="nav">${button('back', 'Back')}`;
    html += next ? button('next', `Next lesson: ${next.name}`, more ? 'wide' : 'main') : button('home', 'All lessons', 'wide');
    this.low.innerHTML = `${html}</div>`;
  }

  // ---- What the buttons do ----
  next() {
    const next = LESSONS[this.number + 1];
    if (this.k < this.lesson.pages.length) this.show(this.k + 1); else if (next) this.game.lesson(next.id);
  }
  back() { if (this.k) this.show(this.k - 1); }
  enter() { if (this.ready) this.next(); }
  hint() {
    if (this.ready) return;
    if (!this.play) return this.desk.tip();
    if (this.told || !this.page.tip) return this.play.askHint();
    this.told = true;
    this.say(this.page.tip, 'tip');
  }
  way(i) { this.desk.strike(Number(i)); }
  clue(which) { showClue(this.stage, which); }
  practise(kind) { this.game.practise(this.lesson.id, kind); }
  puzzle(level) { this.game.newPuzzle(level, 8); }
}
