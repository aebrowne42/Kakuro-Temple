// The start page: all lessons, and new puzzles.
import { LEVELS, SIZES } from '../kakuro/levels.js';
import { puzzleOf } from '../kakuro/maker.js';
import { LESSONS, PARTS } from './lessons.js';
import { button } from './screen.js';
import { ROOF } from './style.js';

export class HomeScreen {
  constructor(game) {
    this.game = game;
    this.draw();
  }

  draw() {
    const { page, progress, begun, maker } = this.game, { level, size, solved } = progress;
    const now = LEVELS.find((l) => l.id === level);
    maker.prepare(...puzzleOf(now, size));   // begins to make one while the player is still choosing
    page.innerHTML = `
      <div class="gate">${ROOF}<div class="beam"></div><h1>Kakuro Temple</h1></div>
      <div class="home">
        <div class="halls">${PARTS.map((part, i) => this.part(part, i)).join('')}</div>
        <div class="choose">
          <h2>Puzzles</h2>
          <div class="line">Always new, always with one solution</div>
          <div class="row">${LEVELS.map((l) => button('level', l.name, l === now ? 'on' : '', l.id)).join('')}</div>
          <div class="about">${now.about}. ${solved[level] ? `Solved so far: ${solved[level]}.` : ''}</div>
          <div class="row">${SIZES.map(({ name, cells }) => button('size', name, cells === size ? 'on' : '', cells)).join('')}</div>
          ${button('start', 'New puzzle', begun ? '' : 'main')}
          ${begun ? button('goOn', 'Go on with yours', 'main') : ''}
        </div>
        <div class="hint-line">
          <span>
            New to Kakuro? Begin with <button class="inline" data-do="lesson" data-arg="rules">the rules</button>.
            Easy puzzles work, but medium ones feel like a wall? Begin with <button class="inline" data-do="lesson" data-arg="slack">slack</button>.
          </span>
          ${button('sheet', 'Cheat sheet')}
        </div>
      </div>`;
  }

  /** One column of lessons. */
  part({ name, line }, i) {
    const lessons = LESSONS.filter((l) => l.part === i).map((l) => this.lessonButton(l)).join('');
    return `<div><h2>${name}</h2><div class="line">${line}</div><ol>${lessons}</ol></div>`;
  }

  /** A lesson has its number, a ✓ when it was read, and a ★ when it was practised too. The next one has a frame. */
  lessonButton(lesson) {
    const { id, name, line, drill, quiz } = lesson, { done, practised } = this.game.progress;
    const star = practised[`${id} ${drill ? 'drill' : quiz ? 'quiz' : ''}`], next = LESSONS.find((l) => !done[l.id]);
    const look = done[id] ? 'done' : lesson === next && next !== LESSONS[0] ? 'next' : '';
    return `<li><button class="lesson ${look}" data-do="lesson" data-arg="${id}">
      <i>${star ? '★' : done[id] ? '✓' : LESSONS.indexOf(lesson) + 1}</i><b>${name}</b><span>${line}</span>
    </button></li>`;
  }

  // ---- What the buttons do ----
  level(id) { this.choose({ level: id }); }
  size(cells) { this.choose({ size: Number(cells) }); }
  choose(what) {
    Object.assign(this.game.progress, what);
    this.game.store();
    this.draw();
  }
  start() { this.game.newPuzzle(this.game.progress.level, this.game.progress.size); }
}
