// Pictures of all pages of the lessons, nine on a sheet: node all-pages.mjs [width] [height] [lesson ids ...]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { game, SHOTS } from './play.mjs';
const [w = 990, h = 605, ...ids] = process.argv.slice(2), g = await game({ width: Number(w), height: Number(h) }), names = [];
await g.run(async () => { window.K = S.scene.find('Tutorial').getScript('tutorial'); window.L = (await import('/scripts/tutorial/lessons.js')).LESSONS; });
const list = await g.run(() => L.map((l) => [l.id, l.pages.length]));
for (const [id, n] of list.filter(([id]) => !ids.length || ids.includes(id))) for (let k = 0; k <= n; k++) { await g.run(([id, k]) => { K.lesson(id); K.screen.show(k); }, [id, k]); await g.step(2); await g.shot(`page-${id}-${k + 1}`); names.push(`page-${id}-${k + 1}`); }
const p = await g.browser.newPage({ viewport: { width: 1500, height: 940 } });
for (let i = 0; i * 9 < names.length; i++) {
  await p.goto(pathToFileURL(SHOTS).href + '/'); await p.setContent(''); const pics = names.slice(i * 9, i * 9 + 9).map((n) => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(SHOTS, `${n}.png`)).toString('base64')}"><figcaption>${n}</figcaption></figure>`);
  await p.setContent(`<style>body{margin:6px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font:12px sans-serif;background:#888}figure{margin:0}img{width:100%;display:block}</style>${pics.join('')}`); await p.screenshot({ path: path.join(SHOTS, `sheet-${i + 1}.png`) });
}
console.log(`${names.length} pages, ${Math.ceil(names.length / 9)} sheets in ${SHOTS}`); process.exitCode = await g.close() ? 1 : 0;
