// Census of missing curvatures for a list of root quadruples, on worker threads.
// usage: node tools/census.mts <N> <quad|file> [--window lo hi] [--out runs/x.json]
//   quad like -11,21,24,28 ; file = text file with one quad per line
import { Worker } from 'node:worker_threads';
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { residues, makeIndexer, packingType, families, hasQuarticChoice, familyOf, type Quad } from '../src/apollo.ts';

const args = process.argv.slice(2);
const N = Number(args[0]);
if (!(N > 0 && N < 2 ** 31 - 2)) throw new Error('N must be < 2^31');
const quads: Quad[] = (args[1].includes(',') ? [args[1]] : readFileSync(args[1], 'utf8').trim().split('\n'))
  .map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[ ,]+/).map(Number) as Quad);
const wi = args.indexOf('--window');
const lo = wi > 0 ? Number(args[wi + 1]) : 0;
const hi = wi > 0 ? Number(args[wi + 2]) : 0;
const outDir = 'runs/census';
mkdirSync(outDir, { recursive: true });
mkdirSync('runs/full', { recursive: true });
const W = Math.max(1, Math.min(11, cpus().length - 1));
const log = (s: string) => { console.log(s); appendFileSync('runs/census.log', s + '\n'); };

async function one(q: Quad) {
  const t0 = Date.now();
  const R = residues(q);
  const { rank, per } = makeIndexer(R);
  const words = Math.ceil((Math.floor(N / 24) + 1) * per / 32) + 1;
  const bits = new SharedArrayBuffer(words * 4);
  const B = new Int32Array(bits);
  // small tree on the main thread: circles below TH are marked here, the
  // interstices whose next circle is ≥ TH become tasks
  const TH = Math.max(1000, Math.min(N, Math.round(N / 3000)));
  const tasksArr: number[] = [];
  let circles = 0;
  const mark = (v: number) => {
    circles++;
    const qq = (v / 24) | 0;
    const i = qq * per + rank[v - qq * 24];
    B[i >>> 5] |= 1 << (i & 31);
  };
  const H = hi > lo ? new SharedArrayBuffer(Math.ceil((hi - lo) / 24 + 1) * per * 2) : null;
  const Hv = H ? new Uint16Array(H) : null;
  const markH = (v: number) => {
    if (Hv && v >= lo && v < hi) {
      const q2 = ((v - lo) / 24) | 0;
      Hv[q2 * per + rank[v % 24]]++;
    }
  };
  const st: number[] = [];
  const [a, b, c, d] = q;
  if (a === 0 && b === 0) {
    mark(1); markH(1);
    st.push(0, 1, 1, 0, 0, 1, 1, 0);
  } else {
    for (const v of q) if (v > 0 && v <= N) { mark(v); markH(v); }
    st.push(a, b, c, d, a, b, d, c, a, c, d, b, b, c, d, a);
  }
  while (st.length) {
    const w = st.pop()!, z = st.pop()!, y = st.pop()!, x = st.pop()!;
    const v = 2 * (x + y + z) - w;
    if (v > N) continue;
    if (v >= TH) { tasksArr.push(x, y, z, w); continue; }
    mark(v); markH(v);
    st.push(x, y, v, z, x, z, v, y, y, z, v, x);
  }
  const nTasks = tasksArr.length / 4;
  const tasks = new SharedArrayBuffer(Math.max(4, tasksArr.length * 4));
  new Int32Array(tasks).set(tasksArr);
  const counter = new SharedArrayBuffer(4);
  const results = await Promise.all(Array.from({ length: W }, () => new Promise<number>((res, rej) => {
    const w = new Worker(new URL('./census-worker.mts', import.meta.url), {
      workerData: { N, rank: Array.from(rank), per, tasks, nTasks, counter, bits, lo, hi, cnt: H },
    });
    w.on('message', (m) => res(m.circles));
    w.on('error', rej);
  })));
  circles += results.reduce((s, x) => s + x, 0);
  // scan
  const miss: number[] = [];
  for (let v = 1; v <= N; v++) {
    const qq = Math.floor(v / 24);
    const r = rank[v - qq * 24];
    if (r < 0) continue;
    const i = qq * per + r;
    if (!(B[i >>> 5] & (1 << (i & 31)))) miss.push(v);
  }
  const t = packingType(q);
  const choice = hasQuarticChoice(t.x, t.k, t.chi2);
  // χ4 is not computed: pick the row whose quartic families are absent from the packing
  let chi4: number | undefined;
  if (choice) {
    const missSet = new Set(miss);
    const famM = families(t.x, t.k, t.chi2, -1).filter((f) => f.d === 4);
    // test with the smallest admissible member of the χ4 = −1 quartic families
    let allMissing = true;
    for (const f of famM)
      for (let x = 1; f.u * x ** 4 <= Math.min(N, 1e8); x++) {
        const v = f.u * x ** 4;
        if (R.includes(v % 24) && !missSet.has(v)) allMissing = false;
      }
    chi4 = allMissing ? -1 : 1;
  }
  const fams = families(t.x, t.k, t.chi2, chi4 ?? 1);
  const sporadic: number[] = [];
  const famCount: Record<string, number> = {};
  for (const v of miss) {
    const f = familyOf(v, fams);
    if (f) famCount[`${f.u}n^${f.d}`] = (famCount[`${f.u}n^${f.d}`] ?? 0) + 1;
    else sporadic.push(v);
  }
  const name = q.join('_').replace(/-/g, 'm');
  writeFileSync(`runs/full/${name}-${N}.txt`, sporadic.join('\n') + '\n');
  const out: any = {
    quad: q, N, R, type: { x: t.x, k: t.k, chi2: t.chi2, chi4: chi4 ?? null },
    families: fams.map((f) => `${f.u}n^${f.d}`), circles, missing: miss.length, famCount,
    sporadic: sporadic.length, maxSporadic: sporadic.length ? sporadic[sporadic.length - 1] : null,
    sporadicHead: sporadic.slice(0, 300), missingHead: miss.slice(0, 12000), sporadicTail: sporadic.slice(-30), tasks: nTasks, ms: Date.now() - t0,
  };
  if (Hv) {
    // multiplicity histogram per residue class in [lo, hi)
    const hist: Record<number, Record<number, number>> = {};
    const zeros: Record<number, number[]> = {};
    for (let v = lo; v < hi; v++) {
      const q2 = Math.floor((v - lo) / 24);
      const r = rank[v % 24];
      if (r < 0) continue;
      const m = Hv[q2 * per + r];
      const res = v % 24;
      (hist[res] ??= {})[m] = (hist[res][m] ?? 0) + 1;
      if (m === 0) (zeros[res] ??= []).push(v);
    }
    out.window = { lo, hi, hist, zeros };
  }
  writeFileSync(`${outDir}/${name}-${N}${Hv ? `-w${lo}-${hi}` : ''}.json`, JSON.stringify(out));
  log(`${q.join(',')} N=${N} circles=${circles} missing=${miss.length} sporadic=${sporadic.length} max=${out.maxSporadic} fam=${JSON.stringify(famCount)} type=(${t.x},${t.k},${t.chi2}${choice ? ',' + chi4 : ''}) tasks=${nTasks} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

log(`# census N=${N} quads=${quads.length} W=${W} ${new Date().toISOString()}`);
for (const q of quads) await one(q);
log(`# done ${new Date().toISOString()}`);
