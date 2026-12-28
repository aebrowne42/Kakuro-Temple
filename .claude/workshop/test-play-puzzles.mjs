// Plays whole puzzles in a real browser: with the coach, by hand, with mistakes, and after closing the game: node test-play-puzzles.mjs [coach | coach2 | hand] [width] [height]
import { hands } from './hands.mjs';
const [kind = 'hand', width = 990, height = 605] = process.argv.slice(2).map((x) => Number(x) || x), h = await hands({ width, height, seed: Number(process.env.SEED ?? 1) }), { g, page, key, click, cell, expect, check, wrong } = h;
const play = () => g.run(() => { const { play } = K.screen; return { digits: play.digits, notes: play.notes, sol: play.puzzle.solution, cells: play.puzzle.cells, left: play.left, over: play.over, asked: play.asked, pencil: play.pencil, chosen: play.board.chosen, near: play.board.near, kind: play.hint?.kind }; });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const LISTS = { coach: [['easy', 8], ['bridge', 8], ['medium', 8]], coach2: [['tough', 6], ['hard', 6], ['expert', 6], ['tough', 8]] };
if (LISTS[kind]) for (const [level, size] of LISTS[kind]) {
  const where = `${level} ${size}`, by = {}; await g.run(([l, s]) => K.newPuzzle(l, s), [level, size]); await check(`${where}, making`); await h.made(where); await check(where); if (size === 6) await click('writeNotes');
  for (let n = 0; n < 900 && !(await play()).over; n++) {
    await click('hint'); const s = await expect(where, 'tip'); if (!s.text || (await play()).kind !== 'step') { wrong(where, `the coach does not know the way: ${s.text}`); break; }
    if (n % 9 === 0) await check(`${where}, hint ${n}`); if (s.html.includes('doIt')) { const name = /<b>(.*?)<\/b>/.exec(s.html)?.[1]; by[name] = (by[name] ?? 0) + 1; await click('doIt'); }
  }
  await expect(where, 'yes', 'Solved!'); await check(`${where}, solved`); console.log(`   ${where}: ${JSON.stringify(by)}`);
  if (await g.run(() => K.begun)) wrong(where, 'is still kept after it was solved');
} else {
  // By hand: the arrows, notes, taking back, and mistakes that the coach has to find.
  await g.run(() => K.newPuzzle('medium', 8)); await h.made('hand'); let p = await play(); const { sol, cells } = p;
  await cell(3); p = await play(); if (p.chosen !== 3 || !same(p.near, [cells[3].across, cells[3].down])) wrong('choose', JSON.stringify(p.near));
  const next = cells.findIndex((c) => c.y === cells[3].y && c.x > cells[3].x); await key('ArrowRight'); if ((await play()).chosen !== next) wrong('arrow', `${(await play()).chosen} instead of ${next}`); await key('ArrowLeft'); if ((await play()).chosen !== 3) wrong('arrow', 'does not come back');
  await page.keyboard.down('Shift'); await key('Digit4', 'Digit6'); await page.keyboard.up('Shift'); await g.step(1); if ((await play()).notes[3] !== 40) wrong('notes with Shift', (await play()).notes[3]);
  await key('n', '4'); p = await play(); if (p.notes[3] !== 32 || !p.pencil) wrong('notes with the pencil', p.notes[3]); await cell(3, 9); if ((await play()).notes[3] !== 32 + 256) wrong('note with the mouse', (await play()).notes[3]); await check('notes');
  await key('n', String(sol[3])); p = await play(); if (p.digits[3] !== sol[3] || p.notes[3]) wrong('digit', JSON.stringify([p.digits[3], p.notes[3]])); await click('undo'); p = await play(); if (p.digits[3] || p.notes[3] !== 288) wrong('undo', JSON.stringify([p.digits[3], p.notes[3]]));
  await key('z', 'z', 'z', 'z', 'z', 'z'); p = await play(); if (p.notes.some(Boolean) || p.digits.some(Boolean)) wrong('undo everything', JSON.stringify(p.notes));
  await cell(0); await key(String(sol[0])); await key('Backspace'); if ((await play()).digits[0]) wrong('erase', 'does nothing'); await click('writeNotes'); await check('all notes'); p = await play(); if (p.notes.some((set, c) => !(set & 1 << sol[c] - 1))) wrong('write notes', 'the right digit is missing');
  // A wrong digit.
  const w = sol[5] % 9 + 1, tidy = (await play()).notes; await cell(5); await key(String(w)); if (same(tidy, (await play()).notes)) wrong('wrong digit', 'leaves all notes as they are'); await click('hint'); await expect('wrong digit', 'tip', 'One digit is not right'); await click('hint'); await expect('wrong digit', 'tip', '✕'); await check('wrong digit'); await click('takeOut'); p = await play(); if (p.digits[5]) wrong('wrong digit', 'is still there'); if (!same(tidy, p.notes)) wrong('wrong digit', `the notes did not come back: ${p.notes.map((set, c) => (set === tidy[c] ? '' : `${c}: ${tidy[c]} ${set}`)).filter(Boolean)}`);
  // A right note is crossed out.
  await key('n'); await cell(7); if (!((await play()).notes[7] & 1 << sol[7] - 1)) await key(String(sol[7])); await key(String(sol[7])); await g.run((c) => { if (!K.screen.play.notes[c]) K.screen.play.notes[c] = 511 & ~(1 << K.screen.play.puzzle.solution[c] - 1); }, 7);
  await click('hint'); let s = await expect('lost note', 'tip', 'A note is missing'); await check('lost note'); if (/undefined|null/.test(s.text)) wrong('lost note', s.text); await click('putBack'); if (!((await play()).notes[7] & 1 << sol[7] - 1)) wrong('lost note', 'is not back'); await key('n');
  // Every clue answers.
  const clues = page.locator('.clue'); for (let i = 0; i < await clues.count(); i++) { const b = await clues.nth(i).locator('span').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await g.step(1); await expect(`clue ${i}`, 'info', 'way'); } await check('a clue');
  // Close the game and open it again.
  for (let c = 0; c < 6; c++) { await cell(c); await key(String(sol[c])); } p = await play(); await g.begin(); await h.know(); await check('home with a puzzle'); await click('goOn'); const q = await play();
  if (!same(p.digits, q.digits) || !same(p.notes, q.notes) || !same(p.sol, q.sol) || !same(p.asked, q.asked)) wrong('saving', 'the puzzle is not the same'); await check('going on');
  // The cheat sheet keeps the keys to itself.
  await click('sheet'); await check('cheat sheet'); await cell(8).catch(() => {}); await page.locator('.sheet [data-arg="4,14"]').hover(); await g.step(1); if (!/14 in four cells/.test(await g.run(() => document.querySelector('.sheet .answer').innerText))) wrong('cheat sheet', 'does not answer to the mouse');
  await key('5'); if (!same((await play()).digits, q.digits)) wrong('cheat sheet', 'lets keys through'); await key('Escape'); if (await page.locator('.sheet').count()) wrong('cheat sheet', 'does not close'); await click('sheet'); await page.mouse.click(4, 300); await g.step(1); if (await page.locator('.sheet').count()) wrong('cheat sheet', 'does not close beside it');
  // Full, but wrong. Then right.
  for (let c = 6; c < sol.length; c++) { await cell(c); await key(String(c === sol.length - 1 ? sol[c] % 9 + 1 : sol[c])); } await expect('full', 'tip', 'does not add up'); await check('full'); await click('hint'); await click('hint'); await click('takeOut'); await cell(sol.length - 1); await key(String(sol.at(-1)));
  s = await expect('solved', 'yes', 'Solved!'); if (!(await play()).over) wrong('solved', 'is not over'); await check('solved'); if (await g.run(() => K.begun)) wrong('solved', 'is still kept'); await check('solved'); await click('home'); if (await page.locator('[data-do=goOn]').count()) wrong('home', 'offers the solved puzzle');
  // The start page: level, size, sound.
  await click('level', 'hard'); await click('size', 6); await check('home, hard'); await click('start'); await h.made('start'); if (!await g.run(() => K.screen.level.id === 'hard' && K.screen.size === 6)) wrong('start', 'makes another puzzle'); await click('mute'); if (await g.run(() => K.sounds.on)) wrong('sound', 'is still on'); await g.begin(); await h.know(); if (await g.run(() => K.sounds.on || K.progress.level !== 'hard')) wrong('saving', 'forgets the sound or the level');
}
await h.end(LISTS[kind] ? 'With the coach' : 'By hand');
