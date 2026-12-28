// A second opinion. Finds solutions by trying, and uses nothing of the game on purpose: if both agree, a puzzle really has one solution only.
const memo = new Map();
/** Can `cells` different digits, none of them in `used`, make this sum? */
function possible(cells, sum, used) {
  if (cells === 0) return sum === 0;
  if (sum <= 0) return false;
  const key = cells * 1e6 + sum * 1e4 + used;
  if (!memo.has(key)) { let ok = false; for (let d = 1; d <= 9 && !ok; d++) if (!(used & (1 << d))) ok = possible(cells - 1, sum - d, used | (1 << d)); memo.set(key, ok); }
  return memo.get(key);
}

/** All solutions, up to `most`. `limit`: gives up after so many tries and returns null. */
export function solutions({ cells, runs }, most = 2, limit = 3e6) {
  const digit = cells.map(() => 0), left = runs.map((r) => r.cells.length), sum = runs.map((r) => r.sum), used = runs.map(() => 0), found = [];
  let tries = 0;
  const choices = ({ across: a, down: b }) => { const list = []; for (let d = 1; d <= 9; d++) if (!((used[a] | used[b]) & (1 << d)) && possible(left[a] - 1, sum[a] - d, used[a] | (1 << d)) && possible(left[b] - 1, sum[b] - d, used[b] | (1 << d))) list.push(d); return list; };
  const put = (c, d, way) => { digit[c] = way > 0 ? d : 0; for (const r of [cells[c].across, cells[c].down]) { left[r] -= way; sum[r] -= d * way; used[r] ^= 1 << d; } };
  (function go(empty) {
    if (++tries > limit) return;
    if (!empty) { found.push([...digit]); return; }
    let best = -1, options = null;
    for (let c = 0; c < cells.length; c++) if (!digit[c]) { const list = choices(cells[c]); if (!options || list.length < options.length) { best = c; options = list; if (list.length < 2) break; } }
    for (const d of options) { put(best, d, 1); go(empty - 1); put(best, d, -1); if (found.length >= most || tries > limit) return; }
  })(cells.length);
  return tries > limit ? null : found;
}
