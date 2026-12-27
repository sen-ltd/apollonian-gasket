// One worker: takes interstice tasks (x, y, z | w) from a shared list and walks
// each subtree, marking curvatures ≤ N in a shared bitset of admissible residues.
import { parentPort, workerData } from 'node:worker_threads';

const { N, rank: rankArr, per, tasks, nTasks, counter, bits, lo, hi, cnt } = workerData as {
  N: number; rank: number[]; per: number; tasks: SharedArrayBuffer; nTasks: number;
  counter: SharedArrayBuffer; bits: SharedArrayBuffer; lo: number; hi: number; cnt: SharedArrayBuffer | null;
};
const T = new Int32Array(tasks);
const C = new Int32Array(counter);
const B = new Int32Array(bits);
const H = cnt ? new Uint16Array(cnt) : null;
const rank = Int32Array.from(rankArr);
const stack = new Int32Array(1 << 22);
let circles = 0;
const CH = 64;
for (;;) {
  const start = Atomics.add(C, 0, CH);
  if (start >= nTasks) break;
  const end = Math.min(nTasks, start + CH);
  for (let t = start; t < end; t++) {
    let sp = 0;
    stack[0] = T[4 * t]; stack[1] = T[4 * t + 1]; stack[2] = T[4 * t + 2]; stack[3] = T[4 * t + 3];
    sp = 4;
    while (sp > 0) {
      const w = stack[--sp];
      const z = stack[--sp];
      const y = stack[--sp];
      const x = stack[--sp];
      const v = 2 * (x + y + z) - w;
      if (v > N) continue;
      circles++;
      const q = (v / 24) | 0;
      const i = q * per + rank[v - q * 24];
      const m = 1 << (i & 31);
      const k = i >>> 5;
      if ((B[k] & m) === 0) Atomics.or(B, k, m);
      if (H !== null && v >= lo && v < hi) {
        const q2 = ((v - lo) / 24) | 0;
        Atomics.add(H, q2 * per + rank[v % 24], 1);
      }
      stack[sp] = x; stack[sp + 1] = y; stack[sp + 2] = v; stack[sp + 3] = z;
      stack[sp + 4] = x; stack[sp + 5] = z; stack[sp + 6] = v; stack[sp + 7] = y;
      stack[sp + 8] = y; stack[sp + 9] = z; stack[sp + 10] = v; stack[sp + 11] = x;
      sp += 12;
    }
  }
}
parentPort!.postMessage({ circles });
