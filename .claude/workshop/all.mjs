// Runs all tests at the same time, after a quick look whether the game starts at all: node all.mjs [names ...]   -v also shows what the fine ones say
import { spawn } from 'node:child_process'; import os from 'node:os';
const JOBS = {
  logic: ['test-logic.mjs', '12'], texts: ['test-lessons.mjs'], export: ['test-export.mjs'],
  'lessons 1': ['test-play-lessons.mjs', '0'], 'lessons 2': ['test-play-lessons.mjs', '1'], 'lessons 3': ['test-play-lessons.mjs', '2'], 'lessons, big window': ['test-play-lessons.mjs', '-1', '1920', '1080'],
  'practice 1': ['test-play-practice.mjs', '0'], 'practice 2': ['test-play-practice.mjs', '1'], 'practice 3': ['test-play-practice.mjs', '2'],
  'puzzles, coach': ['test-play-puzzles.mjs', 'coach'], 'puzzles, coach 2': ['test-play-puzzles.mjs', 'coach2'], 'puzzles by hand': ['test-play-puzzles.mjs', 'hand'],
  'puzzles, big window': ['test-play-puzzles.mjs', 'hand', '1920', '1080'], 'puzzles, small window': ['test-play-puzzles.mjs', 'hand', '820', '560'], 'puzzles, tall window': ['test-play-puzzles.mjs', 'hand', '430', '820'],
};
const run = (name, args, limit = 75) => new Promise((done) => {
  const t0 = Date.now(), p = spawn(process.execPath, args, { cwd: import.meta.dirname }); let text = ''; p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; });
  const stop = setTimeout(() => { text += '\nSTOPPED: took too long'; p.kill(); }, limit * 1000);
  p.on('close', (code) => { clearTimeout(stop); done({ name, ok: code === 0 && !/STOPPED/.test(text), text: text.trim(), took: ((Date.now() - t0) / 1000).toFixed(1) }); });
});
const words = process.argv.slice(2), quiet = !words.includes('-v'), wanted = words.filter((w) => w !== '-v'), t0 = Date.now(), smoke = await run('smoke', ['smoke.mjs'], 40);
if (!smoke.ok) { console.log(`THE GAME DOES NOT START\n${smoke.text}`); process.exit(1); }
const list = Object.entries(JOBS).filter(([n]) => !wanted.length || wanted.some((w) => n.startsWith(w))), results = [], most = Number(process.env.MOST) || Math.min(6, Math.max(2, Math.floor(os.cpus().length / 3)));   // not all of the computer: somebody may be working on it
await Promise.all(Array.from({ length: most }, async () => { for (let j = list.shift(); j; j = list.shift()) results.push(await run(...j)); }));
for (const r of results.sort((a, b) => a.ok - b.ok)) console.log(`${r.ok ? 'fine ' : 'WRONG'} ${r.name.padEnd(22)} ${r.took} s${r.ok && quiet ? '' : `\n${r.text.replace(/^/gm, '      ')}`}`);
console.log(`${results.filter((r) => r.ok).length} of ${results.length} fine, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exitCode = results.every((r) => r.ok) ? 0 : 1;
