// The sounds: soft knocks on wood and a few bells. They are made by the game itself, there are no files.
import { audio } from 'spritez';

const knock = (from, volume = 0.16) => audio.beep({ from, to: from * 0.6, time: 0.07, volume, wave: 'triangle' });
const bell = (from, volume = 0.1, time = 0.5) => audio.beep({ from, to: from, time, volume, wave: 'sine' });

export class Sounds {
  /** `after(seconds, fn)` is the timer of the script that owns this. */
  constructor(on, after) { this.on = on; this.after = after; }
  put() { if (this.on) knock(420); }
  cross() { if (this.on) knock(760, 0.08); }
  no() { if (this.on) knock(130, 0.24); }
  right() { if (this.on) { bell(660); this.after(0.11, () => bell(880)); } }
  solved() { if (this.on) [523, 587, 784, 880, 1047].forEach((f, i) => this.after(i * 0.12, () => bell(f, 0.11, 0.9))); }
}
