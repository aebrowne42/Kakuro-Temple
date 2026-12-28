// How long does somebody really wait for a puzzle, and does the game stay smooth meanwhile? With the real clock: node real-time.mjs level ...
import { game, wait } from './play.mjs';
const g = await game({ steps: false, width: 990, height: 605 }), SECONDS = 40, t0 = Date.now();
const out = await g.run(async ([levels, ms]) => {
  const K = S.scene.find('Tutorial').getScript('tutorial'), { exercise } = await import('/scripts/tutorial/drills.js'), frame = () => new Promise((r) => requestAnimationFrame(r)), end = performance.now() + ms, out = [];
  const time = async (name, start) => { const list = []; for (let k = 0; k < 7 && performance.now() < end; k++) { K.home(); K.maker.jobs = []; K.maker.stock.clear(); const t = performance.now(); start(); while (document.querySelector('.wait') && performance.now() < end + 9000) await frame(); list.push(Math.round(performance.now() - t)); } out.push(`${name}: ${list.sort((a, b) => a - b).join(', ')} ms`); };
  for (const l of levels) if (l.startsWith('drill')) await time(l, () => K.practise(l.slice(6), 'drill')); else for (const s of [8, 10]) await time(`${l} ${s}`, () => K.newPuzzle(l, s));
  // Frames while something is made in the background.
  K.home(); K.maker.jobs = []; K.maker.stock.clear(); K.newPuzzle('easy', 6); while (document.querySelector('.wait')) await frame(); K.maker.prepare('x', () => exercise('whatif', 8)); const gaps = []; let last = performance.now(); for (let k = 0; k < 90; k++) { await frame(); const now = performance.now(); gaps.push(now - last); last = now; } gaps.sort((a, b) => a - b); out.push(`frames in the background: middle ${gaps[45].toFixed(1)}, slowest ${gaps[89].toFixed(1)} ms`);
  return out;
}, [process.argv.slice(2), SECONDS * 1000]);
console.log(out.join('\n')); process.exitCode = await g.close() ? 1 : 0;
