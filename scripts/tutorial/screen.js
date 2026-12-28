// What the lesson, practice and puzzle screens have in common: a board on the left, words and buttons on the right.
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** A button. Clicking it calls the method `act` of the screen (or of the game, see tutorial.js) with `arg`. `look`: main, wide, on or nothing. */
export const button = (act, label, look = '', arg = '') => `<button class="btn ${look}" data-do="${act}" data-arg="${arg}">${label}</button>`;

/** The buttons for the digits. */
export const pad = () => `<div class="pad">${DIGITS.map((d) => button('digit', d, '', d)).join('')}</div>`;

/** The buttons for a whole puzzle. They call methods of do-puzzle.js. */
export const TOOLS = `<div class="tools">
  ${button('toggleNotes', 'Notes')}
  ${button('erase', 'Erase')}
  ${button('undo', 'Undo')}
  ${button('writeNotes', 'Write notes')}
</div>`;

export class Screen {
  constructor(game) {
    this.game = game;
    this.sounds = game.sounds;
  }

  /** Builds the empty screen. `where` is what the bar at the top says. */
  frame(where, title, sub = '') {
    this.game.page.innerHTML = `
      <header>
        <button class="brand" data-do="home">Kakuro Temple</button>
        <span class="where">${where}</span>
        <button class="link" data-do="home">All lessons</button>
        <button class="link" data-do="sheet">Cheat sheet</button>
        <button class="link" data-do="mute">Sound ${this.sounds.on ? 'on' : 'off'}</button>
      </header>
      <div class="beam"></div>
      <main>
        <div class="stage"><div></div></div>
        <aside class="side">
          <div class="name"><h2>${title}</h2><div class="sub">${sub}</div></div>
          <div class="read"><div class="text"></div><div class="say"></div></div>
          <div class="low"></div>
        </aside>
      </main>`;
    const find = (what) => this.game.page.querySelector(what);
    this.stage = find('.stage > div');   // the place for the board
    this.sub = find('.side .sub');
    this.text = find('.side .text');
    this.sayBox = find('.side .say');
    this.low = find('.side .low');       // the buttons at the bottom
  }

  /** Says something under the text. Kinds: yes, no, tip, info. `buttons`: [[act, label]]. */
  say(text = '', kind = '', buttons = []) {
    const acts = buttons.map(([act, label]) => button(act, label, 'main')).join('');
    this.sayBox.className = `say ${kind}`;
    this.sayBox.innerHTML = text + (acts && `<div class="acts">${acts}</div>`);
    if (text) this.sayBox.scrollIntoView({ block: 'nearest' });
  }

  /** Shows on the buttons whether digits are written as notes, and whether there is something to take back. */
  tools() {
    const find = (act) => this.low.querySelector(`[data-do=${act}]`);
    if (!this.play || !find('undo')) return;
    find('toggleNotes').classList.toggle('on', this.play.pencil);
    find('undo').disabled = !this.play.before.length;
  }

  // `desk` is what the player works on: a Task, a Drill or a Play. It gets the digits and the arrows.

  digit(d, other = false) { this.desk?.type(Number(d), other); }

  key(name) {
    const step = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (step) this.desk?.move(...step);
    if (name === 'enter' || name === 'numpadenter') this.enter?.();
    if (name === 'h') this.hint?.();
    if (!this.play) return;
    if (['backspace', 'delete', '0', 'numpad0'].includes(name)) this.play.erase();
    if (name === 'n' || name === 'space') this.play.toggleNotes();
    if (name === 'z') this.play.undo();
  }
}
