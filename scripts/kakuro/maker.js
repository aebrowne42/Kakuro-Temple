// Makes puzzles in the background while the game goes on, and keeps the next ones ready, so that nobody has to wait.
import { make } from './generator.js';

export class Maker {
  /** `slice`: how many milliseconds of every frame it may use. A frame has 16. */
  constructor(slice = 7) {
    this.slice = slice;
    this.jobs = [];         // what it still has to do: { key, wish, take }
    this.stock = new Map(); // what is ready, for every key
  }

  /** Asks for something. `key` is its name, `wish` a function that starts the work. `done` gets the result, now if it is ready. */
  get(key, wish, done) {
    const ready = this.stock.get(key);
    if (ready !== undefined) { this.stock.delete(key); done(ready); } else {
      const job = this.jobs.find((j) => j.key === key);
      if (job) job.take = done; else this.jobs.push({ key, wish, take: done });
      this.jobs.sort((a, b) => !a.take - !b.take);   // somebody waits for this one, so it goes first
    }
  }

  /** Makes one in advance, if there is none yet. The newest wish comes first, because the player is probably closest to it. */
  prepare(key, wish) {
    if (this.stock.has(key)) return;
    const job = this.jobs.find((j) => j.key === key) ?? { key, wish, take: null };
    this.jobs = [job, ...this.jobs.filter((j) => j !== job)].sort((a, b) => !a.take - !b.take);
  }

  /** Is somebody waiting right now? Then it may use more time. */
  get waited() { return Boolean(this.jobs[0]?.take); }

  /** Nobody waits for anything any more. What was begun is finished later, for the stock. */
  forget() { for (const j of this.jobs) j.take = null; }

  /** Call this every frame. */
  work() {
    const [job] = this.jobs;
    if (!job) return;
    job.it ??= job.wish();
    for (const end = performance.now() + this.slice; performance.now() < end;) {
      const { done, value } = job.it.next();
      if (!done) continue;
      this.jobs = this.jobs.filter((j) => j !== job);
      if (job.take) job.take(value); else this.stock.set(job.key, value);
      return;
    }
  }
}

/** What to ask it for to get a puzzle of a level (see levels.js): the name and the wish. */
export const puzzleOf = (level, cells) => [`${level.id} ${cells}`, () => make({ ...level, wide: cells, high: cells })];
