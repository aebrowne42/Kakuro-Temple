// What the browser tests have in common: hands that click and type like a player, and eyes that check every screen.
import { game, wait } from './play.mjs';
export async function hands(options) {
  const g = await game(options), { page } = g; let bad = 0, seen = 0;
  const know = () => g.run(() => { window.K = S.scene.find('Tutorial').getScript('tutorial'); });
  await know();
  const h = {
    g, page, know, get bad() { return bad; }, get seen() { return seen; },
    wrong(where, what) { bad++; if (bad < 25) console.log(`WRONG ${where}: ${what}`); },
    /** A button by what it does: data-do and data-arg. */
    async click(act, arg) {
      const at = await g.run(([act, arg]) => {
        const all = [...document.querySelectorAll(`[data-do="${act}"]`)].filter((b) => (arg === undefined || b.dataset.arg === String(arg)) && b.getClientRects().length); let why = 'is not there';
        for (const b of all) { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); if (b.disabled) why = 'is switched off'; else if (!b.contains(hit)) why = `is covered by ${hit?.className || hit?.tagName}`; else return [x, y]; }
        return why;
      }, [act, arg]);
      if (typeof at === 'string') throw new Error(`the button ${act} ${arg ?? ''} ${at}`);
      await page.mouse.click(...at); await g.step(1);
    },
    async key(...names) { for (const k of names) { await page.keyboard.press(k); await g.step(1); } },
    /** Clicks a cell, or the place of a note in it. */
    async cell(c, d = 5) { const b = await page.locator(`.cell[data-cell="${c}"]`).boundingBox(); await page.mouse.click(b.x + b.width * ((d - 1) % 3 + 0.5) / 3, b.y + b.height * (Math.floor((d - 1) / 3) + 0.5) / 3); await g.step(1); },
    say: () => g.run(() => { const s = document.querySelector('.kakuro .say'); return { kind: s?.className.replace('say', '').trim() ?? '', text: s?.textContent ?? '', html: s?.innerHTML ?? '' }; }),
    /** Waits until a puzzle or an exercise is made. */
    async made(where) { for (let k = 0; k < 900; k++) { if (!await g.run(() => !!document.querySelector('.kakuro .wait'))) return; await g.step(1); } h.wrong(where, 'nothing was made'); },
    /** Nothing cut off, nothing on top of something else, and no words such as "undefined". */
    async check(where) {
      seen++;
      const look = () => g.run(() => {
        const out = [], root = document.querySelector('.kakuro'), text = root.innerText, q = (s) => [...root.querySelectorAll(s)], box = (e) => e.getBoundingClientRect(), W = innerWidth, H = innerHeight, u = parseFloat(getComputedStyle(root).getPropertyValue('--u'));
        const odd = /undefined|NaN|\bnull\b|\[object|\{story|  ,| \.(?!\.)|\.\./.exec(text.replaceAll('...', '…')); if (odd) out.push(`odd text "${odd[0]}": ${text.slice(Math.max(0, odd.index - 40), odd.index + 40).replaceAll('\n', ' ')}`);
        for (const e of q('button, h2, .text, .say, .board, .picture')) { const b = box(e); if (!b.width || e.closest('.read, .home, .sheet') && !e.matches('.board')) continue; if (b.left < -1 || b.right > W + 1 || b.top < -1 || b.bottom > H + 1) out.push(`${e.className || e.tagName} "${e.innerText.slice(0, 20)}" is outside of the window`); }
        for (const e of q('.btn, .link, .lesson b, h2, .lantern button')) if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') out.push(`"${e.innerText.slice(0, 24)}" is cut off (${e.scrollWidth} in ${e.clientWidth})`);
        for (const e of q('.low .btn')) if (box(e).height > 44 * u) out.push(`the button "${e.innerText}" has two lines`);
        const stage = root.querySelector('.stage'); if (stage) { const s = box(stage); for (const e of q('.stage .board, .stage .picture')) { const b = box(e); if (b.left < s.left - 1 || b.right > s.right + 1 || b.top < s.top - 1 || b.bottom > s.bottom + 1) out.push(`the ${e.className} is bigger than its place`); } }
        for (const e of q('.side, .read, .home, .sheet > div')) if (e.scrollWidth > e.clientWidth + 1) out.push(`${e.className || 'the sheet'} scrolls sideways (${e.scrollWidth} in ${e.clientWidth})`);
        const read = root.querySelector('.read'); if (read && read.clientHeight < 90 && read.scrollHeight > read.clientHeight + 2) out.push(`only ${read.clientHeight} pixels for the text`);
        return out;
      });
      let found = await look(); if (found.length) { await wait(120); found = await look(); }   // the board only gets its new size in the next picture
      for (const what of found) h.wrong(where, what);
    },
    /** Reads what was said and checks its kind: yes, no, tip, info or nothing. */
    async expect(where, kind, words) { const s = await h.say(); if (s.kind !== kind) h.wrong(where, `said "${s.kind}: ${s.text.slice(0, 90)}" instead of ${kind || 'nothing'}`); else if (words && !s.text.includes(words)) h.wrong(where, `said "${s.text.slice(0, 120)}", not "${words}"`); return s; },
    async end(what) { const p = await g.close(); console.log(`${what}, ${seen} screens looked at. ${bad || p ? `${bad} WRONG, ${p} errors` : 'All fine.'}`); process.exitCode = bad || p ? 1 : 0; },
  };
  return h;
}
