// Quick questions about single clues. Each one is a page like those in lessons.js, but made up on the spot.
import { digits, largest, slackSays, smallest, ways } from '../kakuro/sums.js';
import { count, plus } from '../kakuro/words.js';

const between = (from, to) => from + Math.floor(Math.random() * (to - from + 1));
const any = (list) => list[between(0, list.length - 1)];

export const QUIZ = {
  /** Which digits are in this fixed sum? */
  fixed() {
    const low = Math.random() < 0.5, n = between(2, 6), next = between(0, 1);   // the smallest or the largest total, or the one next to it
    const end = low ? smallest(n) : largest(n), sum = low ? end + next : end - next, name = `the ${low ? 'smallest' : 'largest'} total`, [way] = ways(n, sum);
    return {
      rows: [digits(way).join('')], show: { lit: 'a1>' }, do: { order: 'a1>' },
      text: `<p><b>${sum} in ${count(n, 'cell')}.</b> Which digits are it? The order does not matter.</p>`,
      tip: `T${name.slice(1)} for ${count(n, 'cell')} is ${end}.`,
      done: `${plus(way)}. ${next ? `One ${low ? 'more' : 'less'} than ${end}, ${name}.` : `T${name.slice(1)}.`}`,
    };
  },

  /** What does the slack say? The highest digit, the lowest one, or a certain one. */
  slack() {
    const low = Math.random() < 0.5, n = between(2, 5), s = between(1, 7 - n);
    const end = low ? smallest(n) : largest(n), sum = low ? end + s : end - s, says = slackSays(n, sum);
    if (says.low !== low || says.slack !== s) return QUIZ.slack();   // in the middle, where the other end is closer
    const certain = says.certain.length === 1 && Math.random() < 0.6, how = `Slack ${low ? `${sum} − ${end}` : `${end} − ${sum}`} = ${s}`;
    const limit = low ? `Cells + slack: ${n} + ${s} = ${says.limit}` : `The lowest digit of ${plus(ways(n, end)[0])}, minus the slack: ${10 - n} − ${s} = ${says.limit}`;
    return {
      rows: [digits(any(ways(n, sum))).join('')], show: { lit: 'a1>' },
      do: certain ? { answer: says.certain[0], certain } : { answer: says.limit, lowest: !low },
      text: `<p><b>${sum} in ${count(n, 'cell')}.</b> ${certain ? 'Which digit is certain?' : `What is the ${low ? 'highest' : 'lowest'} digit that fits?`}</p>`,
      tip: `The ${low ? 'smallest' : 'largest'} total for ${count(n, 'cell')} is ${end}. So how much is the slack?`,
      done: certain ? `${how}, and cells − slack = ${n - s}. So one digit is certain, counted from the ${low ? 'bottom' : 'top'}: the <b>${says.certain[0]}</b>.` : `${how}. ${limit}.`,
    };
  },
};
