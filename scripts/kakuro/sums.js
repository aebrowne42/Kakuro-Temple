// Which digits can make which total: the arithmetic behind everything else. No pictures in here.
// A set of digits is kept as one number with nine bits: bit 1 is the digit 1, bit 9 the digit 9. That makes comparing sets very fast.

export const ALL = 0b111111111;
export const bit = (digit) => 1 << (digit - 1);
export const digits = (set) => { const list = []; for (let d = 1; d <= 9; d++) if (set & bit(d)) list.push(d); return list; };
export const setOf = (list) => list.reduce((set, d) => set | bit(d), 0);

const SIZE = [], TOTAL = [];
for (let set = 0; set <= ALL; set++) { SIZE[set] = digits(set).length; TOTAL[set] = digits(set).reduce((a, b) => a + b, 0); }
/** How many digits are in a set, and what they add up to. */
export const size = (set) => SIZE[set];
export const total = (set) => TOTAL[set];
/** The only digit in a set of one. */
export const only = (set) => TOTAL[set];

// WAYS[cells][sum] holds every set of that many different digits with that total.
const WAYS = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => []));
for (let set = 0; set <= ALL; set++) WAYS[SIZE[set]][TOTAL[set]].push(set);
const NONE = [];

/** Every way to make `sum` with this many different digits, leaving out the digits in `used`. */
export function ways(cells, sum, used = 0) {
  const all = WAYS[cells]?.[sum] ?? NONE;
  return used ? all.filter((set) => !(set & used)) : all;
}

/** The smallest total for so many cells is 1 + 2 + 3 ..., the largest is 9 + 8 + 7 ... */
export const smallest = (cells) => cells * (cells + 1) / 2;
export const largest = (cells) => cells * (19 - cells) / 2;

/**
 * The slack of a clue: how far it is from the smallest or the largest total, whichever is nearer. `low` says which one.
 * That one number tells a lot, without knowing any table (see `slackSays`).
 */
export function slack(cells, sum) {
  const up = sum - smallest(cells), down = largest(cells) - sum;
  return up <= down ? { slack: up, low: true } : { slack: down, low: false };
}

/**
 * What the slack says about a clue: `limit` is the highest digit that fits (or the lowest, for a clue near the largest total),
 * and `certain` are the digits that must be there.
 * Why: start with 1 2 3 and give the slack away. One digit can take all of it, so none gets higher than cells + slack.
 * Leaving out a digit k means that all digits from there on move up by one, which costs cells + 1 - k. Without that much slack, k has to be there.
 */
export function slackSays(cells, sum) {
  const { slack: s, low } = slack(cells, sum), sure = Math.max(0, cells - s), certain = [];
  for (let i = 1; i <= sure; i++) certain.push(low ? i : 10 - i);
  if (s === 1) certain.push(low ? cells + 1 : 9 - cells);   // with a slack of 1 there is only one way, so the last digit is certain too
  return { slack: s, low, limit: low ? Math.min(9, cells + s) : Math.max(1, 10 - cells - s), certain: certain.sort((a, b) => a - b) };
}
