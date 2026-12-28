// Exercises for one strategy at a time: real puzzles, played up to the moment when that strategy is what you need.
// They are made while you play, so there is always another one.
import { nextStep, refresh } from '../kakuro/coach.js';
import { area } from '../kakuro/areas.js';
import { make } from '../kakuro/generator.js';
import { LEVELS } from '../kakuro/levels.js';
import { Thinker } from '../kakuro/solver.js';

const level = (id, more) => ({ ...LEVELS.find((l) => l.id === id), ...more }), all = [...level('expert').allow, 'whatif'];
const used = (t, { across, down }) => t.rest(across).used || t.rest(down).used;

/**
 * For every lesson: `wish` is the kind of puzzle (see levels.js), `is` says whether a step is a good exercise, and `notes` whether the notes are written down.
 * `ask` is what the player should do.
 */
export const DRILLS = {
  cross: { wish: level('easy'), is: (s, t) => s.by === 'cross' && s.fixed && !used(t, s), ask: 'Two fixed sums cross somewhere. Find a cell where only one digit suits both, and fill it in.' },
  left: { wish: level('easy'), is: (s, t) => s.by === 'cross' && s.fixed && used(t, s), ask: 'Read the clues as what is left of them. One of the empty cells can be filled in now.' },
  slack: { wish: level('bridge', { need: ['slack'] }), is: (s) => s.by === 'cross' && !s.fixed && s.effort < 6, ask: 'No two fixed sums cross any more. Use the slack to find a cell with only one digit.' },
  partner: { wish: level('bridge', { need: ['partner'] }), is: (s) => s.by === 'partner', notes: true, ask: 'In a run with two cells left, some digits have no partner. Cross them out.' },
  area: { wish: level('medium', { need: [] }), start: (t) => { const a = area(t, 1, 6); return a && { by: 'area', ...a }; }, ask: 'One cell sticks out of an area. Add up the clues, and fill it in.' },
  certain: { wish: level('medium', { need: ['must', 'home', 'reserved'] }), is: (s) => (s.by === 'must' || s.by === 'home') && s.ways.length < 5, notes: true, ask: 'A clue needs a certain digit, and only one of its cells can have it. Fill it in.' },
  pair: { wish: level('medium', { need: ['pair'] }), is: (s) => s.by === 'pair', notes: true, ask: 'Some cells in a run use up their digits. Cross those out in the other cells, and what does not fit the rest of the sum.' },
  list: { wish: level('tough'), is: (s) => s.by === 'list' && s.cross && s.ways.length < 8, notes: true, ask: 'Write down the ways to make a clue, and strike out the impossible ones. Which notes are in none of the others? Cross them out.' },
  seat: { wish: level('hard'), is: (s) => s.by === 'seat' && s.ways.length < 7, notes: true, ask: 'Test the notes in one run: can the other cells still make the rest? Cross out what does not work.' },
  areas: { wish: level('expert'), is: (s) => s.by === 'areas' && s.runs.length < 8, notes: true, ask: 'Nothing works inside a single run. Add up an area where a few cells stick out.' },
  whatif: { wish: level('expert', { allow: all, need: ['whatif'] }), is: (s) => s.by === 'whatif' && s.chain.length < 8, notes: true, ask: 'Try a digit in your head and follow it. One of them breaks something, so it can be crossed out.' },
};

/** Makes an exercise, a little at a time (see maker.js): { id, puzzle, digits, notes, step }. `notes` is null when none are written down. */
export function* exercise(id, cells = 6, random = Math.random) {
  const { wish, is, start, notes } = DRILLS[id];
  for (;;) {
    const puzzle = yield* make({ ...wish, wide: cells, high: cells }, random), t = new Thinker(puzzle, wish.allow), found = [], keep = (step) => found.push({ id, puzzle, digits: [...t.digit], notes: notes ? [...t.notes] : null, step });
    if (start) { const step = start(t); if (step) keep(step); } else for (let step = nextStep(t, wish.allow); step; step = nextStep(t, wish.allow)) {
      if (is(step, t)) keep(step);
      t.apply(step);
      yield;
    }
    if (found.length) return found[Math.floor(random() * found.length)];
  }
}

/** The board of an exercise as the solver sees it. */
export function boardOf({ puzzle, digits, notes }) {
  const t = new Thinker(puzzle);
  digits.forEach((d, c) => { if (d) t.place(c, d); });
  if (notes) notes.forEach((set, c) => { if (!digits[c]) t.cross(c, 511 & ~set); }); else refresh(t);
  return t;
}
