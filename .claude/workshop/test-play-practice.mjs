// Plays the exercises and the quick questions in a real browser: node test-play-practice.mjs [part 0 to 2] [width] [height]
import { hands } from './hands.mjs';
const [part = -1, width = 990, height = 605] = process.argv.slice(2).map(Number), h = await hands({ width, height, seed: Number(process.env.SEED ?? 1) }), { g, key, click, cell, expect, check, wrong } = h;
const list = (await g.run(async () => { window.L = (await import('/scripts/tutorial/lessons.js')).LESSONS; return L.flatMap((l) => [...(l.quiz ? [[l.id, 'quiz']] : []), ...(l.drill ? [[l.id, 'drill']] : [])]); })).filter((_, i) => part < 0 || i % 3 === part);
const right = () => g.run(() => K.screen.right), bits = (set) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => set & 1 << d - 1);
let done = 0;
for (const [id, kind] of list) {
  await g.run(([id, kind]) => K.practise(id, kind), [id, kind]);
  for (let n = 0; n < 6; n++) {
    const where = `${id} ${kind} ${n + 1}`, helped = n === 1 || n === 3; await h.made(where); await check(where); const before = await right();
    const p = await g.run(() => { const { desk } = K.screen, { e, task } = desk; return e ? { sol: e.puzzle.solution, step: { by: e.step.by, place: e.step.place, cross: e.step.cross }, digits: desk.digits, notes: desk.notes } : { sol: desk.puzzle.solution, answer: task.answer, order: task.order !== undefined }; });
    if (helped) { await click('hint'); await expect(where, 'tip'); await check(`${where}, tip`); if (n === 3) { await click('hint'); const s = await expect(where, 'tip'); if (kind === 'drill' && s.text.length < 40) wrong(where, `explains only "${s.text}"`); await check(`${where}, explained`); } }
    if (p.answer) { if (n === 2) { await key(String(p.answer % 9 + 1)); await expect(where, 'no'); } if (n % 2) await key(String(p.answer)); else await click('digit', p.answer); }
    else if (p.order) { if (n === 2) { await key(String([1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => !p.sol.includes(d)))); await expect(where, 'no'); } for (const d of p.sol) await key(String(d)); }
    else if (p.step.place) {
      const [[c, d]] = p.step.place;
      if (n === 2) { await cell(c); await key(String(d % 9 + 1)); await expect(where, 'no'); await check(`${where}, wrong digit`); }   // a wrong digit, then a right one in a cell where it does not follow yet
      if (n === 4) for (let x = 0; x < p.sol.length && x < 40; x++) if (x !== c && !p.digits[x]) { await cell(x); await key(String(p.sol[x])); if (await g.run(() => K.screen.ready)) break; await expect(where, 'no', 'one step'); }
      if (!await g.run(() => K.screen.ready)) { await cell(c); await key(String(d)); }
    } else {
      const gone = new Map(p.step.cross);
      if (n === 2) { const c = p.notes.findIndex((set, x) => set && !gone.has(x) && !p.digits[x]); if (c >= 0) { await cell(c, p.sol[c]); await expect(where, 'no'); await check(`${where}, wrong note`); } }
      for (const [c, set] of p.step.cross) for (const d of bits(set)) if (!await g.run(() => K.screen.ready)) { if (n === 5) { await cell(c, bits(p.notes[c] & ~set)[0] ?? 5).catch(() => {}); } await cell(c, d); if (n !== 5) await expect(where, 'yes'); }
    }
    if (!await g.run(() => K.screen.ready)) { const s = await h.say(); wrong(where, `not finished, says "${s.text.slice(0, 160)}"`); await click('another'); continue; }
    await expect(where, 'yes'); await check(`${where}, done`); done++;
    if (await right() !== before + (helped ? 0 : 1)) wrong(where, `counts ${await right()} after ${before}${helped ? ' with help' : ''}`);
    if (n === 5) break; if (n % 2) await key('Enter'); else await click('another');
  }
}
await h.end(`${list.map(([id, kind]) => `${id} ${kind}`).join(', ')}: ${done} exercises`);
