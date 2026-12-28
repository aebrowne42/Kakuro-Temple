// "What if?" Tries a digit in a cell and follows what it leads to. If something breaks, that digit was wrong.
// This is not guessing: nothing is written down before it is proven.
import { bit, digits, size } from './sums.js';

const EASY = ['single', 'last', 'fixed', 'left', 'home', 'partner', 'slack', 'must'];   // what a person can follow in the head

/** The shortest chain that proves a digit wrong. `longest`: how many steps somebody can follow. */
export function whatIf(t, longest = 12) {
  let best = null;
  for (const few of [2, 3]) {
    t.notes.forEach((set, cell) => {
      if (t.digit[cell] || size(set) !== few) return;
      for (const digit of digits(set)) {
        const found = follow(t, cell, digit, best ? best.chain.length - 1 : longest);
        if (found) best = { cross: [[cell, bit(digit)]], cell, digit, ...found };
      }
    });
    if (best) return best;
  }
  return null;
}

/** What happens with this digit here? Returns { chain, broken }: the steps that lead to something impossible. null if nothing breaks. */
export function follow(t, cell, digit, longest) {
  const trial = t.copy(), steps = [];
  trial.place(cell, digit);
  // It may take many steps that have nothing to do with it, so the length only counts at the end.
  for (let n = 0; n < longest * 4 && !trial.check(); n++) {
    const step = trial.next(EASY);
    if (!step) return null;
    const before = [...trial.notes];
    trial.apply(step);
    steps.push({ ...step, changed: new Set([...before.keys()].filter((c) => before[c] !== trial.notes[c]).concat((step.place ?? []).map(([c]) => c))) });
  }
  if (!trial.check()) return null;
  // Now make it short: only what the broken place depends on, and then leave out one step after the other as long as it still breaks.
  let best = again(t, cell, digit, needed(t, steps, trial.broken));
  for (let i = (best?.chain.length ?? 0) - 1; i >= 0; i--) best = again(t, cell, digit, best.chain.filter((_, k) => k !== i)) ?? best;
  return best && best.chain.length <= longest ? best : null;
}

/** Only the steps that the broken place depends on, found by going backwards from there. */
function needed(t, steps, broken) {
  const { runs } = t.puzzle, want = new Set(broken.run !== undefined ? runs[broken.run].cells : [broken.cell]);
  return steps.reverse().filter(({ by, run, changed }) => {
    const use = [...changed].some((c) => want.has(c));
    if (use && by !== 'single') runs[run].cells.forEach((c) => want.add(c));
    return use;
  }).reverse();
}

/** Takes these steps once more, and looks every one of them up anew. null if nothing breaks. */
function again(t, cell, digit, steps) {
  const trial = t.copy(), chain = [];
  trial.place(cell, digit);
  for (const { by, run } of steps) {
    if (trial.check()) break;
    const step = trial.look(by, run);
    if (!step) continue;
    trial.apply(step);
    chain.push(step);
  }
  return trial.check() ? { chain, broken: trial.broken } : null;
}
