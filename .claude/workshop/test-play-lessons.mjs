// Plays lessons in a real browser, with mouse and keyboard, first wrong and then right: node test-play-lessons.mjs [part 0 to 2] [width] [height]
import { hands } from './hands.mjs';
const [part = -1, width = 990, height = 605] = process.argv.slice(2).map(Number), h = await hands({ width, height, seed: Number(process.env.SEED ?? 1) }), { g, key, click, cell, expect, check, wrong } = h;
await g.run(async () => { window.L = (await import('/scripts/tutorial/lessons.js')).LESSONS; });
const lessons = (await g.run(() => L.map((l) => ({ id: l.id, pages: l.pages.length })))).filter((_, i) => part < 0 || i % 3 === part), plain = (html) => html.replace(/<[^>]+>/g, '');
let tasks = 0;
for (const { id, pages } of lessons) {
  if (await g.run(() => Boolean(K.screen.lesson?.id))) await click('home'); await check('home'); await click('lesson', id);
  for (let k = 0; k < pages; k++) {
    const where = `${id} ${k + 1}`; await check(where);
    const p = await g.run(() => { const { page, desk, play } = K.screen, t = play ? null : desk?.task; return { solve: Boolean(play), done: page.done, sol: desk?.puzzle.solution, cells: desk?.puzzle.runs[t?.order ?? 0].cells, notes: desk?.notes, fill: t?.fill, order: t?.order, answer: t?.answer, together: t?.together, cross: t?.cross, ways: t?.ways !== undefined ? desk.ways.map((w) => w.why) : null }; });
    if (p.solve || p.fill) tasks++;
    if (p.solve && tasks % 2) for (let n = 0; n < 400 && !await g.run(() => K.screen.ready); n++) {   // with the coach: it has to know the way with what was taught so far
      await click('hint'); const s = await h.say(); if (!/tip/.test(s.kind)) { wrong(where, `the coach says ${s.kind}: ${s.text}`); break; }
      if (n < 9) await check(`${where}, hint`); if (s.html.includes('doIt')) await click('doIt');
    } else if (p.solve) for (let c = 0; c < p.sol.length; c++) { await cell(c); await key(c % 2 ? `Digit${p.sol[c]}` : `Numpad${p.sol[c]}`); }
    if (p.answer) {
      await key(String(p.answer % 9 + 1)); await expect(where, 'no'); await click('hint'); await expect(where, 'tip'); await check(`${where}, tip`);
      await click('digit', p.answer);
    }
    if (p.ways) {
      await click('way', p.ways.findIndex((w) => !w)); await expect(where, 'no', 'This one is possible'); await click('hint'); await expect(where, 'tip');
      for (const [i, w] of p.ways.entries()) if (w) { await click('way', i); await expect(where, 'yes'); }
      await check(`${where}, list`);
    }
    if (p.cross?.length) {
      const out = new Map(p.cross), c = p.notes.findIndex((set, x) => set & ~(out.get(x) ?? 0)), keep = p.notes[c] & ~(out.get(c) ?? 0);
      await cell(c, 32 - Math.clz32(keep)); await expect(where, 'no', 'Not yet'); await click('hint'); await expect(where, 'tip'); await check(`${where}, crossing`);
      for (const [x, set] of p.cross) for (let d = 1; d < 10; d++) if (set & 1 << d - 1) { await cell(x, d); await expect(where, 'yes'); }
    }
    if (p.order !== undefined) {
      const right = p.cells.map((c) => p.sol[c]); await key(String([1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => !right.includes(d)))); await expect(where, 'no', 'There is no way');
      await key(String(right.at(-1))); await key(String(right.at(-1))); await expect(where, 'no', 'there already'); for (const d of right.slice(0, -1)) await key(String(d));
    }
    if (p.fill?.length) for (const c of p.fill) {
      await key(String(p.sol[c] % 9 + 1)); await expect(where, 'no'); await check(`${where}, wrong digit`); if (c === p.fill[0]) { await click('hint'); await expect(where, 'tip'); }
      await key(String(p.sol[c]));
    }
    if (p.done) await expect(where, 'yes', plain(p.done));
    if (!await g.run(() => K.screen.ready)) wrong(where, 'is not finished'); await check(`${where}, done`);
    if (k % 2) await key('Enter'); else await click('next');
    if (await g.run(() => K.screen.k) !== k + 1) wrong(where, 'does not go on');
  }
  await check(`${id}, end`); if (!await g.run((id) => K.progress.done[id], id)) wrong(id, 'is not marked as done');
  await click('back'); if (await g.run(() => K.screen.k) !== pages - 1) wrong(id, 'does not go back');
}
await h.end(`${lessons.length} lessons with ${tasks} tasks`);
