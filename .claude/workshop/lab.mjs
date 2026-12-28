// Shared by the tests and experiments: repeatable random numbers, and running a job on some of the cores for a limited time.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import os from 'node:os';
export const GAME = new URL('../../scripts/', import.meta.url).href;
export const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CORES = Number(process.env.LAB_CORES) || Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2)));   // never more than half of the computer: somebody may be working on it

/** Calls job(random, input, k) for one input after the other, on several cores, until all have been used (`rounds` times) or the time is up. */
export async function run(file, inputs, { seconds = 45, rounds = Infinity, seed = 1 } = {}) {
  const out = inputs.map(() => []), stop = Date.now() + seconds * 1000; let next = 0, errors = 0;
  await Promise.all(Array.from({ length: CORES }, () => new Promise((done, fail) => {
    const worker = new Worker(new URL(file), { workerData: { lab: true, seed }, argv: process.argv.slice(2) }), end = () => { worker.terminate(); done(); }, timer = setTimeout(end, seconds * 1000 + 3000);
    const give = () => { if (Date.now() > stop || next >= inputs.length * rounds) { clearTimeout(timer); return end(); } const k = next++; worker.postMessage({ i: k % inputs.length, input: inputs[k % inputs.length], k }); };
    worker.on('message', (m) => { if (m.error) { if (errors++ < 3) console.log('ERROR', inputs[m.i], m.error); process.exitCode = 1; } else if (!m.ready) out[m.i].push(m.value); give(); }); worker.on('error', fail);
  })));
  return out;
}
/** In a worker: waits for jobs and returns true. In the main program: returns false. */
export function working(job) {
  if (isMainThread || !workerData?.lab) return false;
  parentPort.on('message', async ({ i, input, k }) => { try { parentPort.postMessage({ i, value: await job(dice(workerData.seed * 7919 + k * 104729), input, k) }); } catch (e) { parentPort.postMessage({ i, error: e.stack }); } });
  parentPort.postMessage({ ready: true });
  return true;
}
export const average = (list, f = (x) => x) => list.reduce((s, x) => s + f(x), 0) / list.length;
export const part = (list, q) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
export const percent = (x) => `${(x * 100).toFixed(0)}%`;
