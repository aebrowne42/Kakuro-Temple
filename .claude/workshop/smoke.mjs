// Does the game start at all? The first thing to run after a change: node smoke.mjs
import { hands } from './hands.mjs';
const h = await hands({ width: 990, height: 605 }); await h.check('home'); await h.click('lesson', 'slack'); await h.check('a lesson'); await h.end(`It starts (after ${(h.g.took / 1000).toFixed(1)} s)`);
