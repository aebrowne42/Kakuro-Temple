// Pictures of how the coach explains each strategy in a real puzzle: node hints.mjs [width] [height]
import { game, SHOTS } from './play.mjs';
const [w = 990, h = 605] = process.argv.slice(2).map(Number), g = await game({ width: w, height: h, seed: Number(process.env.SEED ?? 1) });
const WANT = { must: 'medium', slack: 'bridge', partner: 'bridge', pair: 'medium', reserved: 'medium', area: 'medium', list: 'tough', seat: 'hard', areas: 'expert' };
for (const [by, level] of Object.entries(WANT)) {
  const name = await g.run(async ([by, level]) => {
    const K = S.scene.find('Tutorial').getScript('tutorial'), [{ make, finish }, { LEVELS }, { ideaOf }] = await Promise.all(['generator', 'levels', 'words'].map((f) => import(`/scripts/kakuro/${f}.js`)));
    const puzzle = finish(make({ ...LEVELS.find((l) => l.id === level), need: [by], wide: 8, high: 8 })), none = () => puzzle.cells.map(() => 0);   // cannot be solved without this strategy, so it has to come
    K.begun = { level, cells: 8, rows: puzzle.toRows(), digits: none(), notes: none() }; K.goOn();
    const p = K.screen.play; p.writeNotes();
    for (let n = 0; n < 400 && !p.over; n++) { p.askHint(); p.askHint(); p.askHint(); if (p.hint?.step && ideaOf(p.hint.step) === by) return p.hint.x.name; p.doIt(); }
    return '';
  }, [by, level]);
  await g.step(2); await g.shot(`hint-${by}`); console.log(by, name || 'NOT FOUND');
}
console.log(SHOTS); process.exitCode = await g.close() ? 1 : 0;
