// Takes pictures of screens: node look.mjs [width] [height] name=code ...   The code runs in the page, `K` is the main script.
import { game, SHOTS } from './play.mjs';
const [w, h] = process.argv.slice(2), list = process.argv.slice(4), g = await game({ width: Number(w) || 990, height: Number(h) || 605 });
await g.run(() => { window.K = S.scene.find('Tutorial').getScript('tutorial'); });
for (const x of list) { const i = x.indexOf('='), name = x.slice(0, i), code = x.slice(i + 1); try { await g.run((c) => new Function(c)(), code); } catch (e) { console.log(name, 'ERROR', e.message.split('\n')[0]); } for (let k = 0; k < 400 && await g.run(() => !!document.querySelector('.wait')); k++) await g.step(1); await g.step(3); await g.page.evaluate(() => document.fonts.ready.then(() => 1)); await g.shot(name); }
console.log(SHOTS); process.exitCode = await g.close() ? 1 : 0;
