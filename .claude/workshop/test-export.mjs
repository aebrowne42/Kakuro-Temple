// The finished single file, opened the way a friend would open it, with the real clock: node test-export.mjs
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { SHOTS } from './play.mjs';
const { chromium } = createRequire('file:///C:/spritez/package.json')('playwright-core'), file = path.join(SHOTS, 'game.html'); let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(`${ok ? 'fine ' : 'WRONG'} ${what}`); };
console.log(execFileSync(process.execPath, ['pack.mjs', '../..', file], { cwd: import.meta.dirname }).toString().trim());
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), log = [];
page.on('console', (m) => log.push(`${m.type()}: ${m.text()}`)); page.on('pageerror', (e) => log.push(`error: ${e.stack}`)); page.setDefaultTimeout(15000);
await page.goto(pathToFileURL(file).href); await page.waitForSelector('.lesson'); await page.waitForTimeout(500);
const fonts = await page.evaluate(() => document.fonts.ready.then(() => [...document.fonts].map((f) => `${f.family.replaceAll('"', '')} ${f.status}`))); check(['Potta', 'ZenKaku', 'ZenKakuBold'].every((n) => fonts.includes(`${n} loaded`)), `the fonts are there: ${fonts}`);
await page.screenshot({ path: path.join(SHOTS, 'export-home.png') });
await page.click('.lesson[data-arg="slack"]'); await page.waitForSelector('.bars'); check(true, 'a lesson opens'); await page.click('.brand');
await page.click('[data-do="start"]'); await page.waitForSelector('.cell'); await page.click('.cell[data-cell="2"]'); await page.keyboard.press('5', { delay: 50 }); await page.waitForTimeout(100); check(await page.textContent('.cell[data-cell="2"] b') === '5', 'a digit can be typed');
await page.click('[data-do="hint"]'); await page.waitForTimeout(100); check((await page.textContent('.say')).length > 10, `the coach speaks: "${(await page.textContent('.say')).slice(0, 60)}"`); await page.screenshot({ path: path.join(SHOTS, 'export-puzzle.png') });
await page.reload(); await page.waitForSelector('.lesson'); check(await page.isVisible('[data-do="goOn"]'), 'after opening it again, it offers to go on'); await page.click('[data-do="goOn"]'); await page.waitForSelector('.cell'); check(await page.textContent('.cell[data-cell="2"] b') === '5', 'and the digit is still there');
const errors = log.filter((l) => /^(error|warning)/.test(l) && !/GPU stall|ReadPixels/.test(l)); check(!errors.length, `no errors ${[...new Set(errors)].slice(0, 5).join('\n')}`); await browser.close(); process.exitCode = bad ? 1 : 0;
