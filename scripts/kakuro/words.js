// Says in plain words why a step is right, and which places on the board should light up.
import { ALL, bit, digits, setOf, size, slackSays, total, ways as allWays } from './sums.js';
import { allowed, example } from './coach.js';
import { trouble } from './strategies.js';

export const or = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} or ${list.at(-1)}`);
export const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
export const plus = (set) => digits(set).join(' + ');
const a = (digit) => `${digit === 8 ? 'an' : 'a'} ${digit}`, cap = (text) => text[0].toUpperCase() + text.slice(1);
const count = (n, what) => `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? n} ${what}${n === 1 ? '' : 's'}`;

/** Name and idea of every strategy, and the lesson that teaches it (see tutorial/lessons.js). */
export const IDEAS = {
  last: { name: 'The last cell', lesson: 'left', idea: 'Only one cell is empty in this run. It gets what is missing.' },
  cross: { name: 'Crossing', lesson: 'cross', idea: 'A cell belongs to two clues, and its digit has to suit both.' },
  single: { name: 'Only one note left', lesson: 'cross', idea: 'Everything else in this cell is crossed out.' },
  home: { name: 'Certain digit', lesson: 'certain', idea: 'This clue needs a certain digit. Ask where it can go.' },
  must: { name: 'Certain digit', lesson: 'certain', idea: 'One digit is there whichever way you make this clue. Ask where it can go.' },
  slack: { name: 'Slack', lesson: 'slack', idea: 'A cell belongs to two clues. One of them is close to its smallest or largest total, and leaves only few digits.' },
  partner: { name: 'Partners', lesson: 'partner', idea: 'Two cells are left, so every digit has just one partner.' },
  pair: { name: 'Pair', lesson: 'pair', idea: 'Some cells share the same few digits. They use them up.' },
  reserved: { name: 'Reserved cells', lesson: 'certain', idea: 'Some digits are certain, and only a few cells can have them.' },
  area: { name: 'Area sum', lesson: 'area', idea: 'Add up the across clues and the down clues of this corner, and compare.' },
  list: { name: 'The list', lesson: 'list', idea: 'Write down all ways to make this clue, and strike out what cannot be.' },
  seat: { name: 'Will the rest work?', lesson: 'seat', idea: 'Put a digit into a cell, and see whether the others can still make the rest.' },
  areas: { name: 'Bigger area sum', lesson: 'areas', idea: 'Add up a bigger area, or one where two cells stick out.' },
  whatif: { name: 'What if?', lesson: 'whatif', idea: 'Try a digit in this cell and follow it until something breaks.' },
};

/** The name of the strategy for a step. A crossing where not both clues are fixed sums needs slack. */
export const ideaOf = (step) => (step.by === 'cross' && !step.fixed ? 'slack' : step.by);

/** A clue by name, in the colour of its direction: "the 23 across". */
export const clue = (t, r) => { const { sum, across } = t.puzzle.runs[r]; return `the <b class="${across ? 'across' : 'down'}">${sum} ${across ? 'across' : 'down'}</b>`; };
/** The same with what is left of it, if something is filled in: "the 23 across (14 left for two cells)". */
const left = (t, r) => { const { cells, sum, used } = t.rest(r); return used ? `${clue(t, r)} (<b>${sum}</b> left for ${count(cells.length, 'cell')})` : clue(t, r); };

/**
 * What can be said about the empty cells of a clue: { set, text, cost }. Every fact is true on its own. `set` are the digits it leaves over,
 * and `cost` is how hard it is to see. `text` goes on after "The 23 across ..." or "That ...".
 */
export function facts(t, r) {
  const { cells, sum, used, ways } = t.rest(r), n = cells.length, free = digits(ALL & ~used), add = (list) => list.reduce((x, y) => x + y, 0), list = [];
  if (n === 1) return [{ set: ways[0], text: `needs ${a(sum)}`, cost: 0 }];
  if (ways.length === 1) return [{ set: ways[0], text: `can only be ${plus(ways[0])}`, cost: allWays(n, sum).length > 1 ? 2 : 1, taken: allWays(n, sum).length > 1 }];
  const least = add(free.slice(0, n - 1)), most = add(free.slice(1 - n)), other = n === 2 ? 'the other cell' : 'the other cells';
  if (sum - least < 9) list.push({ set: setOf(digits(ALL).filter((d) => d <= sum - least)), text: `allows nothing above ${sum - least}, because ${other} ${n === 2 ? 'needs' : 'need'} at least ${least}`, cost: 2 });
  if (sum - most > 1) list.push({ set: setOf(digits(ALL).filter((d) => d >= sum - most)), text: `allows nothing below ${sum - most}, because ${other} can take at most ${most}`, cost: 2 });
  const set = allowed(t, r);
  if (n === 2 && sum % 2 === 0) list.push({ set: ALL & ~bit(sum / 2), text: `cannot have ${a(sum / 2)}, because that would be ${sum / 2} twice`, cost: 1 });
  if (size(set) < 9) list.push({ set, text: `allows only ${or(digits(set))}`, cost: 6 });
  return list;
}

/** The easiest facts about two clues that leave only this digit, as text. */
export function whyOnly(t, cell, digit) {
  const { across, down } = t.puzzle.cells[cell], all = [across, down].flatMap((r) => {
    if (t.puzzle.runs[r].loose) return [];
    const { used } = t.rest(r);
    return [...facts(t, r).map((f) => ({ ...f, r })), ...(used ? [{ r, set: ALL & ~used, there: true, cost: 1 }] : [])];
  });
  let best = null;
  for (let pick = 1; pick < 1 << all.length; pick++) {
    const some = all.filter((_, i) => pick & (1 << i)), cost = some.reduce((sum, f) => sum + f.cost, 0);
    if ((!best || cost < best.cost) && some.reduce((set, f) => set & f.set, ALL) === bit(digit)) best = { cost, some };
  }
  if (!best) return null;
  const say = [across, down].map((r) => {
    const mine = best.some.filter((f) => f.r === r), told = mine.filter((f) => !f.there), { sum, used, cells } = t.rest(r), there = and(digits(used));
    if (!mine.length) return '';
    if (!told.length) return `${cap(clue(t, r))} has ${there} already.`;
    const extra = mine.length > told.length || told.some((f) => f.taken);   // the digits that are there already matter too
    if (!used) return `${cap(clue(t, r))} ${told.map((f) => f.text).join(', and ')}.`;
    return `${cap(clue(t, r))} has <b>${sum}</b> left for ${count(cells.length, 'cell')}. ${extra ? `Without the ${there} that ${size(used) > 1 ? 'are' : 'is'} there already, that` : 'That'} ${told.map((f) => f.text).join(', and ')}.`;
  });
  return { text: say.filter(Boolean).join(' '), set: best.some.reduce((set, f) => set & f.set, ALL), facts: best.some };
}

/** Ways to make a clue in the order in which a person writes them down: first all with a 1, and so on. */
export const inOrder = (ways) => [...ways].sort((a, b) => (digits(a).join('') < digits(b).join('') ? -1 : 1));
const reason = (o) => (o.digit ? `the ${o.digit} fits nowhere` : o.cell !== undefined ? 'one cell gets nothing' : 'two cells want the same digit');
/** All ways to make what is left of a clue: { way, why }. `why` says what is wrong with it, if the notes do not allow it. */
export function waysOf(t, r) {
  const { cells, ways } = t.rest(r);
  return inOrder(ways).map((way) => { const out = trouble(t, cells, way); return { way, why: out && reason(out) }; });
}
/** They as a list, struck out where there is a reason. */
export const table = (list) => `<ul class="ways">${list.map(({ way, why }) => `<li${why ? ' class="out"' : ''}>${plus(way)}${why ? `<i>${why}</i>` : ''}</li>`).join('')}</ul>`;
const marksFor = (t, runs, more = {}) => ({ runs, ...more });
const gone = (cross) => { const all = digits(cross.reduce((s, [, set]) => s | set, 0)); return all.length === 1 ? `the ${all[0]}` : and(all); };

/** One step of a "What if?" in a short sentence. */
function then(t, { by, run, place, cross }) {
  if (by === 'single') return `Only the ${place[0][1]} is left for this cell.`;
  if (by === 'last') return `${cap(clue(t, run))} has ${place[0][1]} left for its last cell.`;
  if (place) return `${cap(clue(t, run))} needs ${a(place[0][1])}, and only this cell can have it.`;
  const all = digits(cross.reduce((s, [, set]) => s | set, 0));
  return by === 'partner' ? `In ${clue(t, run)}, ${gone(cross)} ${all.length === 1 ? 'has' : 'have'} no partner any more.` : `${cap(left(t, run))} leaves no room for ${or(all.map(a))}.`;
}

const TELL = {
  last(t, { run, place: [[cell, digit]] }) {
    const { sum, cells } = t.puzzle.runs[run];
    return { text: `Only one cell is empty in ${clue(t, run)}. The others make ${sum - digit}, so it is <b>${sum} − ${sum - digit} = ${digit}</b>.`, marks: marksFor(t, [run], { gold: [cell] }), cells };
  },
  cross(t, { place: [[cell, digit]] }) {
    const { across, down } = t.puzzle.cells[cell];
    return { text: `${whyOnly(t, cell, digit).text} Only the <b>${digit}</b> suits both.`, marks: marksFor(t, [across, down], { gold: [cell] }) };
  },
  single(t, { place: [[cell, digit]] }) {
    const { across, down } = t.puzzle.cells[cell];
    return { text: `Everything but the <b>${digit}</b> is crossed out in this cell.`, marks: marksFor(t, [across, down], { gold: [cell] }) };
  },
  must(t, { run, place: [[cell, digit]], ways }) {
    const how = ways.length === 1 ? `${cap(left(t, run))} can only be ${plus(ways[0])}, so it needs ${a(digit)}.` : ways.length < 4 ? `${cap(left(t, run))} can be ${or(ways.map(plus))}. There is ${a(digit)} in ${ways.length === 2 ? 'both' : 'all'} of them.` : `There is ${a(digit)} in every way to make ${left(t, run)}.`;
    return { text: `${how} Only one of its cells can still have the <b>${digit}</b>, so that is where it goes.`, marks: marksFor(t, [run], { gold: [cell], good: [[cell, bit(digit)]] }) };
  },
  partner(t, { run, cross, sum }) {
    const { cells } = t.rest(run), why = [], names = t.puzzle.runs[run].across ? ['left', 'right'] : ['upper', 'lower'];
    for (const [c, set] of cross) for (const d of digits(set)) {
      const p = sum - d;
      why.push(p === d ? `${a(d)} would need another ${d}` : p < 1 || p > 9 ? `${a(d)} would need ${p < 1 ? 'less than 1' : p}` : `${a(d)} would need ${a(p)}, and the ${names[cells[0] === c ? 1 : 0]} cell cannot be ${p}`);
    }
    const shown = why.slice(0, 3);
    return { text: `Two cells are left in ${clue(t, run)}, and they make <b>${sum}</b>. ${cap(shown.join('; '))}.${why.length > 3 ? ' The others have no partner either.' : ''} So cross out what has no partner.`, marks: marksFor(t, [run], { gold: cells, out: cross }) };
  },
  pair(t, { run, cross, group, set, others, sum, ways }) {
    const n = group.length, names = and(digits(set)), rest = others.length === 1 ? `The last cell gets what is left: ${sum}.` : ways.length === 1 ? `The other ${count(others.length, 'cell')} have to make ${sum}: ${plus(ways[0])}.` : `The other ${count(others.length, 'cell')} have to make ${sum}.`;
    return { text: `These ${count(n, 'cell')} can only be ${or(digits(set))}. So they use up ${names}, and no other cell in ${clue(t, run)} can have ${n === 2 ? 'either' : 'any'} of them. That is also ${total(set)} of the sum. ${rest}`, marks: marksFor(t, [run], { gold: group, good: group.map((c) => [c, set]), out: cross }) };
  },
  reserved(t, { run, cross, group, set, ways }) {
    return { text: `${cap(left(t, run))} ${ways.length === 1 ? `can only be ${plus(ways[0])}` : `has ${count(ways.length, 'way')}, and ${and(digits(set))} are in all of them`}. Only these ${count(group.length, 'cell')} can have ${and(digits(set))}. So they are reserved, and nothing else fits in there.`, marks: marksFor(t, [run], { gold: group, good: group.map((c) => [c, set]), out: cross }) };
  },
  area(t, step) {
    const { runs, across, down, plus: more, minus } = step, filled = runs.some((r) => t.rest(r).used), sums = (side) => runs.filter((r) => t.puzzle.runs[r].across === side).map((r) => t.rest(r).sum);
    const line = (side, sum) => `<b class="${side ? 'across' : 'down'}">${side ? 'Across' : 'Down'}: ${sums(side).join(' + ')}${sums(side).length > 1 ? ` = ${sum}` : ''}</b>`;
    const out = [...more, ...minus], inside = [...new Set(runs.flatMap((r) => t.rest(r).cells))].filter((c) => !out.includes(c)), marks = marksFor(t, runs, { gold: out, area: inside, out: step.cross });
    const start = `<div class="sums">${line(true, across)}<br>${line(false, down)}</div>${filled ? 'These are the clues without the digits that are filled in already. ' : ''}`, big = across > down ? 'across' : 'down', math = `${Math.max(across, down)} − ${Math.min(across, down)} = ${Math.abs(across - down)}`;
    if (step.place) return { text: `${start}Both add up the same cells, but the ${big} clues also count the golden one. So it is <b>${math}</b>.`, marks };
    if (step.differ !== undefined) return { text: `${start}Both add up the same cells, but each side also counts one golden cell. So the two golden cells differ by <b>${Math.abs(across - down)}</b>: the one that the ${big} clues count is bigger. Cross out what does not fit.`.replace(/differ by <b>0<\/b>: the one that the \w+ clues count is bigger/, 'are the same digit'), marks };
    const tail = step.cut !== undefined ? ` They are in the same run, ${clue(t, step.cut)}. So this cuts it in two: ${step.make} for the golden cells, and ${step.rest} for ${step.others.length === 1 ? 'the last empty cell' : `the other ${count(step.others.length, 'empty cell')}`}. Cross out what does not fit.` : ' So every digit in one of them needs its partner in the other.';
    return { text: `${start}The ${big} clues also count the ${count(out.length, 'golden cell')}. So those make <b>${math}</b>.${tail}`, marks };
  },
  list(t, { run, cross, place, good }) {
    const start = `All ways to make ${left(t, run)}, and what the notes say about them:${table(waysOf(t, run))}`;
    if (place) return { text: `${start}There is ${a(place[0][1])} in all that are left, and only one cell can have it.`, marks: marksFor(t, [run], { gold: [place[0][0]], good: [[place[0][0], bit(place[0][1])]] }) };
    const all = cross.reduce((s, [, set]) => s | set, 0);
    return { text: `${start}${good.length === 1 ? `Only one is left, so ${gone(cross)} can go.` : `None of the others has ${or(digits(all).map((d) => a(d)))}, so cross ${size(all) > 1 ? 'them' : 'it'} out.`}`, marks: marksFor(t, [run], { out: cross }) };
  },
  seat(t, { run, cross }) {
    // Explains the digit with the fewest ways, the others go the same way.
    const { cells, ways } = t.rest(run), all = cross.flatMap(([c, set]) => digits(set).map((d) => ({ c, d, some: ways.filter((w) => w & bit(d)) }))).sort((x, y) => x.some.length - y.some.length), [{ c, d, some }] = all;
    const others = cells.filter((x) => x !== c), list = inOrder(some).map((way) => ({ way, why: reason(trouble(t, others, way & ~bit(d))) })), more = all.length > 1 ? ` In the same way you can cross out ${count(all.length - 1, 'other note')} here.` : '';
    return { text: `What if the golden cell in ${left(t, run)} was ${a(d)}? Then ${some.length > 1 ? 'these ways are' : 'only this way is'} left, and the other cells have to make the rest:${table(list)}${some.length > 1 ? 'None of them works' : 'It does not work'}, so it is not ${a(d)}.${more}`, marks: marksFor(t, [run], { gold: [c], out: cross }) };
  },
  whatif(t, { cell, digit, chain, broken }) {
    const trial = t.copy(), ghost = [[cell, digit]], tale = [], last = chain.at(-1)?.place?.[0];
    trial.place(cell, digit);
    for (const step of chain) {
      if (step.place) ghost.push(...step.place);
      tale.push(`<li><b>${step.place ? ghost.length - 1 : '·'}</b><span>${then(trial, step)}</span></li>`);
      trial.apply(step);
    }
    const end = broken.run !== undefined ? `Then ${clue(t, broken.run)} cannot be made any more.` : last?.[0] === broken.cell ? `But the cell with the ✕ cannot be ${a(last[1])}.` : 'Then nothing is left for the cell with the ✕.';
    return {
      text: `Try the <b>${digit}</b> in the golden cell and follow it:<ul class="tale">${tale.join('')}</ul>${end} So it is not the ${digit}${size(t.notes[cell]) === 2 ? `, it is the <b>${or(digits(t.notes[cell] & ~bit(digit)))}</b>` : ''}.`,
      marks: marksFor(t, broken.run !== undefined ? [broken.run] : [], { gold: [cell], ghost, numbers: true, bad: broken.run !== undefined ? [] : [broken.cell], out: [[cell, bit(digit)]] }),
    };
  },
};
TELL.home = TELL.must;
TELL.areas = TELL.area;

/** Explains a step: { name, idea, where, text, marks }. `t` is the board before the step. */
export function explain(t, step) {
  const { name, idea, lesson } = IDEAS[ideaOf(step)], { text, marks } = TELL[step.by](t, step);
  const where = step.run !== undefined ? `Look at ${clue(t, step.run)}.` : step.runs ? `Look at this area, with ${count(step.runs.length, 'clue')}.` : 'Look at this cell.';
  return { name, idea, lesson, where, text, marks };
}

/** Everything about one clue, when somebody clicks it: what is left of it, the slack, and all ways to make it. */
export function clueInfo(t, r) {
  const { cells, sum, used, ways } = t.rest(r), { slack, low, limit, certain } = slackSays(cells.length, sum), name = `<b>${cap(clue(t, r))}</b>`;
  if (!cells.length) return `${name} is full.`;
  const start = `${name}${used ? ` has <b>${sum}</b> left for ${count(cells.length, 'cell')}` : `, ${count(cells.length, 'cell')}`}. `;
  if (!ways.length) return `${start}There is no way to make that. Something in this run is wrong.`;
  const says = !used && cells.length > 1 && cells.length + slack < 9 ? `The slack is ${slack}, so nothing ${low ? 'above' : 'below'} ${limit} fits. ${certain.length ? `Certain: ${and(certain)}. ` : ''}` : '';
  return `${start}${says}${ways.length === 1 ? 'There is only one way:' : `There are ${ways.length} ways:`}${table(waysOf(t, r).map(({ way }) => ({ way })))}`;
}

/** Why a digit cannot be in a cell, as far as one run at a time can tell. null if nothing is against it. */
export function whyNot(t, cell, digit) {
  const { across, down } = t.puzzle.cells[cell], runs = [across, down].filter((r) => !t.puzzle.runs[r].loose);
  for (const r of runs) {
    if (t.rest(r).used & bit(digit)) return `There is ${a(digit)} in ${clue(t, r)} already.`;
    const fact = facts(t, r).find((f) => !(f.set & bit(digit)));
    if (fact) return `${cap(left(t, r))} ${fact.text}.`;
  }
  for (const r of runs) if (!example(t, r, cell, digit)) return `With ${a(digit)} here, the other cells cannot make the rest of ${clue(t, r)}.`;
  return null;
}

/** Why a note that somebody wants to cross out may still be needed: an example for each of its two clues. null if it really can go. */
export function stillPossible(t, cell, digit) {
  const { across, down } = t.puzzle.cells[cell], say = [across, down].filter((r) => !t.puzzle.runs[r].loose).map((r) => [r, example(t, r, cell, digit)]);
  if (say.some(([, list]) => !list)) return null;
  return `Not yet: the ${digit} is still possible here. ${say.map(([r, list]) => `${cap(clue(t, r))} could be ${plusFilled(t, r, list)}.`).join(' ')}`;
}
/** A run with all its digits in the order of its cells, for example "5 + 1 + 2". */
const plusFilled = (t, r, list) => t.puzzle.runs[r].cells.map((c) => t.digit[c] || list.find(([k]) => k === c)[1]).join(' + ');

export { a, cap, count };
