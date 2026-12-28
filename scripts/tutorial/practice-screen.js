// The practice screen: one exercise after the other for a single strategy, or quick questions about clues.
import { Drill } from './do-drill.js';
import { Task } from './do-task.js';
import { LESSONS } from './lessons.js';
import { QUIZ } from './quiz.js';
import { Screen, button, pad } from './screen.js';

export class PracticeScreen extends Screen {
  /** `kind`: 'drill' for places in real puzzles, 'quiz' for quick questions. */
  constructor(game, id, kind) {
    super(game);
    this.id = id;
    this.kind = kind;
    this.lesson = LESSONS.find((l) => l.id === id);
    this.right = 0;   // how many were right without help
    this.another();
  }

  /** The next exercise. */
  another() {
    this.ready = this.helped = false;
    this.desk = null;
    this.frame(this.kind === 'quiz' ? 'Quick questions' : 'Practice', this.lesson.name, this.score());
    if (this.kind === 'quiz') this.ask(); else this.drill();
  }

  ask() {
    const page = QUIZ[this.id]();
    this.text.innerHTML = page.text;
    this.desk = new Task(this.stage, page, {
      sounds: this.sounds,
      say: (text, kind) => this.say(text, kind),
      redraw: () => {},
      done: () => this.done(!this.helped),
    });
    this.buttons();
  }

  /** Exercises are made in the background, so usually one is ready. */
  drill() {
    const { maker } = this.game, wish = this.game.exerciseOf(this.id);
    this.stage.innerHTML = '<div class="wait"><i></i>Looking for a good one</div>';
    this.buttons();
    maker.get(...wish, (exercise) => {
      this.desk = new Drill(this.stage, exercise, {
        sounds: this.sounds,
        say: (text, kind) => this.say(text, kind),
        done: (alone) => this.done(alone),
      });
      this.text.innerHTML = `<p>${this.desk.ask}</p>${this.desk.crossing ? '<p class="keys">Click a note to cross it out.</p>' : ''}`;
      this.buttons();
      maker.prepare(...wish);   // the next one
    });
  }

  score() {
    const { goal } = this.game, n = Math.min(this.right, goal);
    const dots = Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'was' : ''}"></i>`).join('');
    return `${n} of ${goal} right without help<div class="dots">${dots}</div>`;
  }

  /** `alone`: without help. */
  done(alone) {
    if (alone) this.right++;
    this.ready = true;
    this.sounds.right();
    this.sub.innerHTML = this.score();
    if (this.right >= this.game.goal) this.game.practised(this.id, this.kind);
    this.buttons();
  }

  buttons() {
    const { desk, ready, lesson } = this, enough = this.right >= this.game.goal, next = LESSONS[LESSONS.indexOf(lesson) + 1];
    let html = '';
    if (desk && !ready && !desk.crossing) html += pad();
    html += `<div class="nav">${button('lesson', 'Lesson', '', lesson.id)}`;
    if (desk && !ready && !(desk.shown > 1)) html += button('hint', desk.shown ? 'Explain it' : 'Tip', 'wide');
    html += !ready ? button('another', 'Skip') : enough ? button('another', 'One more', 'wide') : button('another', 'Next one', 'main');
    html += '</div>';
    if (ready && enough) {
      if (this.kind === 'quiz' && lesson.drill) html += button('practise', 'Now in real puzzles', 'main');
      else if (next) html += button('lesson', `Next lesson: ${next.name}`, 'main', next.id);
    }
    this.low.innerHTML = html;
  }

  // ---- What the buttons do ----
  hint() {
    if (!this.desk || this.ready) return;
    this.helped = true;
    this.desk.tip();
    this.buttons();
  }
  enter() { if (this.ready) this.another(); }
  practise() { this.game.practise(this.id, 'drill'); }
}
