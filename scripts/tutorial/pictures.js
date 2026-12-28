// The pictures in the lessons that are not boards. The numbers were measured with the puzzles of this game, see .claude/workshop/measure.mjs.
import { digits, largest, setOf, size, slackSays, smallest, ways } from '../kakuro/sums.js';
import { and, count, inOrder, plus } from '../kakuro/words.js';

const picture = (title, inside, note) => `<div class="picture"><h3>${title}</h3>${inside}${note ? `<small>${note}</small>` : ''}</div>`;

/** Bars with a name on the left and their number at the end: [[name, number out of 100, grey?]] */
function bars(list, sign = '') {
  const row = ([name, value, grey]) => `<span>${name}</span><u class="${grey ? 'was' : ''}" style="--v:${value}">${value}${sign}</u>`;
  return `<div class="bars">${list.map(row).join('')}</div>`;
}

/** Every clue there is, one line for every number of cells. The gold ones say something before a digit is filled in. */
export function lantern() {
  let lines = '';
  for (let n = 2; n <= 9; n++) {
    lines += `<div><em>${n}</em>`;
    for (let sum = smallest(n); sum <= largest(n); sum++) lines += `<button data-do="clue" data-arg="${n},${sum}" class="${kind(n, sum)}">${sum}</button>`;
    lines += '</div>';
  }
  return `<div class="lantern">${lines}</div>
    <div class="key">
      <span><i class="one"></i>only one way</span>
      <span><i class="some"></i>leaves out some digits</span>
      <span><i></i>allows every digit</span>
    </div>`;
}
function kind(n, sum) {
  const all = ways(n, sum), possible = setOf(all.flatMap(digits));
  return all.length === 1 ? 'one' : size(possible) < 9 ? 'some' : '';
}

/** What can be said about a clue, in words. */
function aboutClue(n, sum) {
  const all = inOrder(ways(n, sum)).map((way) => plus(way).replaceAll(' ', '')), { slack, low, limit, certain } = slackSays(n, sum);
  let says = `Slack ${slack}: too much to say anything.`;
  if (n === 9) says = 'All nine digits.';
  else if (n === 8) says = `Only the ${45 - sum} is missing, because all nine digits make 45.`;
  else if (n + slack < 9) says = `Slack ${slack}: nothing ${low ? 'above' : 'below'} ${limit}${certain.length ? `, certain: ${and(certain)}` : ''}.`;
  return `<b>${sum} in ${count(n, 'cell')}.</b> ${says}<br>${all.length === 1 ? 'Only one way' : `${all.length} ways`}: ${all.join(', ')}`;
}

/** Shows that under the lantern, and marks the clue. `which` is for example "3,8". */
export function showClue(place, which) {
  place.querySelector('.answer').innerHTML = aboutClue(...which.split(',').map(Number));
  for (const b of place.querySelectorAll('.lantern button')) b.classList.toggle('on', b.dataset.arg === which);
}

export const ROUTINE = `<ol class="steps">
  <li><b>What has just changed?</b><span>A new digit or a crossed-out note changes two runs. Look at both.</span></li>
  <li><b>Two cells left?</b><span>Every digit needs its partner. And one cell left gets the rest.</span></li>
  <li><b>Little slack?</b><span>Highest digit = cells + slack. Then check what crosses there.</span></li>
  <li><b>Certain digits, pairs?</b><span>What must be in this run, and where can it go? What is used up?</span></li>
  <li><b>A corner?</b><span>Add up across and down. Does only one cell stick out?</span></li>
  <li><b>Then a list.</b><span>Three to five empty cells, few ways. Strike out what the notes forbid.</span></li>
</ol>`;

const STAIRS = [['with what you know', 5, true], ['and slack', 30], ['and partners', 49], ['and area sums', 71], ['and certain digits', 93], ['and pairs', 100]];
const WORTH = [['1 way left', 10, true], ['2 ways', 52], ['3 ways', 55], ['4 ways', 56], ['5 ways', 67], ['6 ways', 55], ['7 or more', 49]];
const NEAR = '<b>Gold:</b> in a run that had just changed (92%). <b>Grey:</b> somewhere else. Counted in 1,800 puzzles, 132,896 steps.';

/** `picture` in lessons.js is one of these names. */
export const PICTURES = {
  stairs: () => picture('Of 100 cells in a medium puzzle, you can fill in ...', bars(STAIRS), 'Average of 163 medium puzzles, 8 by 8 cells, made by this game.'),
  clues: () => `${picture('All clues, by number of cells', lantern())}<div class="answer">Click a clue to see all ways to make it.</div>`,
  worth: () => picture('Is there anything new in a run?', bars(WORTH, '%'), 'Counted in 1,800 puzzles, whenever nothing followed from the last change.'),
  near: () => picture('Where was the next step?', `<div class="ten">${'<i class="on"></i>'.repeat(9)}<i></i></div>`, NEAR),
  routine: () => picture('The routine', ROUTINE),
  never: () => picture('Solved by looking at one run at a time', '<div class="big">310</div><p>of 313 published puzzles</p>', 'Helmut Simonis, “Kakuro as a Constraint Problem”, 2008.'),
};
