// The strategies, from the simplest to the hardest. Each one looks at one run (or, with `whole`, at the whole puzzle) and returns what it found, or null:
//   { place: [[cell, digit]], cross: [[cell, set of digits]] }, and what words.js needs to explain it.
import { ALL, bit, digits, only, size, total, ways } from './sums.js';
import { area } from './areas.js';
import { whatIf } from './whatif.js';

const union = (sets) => sets.reduce((a, b) => a | b, 0);
const shared = (sets) => sets.reduce((a, b) => a & b, ALL);

/** Crosses out everything in these cells that is not in `keep`. null when there is nothing to cross out. */
function keepOnly(t, cells, keep) {
  const cross = cells.filter((c) => t.notes[c] & ~keep).map((c) => [c, t.notes[c] & ~keep]);
  return cross.length ? cross : null;
}

/** A digit that has to be in this run, and that only one cell can have. */
function onlySeat(t, r) {
  const { cells, ways } = t.rest(r);
  if (ways.length) for (const d of digits(shared(ways))) {
    const can = cells.filter((c) => t.notes[c] & bit(d));
    if (can.length === 1) return { place: [[can[0], d]], ways };
  }
  return null;
}

/** Groups of `n` things out of a list. */
export function* groups(list, n, from = 0) {
  if (!n) { yield []; return; }
  for (let i = from; i <= list.length - n; i++) for (const more of groups(list, n - 1, i + 1)) yield [list[i], ...more];
}

const after = new Uint8Array(512), before = new Uint8Array(512);

/**
 * Shares out a set of digits over some cells, in every possible way. Returns which digits each cell can get, or null if it does not work at all.
 * This runs very often, so it is made for speed: `after[s]` says whether the last cells can use up exactly the digits in s, and
 * `before[s]` the same for the first cells. How many cells that are is clear from the number of digits in s.
 */
export function seats(notes, way) {
  if (notes.some((n) => !(n & way)) || (union(notes) & way) !== way) return null;
  const n = notes.length, found = Array(n).fill(0);
  after[0] = 1;
  for (let s = (0 - way) & way; s; s = (s - way) & way) {   // all parts of `way`, the small ones first
    const can = notes[n - size(s)] & s;
    after[s] = before[s] = 0;
    for (let free = can; free; free &= free - 1) if (after[s ^ (free & -free)]) { after[s] = 1; break; }
  }
  if (!after[way]) return null;
  before[0] = 1;
  for (let s = 0, first = true; first || s; s = (s - way) & way, first = false) {
    if (!before[s] || s === way) continue;
    const i = size(s);
    for (let free = notes[i] & way & ~s; free; free &= free - 1) { const d = free & -free; if (after[way ^ s ^ d]) { found[i] |= d; before[s | d] = 1; } }
  }
  return found;
}

/** Why a way to make a clue is impossible: a digit that fits nowhere, a cell that gets nothing, or neither (then it is about several cells). */
export function trouble(t, cells, way) {
  for (const d of digits(way)) if (!cells.some((c) => t.notes[c] & bit(d))) return { way, digit: d };
  for (const c of cells) if (!(t.notes[c] & way)) return { way, cell: c };
  return seats(cells.map((c) => t.notes[c]), way) ? null : { way };
}

export const STRATEGIES = {
  /** Only one digit is left in a cell. */
  single: { look(t, r) {
    const cell = t.puzzle.runs[r].cells.find((c) => !t.digit[c] && size(t.notes[c]) === 1);
    return cell === undefined ? null : { place: [[cell, only(t.notes[cell])]] };
  } },

  /** Only one cell is left in a run: it gets what is missing. */
  last: { look(t, r) {
    const { cells, ways } = t.rest(r);
    return cells.length === 1 && ways.length === 1 ? { place: [[cells[0], only(ways[0])]] } : null;
  } },

  /** The clue can be made in one way only. */
  fixed: { look(t, r) {
    const { cells, ways, used } = t.rest(r), cross = !used && ways.length === 1 && keepOnly(t, cells, ways[0]);
    return cross ? { cross, ways } : null;
  } },

  /** The same, after some digits are filled in: what is left can be made in one way only. */
  left: { look(t, r) {
    const { cells, ways, used } = t.rest(r), cross = used && ways.length === 1 && keepOnly(t, cells, ways[0]);
    return cross ? { cross, ways } : null;
  } },

  /** The digits of a fixed clue are known, and only one cell can still have this one. */
  home: { look: (t, r) => (t.rest(r).ways.length === 1 ? onlySeat(t, r) : null) },

  /** Digits that are in none of the ways. For a clue close to the smallest or largest total, these are many. */
  slack: { look(t, r) {
    const { cells, ways } = t.rest(r), cross = ways.length > 1 && keepOnly(t, cells, union(ways));
    return cross ? { cross, ways } : null;
  } },

  /** A digit that is in all of the ways is certain, even when the others are not. It has to go somewhere, and only one cell can have it. */
  must: { look: (t, r) => onlySeat(t, r) },

  /** Two cells are left: every digit has just one partner. Is that one not possible, then the digit is not either. */
  partner: { look(t, r) {
    const { cells, sum } = t.rest(r);
    if (cells.length !== 2) return null;
    const cross = [];
    for (const [a, b] of [cells, [cells[1], cells[0]]]) {
      const out = digits(t.notes[a]).filter((d) => { const p = sum - d; return p === d || p < 1 || p > 9 || !(t.notes[b] & bit(p)); });
      if (out.length) cross.push([a, out.reduce((set, d) => set | bit(d), 0)]);
    }
    return cross.length ? { cross, sum } : null;
  } },

  /** Two cells with the same two digits (or three with the same three) use them up, and their part of the sum as well. */
  pair: { look(t, r) {
    const { cells, sum, used } = t.rest(r);
    for (const n of [2, 3]) for (const group of cells.length > n ? groups(cells, n) : []) {
      const set = union(group.map((c) => t.notes[c]));
      if (size(set) !== n) continue;
      const others = cells.filter((c) => !group.includes(c)), more = ways(others.length, sum - total(set), used | set);
      const cross = keepOnly(t, others, union(more));
      if (cross) return { cross, group, set, others, sum: sum - total(set), ways: more };
    }
    return null;
  } },

  /** Two digits that must be there, and only two cells that can have them: nothing else fits into those. */
  reserved: { look(t, r) {
    const { cells, ways } = t.rest(r), sure = ways.length ? digits(shared(ways)) : [];
    for (const n of [2, 3]) for (const group of cells.length > n ? groups(sure, n) : []) {
      const set = group.reduce((s, d) => s | bit(d), 0), can = cells.filter((c) => t.notes[c] & set);
      const cross = can.length === n && keepOnly(t, can, set);
      if (cross) return { cross, group: can, set, ways };
    }
    return null;
  } },

  /** Across clues against down clues of the same area. What sticks out is the difference. Only small areas, as a person would look for them. */
  area: { whole: true, look: (t) => area(t, 1, 6) },

  /** Writes down all ways, strikes out those that the notes do not allow, and looks at what the others have in common. */
  list: { look(t, r) {
    const { cells, ways } = t.rest(r), out = [], good = [];
    if (cells.length < 2) return null;
    for (const way of ways) { const why = trouble(t, cells, way); if (why) out.push(why); else good.push(way); }
    if (!out.length || !good.length) return null;
    const cross = keepOnly(t, cells, union(good));
    if (cross) return { cross, ways, out, good };
    for (const d of digits(shared(good))) {
      const can = cells.filter((c) => t.notes[c] & bit(d));
      if (can.length === 1) return { place: [[can[0], d]], ways, out, good };
    }
    return null;
  } },

  /** Puts a digit into a cell and asks whether the others can still make the rest. */
  seat: { look(t, r) {
    const { cells, ways } = t.rest(r), notes = cells.map((c) => t.notes[c]), can = cells.map(() => 0);
    if (cells.length < 2) return null;
    for (const way of ways) seats(notes, way)?.forEach((set, i) => { can[i] |= set; });
    const cross = cells.map((c, i) => [c, notes[i] & ~can[i]]).filter(([, set]) => set);
    return cross.length && can.every(Boolean) ? { cross, ways } : null;
  } },

  /** Bigger areas, and areas where two or three cells stick out. */
  areas: { whole: true, look: (t) => area(t, 1) ?? area(t, 2) ?? area(t, 3) },

  /** Tries a digit and follows it until something breaks. */
  whatif: { whole: true, look: (t) => whatIf(t) },
};
