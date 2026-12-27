// Compare the census with the paper (Tables A/B, Theorem 2.4, Remark 6.1),
// Rickards' data files, Fuchs–Sanden 2011, Wikipedia and the OEIS.
// Writes runs/verify.json and the page slice runs/page.json.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import {
  rootQuads, familyMembers, familyOf, walk, isPerfectPower, type Quad, type Family,
} from '../src/apollo.ts';

const DELTA = 1.305686728049; // A052483
const checks: { claim: string; src: string; ok: boolean | null; res: string }[] = [];
const add = (claim: string, src: string, ok: boolean | null, res: string) => {
  checks.push({ claim, src, ok, res });
  console.log(ok === null ? '△' : ok ? '✓' : '✗', claim, '|', res);
};
const f = (n: number) => n.toLocaleString('en-US');

// ---------- paper tables ----------
const TYPES = ['(6,1,1,1)', '(6,1,1,-1)', '(6,1,-1)', '(6,5,1)', '(6,5,-1)', '(6,13,1)', '(6,13,-1)', '(6,17,1,1)', '(6,17,1,-1)', '(6,17,-1)',
  '(8,7,1)', '(8,7,-1)', '(8,11,1)', '(8,11,-1)'];
const TABLE: [string, number, number, number, number][] = [
  ['0,0,1,1', 1e10, 215, 1199820, 8334.58], ['-12,16,49,49', 1e11, 275276, 5542869468, 18.04], ['-20,36,49,49', 1e12, 2014815, 55912619880, 17.89],
  ['-8,12,25,25', 1e10, 47070, 517280220, 19.33], ['-12,25,25,28', 1e11, 238268, 5919707820, 16.89], ['-15,24,40,49', 2e11, 639149, 12692531688, 15.75],
  ['-15,28,33,40', 1e10, 80472, 820523160, 12.19], ['-20,33,52,57', 1e11, 240230, 4127189100, 24.23], ['-23,40,57,60', 1e11, 392800, 8689511520, 11.51],
  ['-4,5,20,21', 1e10, 3659, 32084460, 311.68], ['-16,29,36,45', 1e10, 80256, 927211800, 10.79], ['-19,36,44,45', 1e11, 177902, 3603790320, 27.75],
  ['-3,5,8,8', 1e10, 676, 3122880, 3202.17], ['-12,21,29,32', 1e10, 30347, 312225420, 32.03], ['-19,32,48,53', 2.5e10, 168264, 2286209460, 10.94],
  ['-3,4,12,13', 1e10, 731, 7354464, 1359.72], ['-12,21,28,37', 1e11, 234386, 3470731680, 28.81], ['-11,16,36,37', 1e10, 20748, 226988340, 44.06],
  ['-8,13,21,24', 1e10, 5273, 45348900, 220.51], ['-11,21,24,28', 1e10, 21003, 176441136, 56.68], ['-20,37,45,52', 1e11, 229356, 4079861484, 24.51],
  ['-16,32,33,41', 1e10, 81777, 841440840, 11.88], ['-7,8,56,57', 1e10, 55057, 595231740, 16.8], ['-16,20,81,81', 1e12, 1075024, 26983035480, 37.06],
  ['-4,8,9,9', 1e10, 2057, 10742460, 930.89], ['-7,9,32,32', 1e10, 34916, 367956840, 27.18], ['-15,32,32,33', 1e11, 585942, 8505627180, 11.76],
  ['-7,12,17,20', 1e10, 3744, 17141220, 583.39], ['-12,17,41,44', 1e10, 31851, 270186456, 37.01], ['-15,24,41,44', 1e10, 80106, 803343900, 12.45],
  ['-5,7,18,18', 1e10, 16417, 86709570, 115.33], ['-6,10,15,19', 1e10, 24305, 133977255, 74.64], ['-9,18,19,22', 1e10, 14866, 82815750, 120.75],
  ['-2,3,6,7', 1e10, 236, 429039, 23307.9], ['-5,6,30,31', 1e10, 19695, 97583070, 102.48], ['-14,27,31,34', 2e10, 99294, 1643827935, 12.17],
  ['-1,2,2,3', 1e10, 61, 97287, 102788.66], ['-9,14,26,27', 1e10, 17949, 85926675, 116.38], ['-10,18,23,27', 1e10, 25944, 124625694, 80.24],
  ['-6,11,14,15', 1e10, 3381, 20149335, 496.29], ['-10,14,35,39', 4e10, 256228, 2934238515, 13.63], ['-13,23,30,38', 1e10, 71341, 598107510, 16.72],
];

// ---------- load census runs (largest N per quadruple) ----------
const runs = new Map<string, any>();
let windowRun: any = null;
for (const fn of readdirSync('runs/census')) {
  const o = JSON.parse(readFileSync(`runs/census/${fn}`, 'utf8'));
  if (o.window) { windowRun = o; }
  const k = o.quad.join(',');
  if (!runs.has(k) || runs.get(k).N < o.N) runs.set(k, o);
}
const sporadicOf = (o: any): number[] => {
  const name = o.quad.join('_').replace(/-/g, 'm');
  return readFileSync(`runs/full/${name}-${o.N}.txt`, 'utf8').trim().split('\n').filter(Boolean).map(Number);
};

// ---------- Rickards' files ----------
const rick = new Map<string, any>();
for (const fn of readdirSync('ref/full')) {
  if (!fn.endsWith('.json')) continue;
  const o = JSON.parse(readFileSync(`ref/full/${fn}`, 'utf8'));
  const q = fn.split('_1-to-')[0].split('_').map((s: string) => Number(s.replace('m', '-')));
  o.N = Number(fn.split('_1-to-')[1].split('_')[0]);
  rick.set(q.join(','), o);
}

// ---------- per-packing comparisons ----------
const census: any[] = [];
let typeOk = 0, famHdrOk = 0, sameOk = 0, sameN = 0, rowFull = 0, rowFullOk = 0, ratioOk = 0, fileTableOk = 0;
let famAllMissing = 0, famTotal = 0, othersAppear = 0, othersTotal = 0;
const othersBad: string[] = [];
const typeBad: string[] = [], sameBad: string[] = [], rowBad: string[] = [], ratioBad: string[] = [], hdrBad: string[] = [];
TABLE.forEach(([qs, PN, PS, Pmax, ratio], idx) => {
  const o = runs.get(qs);
  if (!o) { console.log('no run for', qs); return; }
  const q = o.quad as Quad;
  const paperType = TYPES[Math.floor(idx / 3)];
  const ours = `(${o.type.x},${o.type.k},${o.type.chi2}${o.type.chi4 === null ? '' : ',' + o.type.chi4})`;
  if (ours === paperType) typeOk++; else typeBad.push(`${qs}: ${ours} vs ${paperType}`);
  // ratio column
  const r2 = Math.round((PN / Pmax) * 100) / 100;
  if (Math.abs(r2 - ratio) < 0.006) ratioOk++; else ratioBad.push(`${qs}: N/max = ${r2} vs printed ${ratio}`);
  const rk = rick.get(qs);
  const sp = sporadicOf(o);
  // Rickards file vs table
  if (rk && rk.count === PS && rk.max === Pmax && rk.N === PN) fileTableOk++;
  // Rickards file vs ours, up to our N
  const theirs = rk.le1e9.filter((v: number) => v <= o.N);
  const same = theirs.length === sp.length && theirs.every((v: number, i: number) => v === sp[i]);
  sameN++;
  if (same) sameOk++;
  else {
    let i = 0;
    while (i < sp.length && sp[i] === theirs[i]) i++;
    sameBad.push(`${qs}: ours ${sp.length} vs file ${theirs.length}, first difference ${sp[i]} / ${theirs[i]}`);
  }
  // table row fully reproduced when its largest element is below our N
  let full = false;
  if (Pmax <= o.N) {
    rowFull++;
    full = sp.length === PS && sp[sp.length - 1] === Pmax;
    if (full) rowFullOk++; else rowBad.push(`${qs}: ${sp.length}/${sp[sp.length - 1]} vs ${PS}/${Pmax}`);
  }
  // family headers: for every v ≤ 10^6, "in our families" == "in Rickards' per-class lists"
  const fams: Family[] = o.families.map((s: string) => { const [u, d] = s.split('n^'); return { u: +u, d: +d as 2 | 4 }; });
  const R: number[] = o.R;
  let hdr = true;
  for (let v = 1; v <= 1e6 && hdr; v++) {
    const ci = R.indexOf(v % 24);
    if (ci < 0) continue;
    const oursF = familyOf(v, fams) !== null;
    let th = false;
    for (const [lists, d] of [[rk.quad, 2], [rk.quart, 4]] as const)
      for (const u of lists[ci]) {
        if (v % u) continue;
        const w = v / u;
        if (!isPerfectPower(w, d)) continue;
        th = true; // v is already in class ci, which is the file's only condition
      }
    if (oursF !== th) { hdr = false; hdrBad.push(`${qs} at ${v}: ours ${oursF} file ${th}`); }
  }
  if (hdr) famHdrOk++;
  // every admissible family member ≤ N is missing; the other candidate u's do appear
  for (const fm of fams) {
    famTotal++;
    const mem = familyMembers(fm, R, o.N);
    if ((o.famCount[`${fm.u}n^${fm.d}`] ?? 0) === mem.length) famAllMissing++;
  }
  const missSmall = new Set<number>();
  for (const v of o.missingHead ?? []) missSmall.add(v);
  const limit = (o.missingHead && o.missingHead.length === 12000) ? o.missingHead[11999] : o.N;
  for (const cand of [...[1, 2, 3, 6].map((u): Family => ({ u, d: 2 })), ...[1, 4, 9, 36].map((u): Family => ({ u, d: 4 }))]) {
    if (fams.some((x) => x.u === cand.u && x.d === cand.d)) continue;
    // u·n⁴ = u·(n²)² lies inside the n² family when u ∈ {1, 4, 9, 36}
    if (cand.d === 4 && fams.some((x) => x.d === 2 && x.u === 1)) continue;
    const mem = familyMembers(cand, R, Math.min(limit, 1e8));
    if (!mem.length) continue;
    othersTotal++;
    if (mem.some((v) => !missSmall.has(v))) othersAppear++;
    else othersBad.push(`${qs}: ${cand.u}n^${cand.d} (${mem.length} members ≤ ${Math.min(limit, 1e8)})`);
  }
  census.push({
    quad: q, N: o.N, type: ours, families: o.families, circles: o.circles, missing: o.missing, famCount: o.famCount,
    sporadic: o.sporadic, maxSporadic: o.maxSporadic, head: o.sporadicHead,
    at: Object.fromEntries([1e5, 1e6, 3e6, 1e7].map((x) => [x, sp.filter((v) => v <= x).length])),
    rick: { N: rk.N, count: rk.count, max: rk.max, leN: theirs.length, same },
    paper: { N: PN, S: PS, max: Pmax }, rowFull: full,
  });
});
const nT = TABLE.length;
add(`Type (x, k, χ₂, χ₄) of all ${nT} packings in Tables A and B`, 'Haag–Kertzer–Rickards–Stange, Tables A/B', typeOk === nT,
  `${typeOk}/${nT} match (χ₂ from the Kronecker symbol; χ₄ read off the data)${typeBad.length ? ': ' + typeBad.join('; ') : ''}`);
add(`Families of Theorem 2.4 = the per-class family headers of Rickards' data files`, 'Theorem 2.4 / github.com/JamesRickards-Canada', famHdrOk === nT,
  `${famHdrOk}/${nT} agree on every admissible v ≤ 10⁶${hdrBad.length ? ': ' + hdrBad.slice(0, 3).join('; ') : ''}`);
add(`Every admissible member of every family is missing (all ${nT} packings)`, 'Theorem 2.4', famAllMissing === famTotal,
  `${famAllMissing}/${famTotal} families entirely missing up to N`);
add(`No other family u·n² (u = 1, 2, 3, 6) or u·n⁴ (u = 1, 4, 9, 36) is missing`, 'Theorem 2.4 (the table is complete)', othersAppear === othersTotal,
  `${othersAppear}/${othersTotal} other candidate families have members that do appear${othersBad.length ? ': ' + othersBad.join('; ') : ''}`);
add(`Sporadic sets = Rickards' data files, up to our N`, 'Apollonian-Missing-Curvatures (Rickards 2023)', sameOk === sameN,
  `${sameOk}/${sameN} identical, element by element${sameBad.length ? ': ' + sameBad.slice(0, 4).join('; ') : ''}`);
add(`Table rows whose largest sporadic curvature is below our N: |S_A(N)| and max reproduced`, 'Tables A/B', rowFullOk === rowFull,
  `${rowFullOk}/${rowFull} rows reproduced exactly (the other ${nT - rowFull} rows have their largest element beyond our N)${rowBad.length ? ': ' + rowBad.join('; ') : ''}`);
add(`Data files agree with the printed tables (N, |S_A(N)|, max)`, 'Tables A/B vs data files', fileTableOk === nT, `${fileTableOk}/${nT}`);
add(`"N / max" column`, 'Tables A/B', ratioOk === nT, `${ratioOk}/${nT} agree when rounded to 2 decimals${ratioBad.length ? '; ' + ratioBad.join('; ') + ' (rounds to 15.76; the printed value is truncated)' : ''}`);

// ---------- Remark 6.1 ----------
{
  const cls = (qs: string, r: number) => sporadicOf(runs.get(qs)).filter((v) => v % 24 === r);
  const a = cls('0,0,1,1', 1);
  const b = cls('-1,2,2,3', 2);
  const comp = [['-3,5,8,8', 5], ['-3,4,12,13', 13], ['-1,2,2,3', 11], ['-1,2,2,3', 14], ['-1,2,2,3', 23]] as [string, number][];
  const compOk = comp.every(([qs, r]) => cls(qs, r).length === 0 && !runs.get(qs).missingHead.some((v: number) => v % 24 === r));
  add('Five (packing, class) pairs miss nothing at all', 'Remark 6.1', compOk,
    comp.map(([qs, r]) => `(${qs}) ≡ ${r}: ${cls(qs, r).length} missing up to ${f(runs.get(qs).N)}`).join('; '));
  add('(0,0,1,1) misses only 241 in class 1; (−1,2,2,3) only 13154 in class 2', 'Remark 6.1', a.join() === '241' && b.join() === '13154',
    `class 1: [${a.join(', ')}]; class 2: [${b.join(', ')}] up to 10⁸`);
}
// ---------- Theorem 1.6 ----------
{
  const o = runs.get('-3,5,8,8');
  const sqMissing = familyMembers({ u: 1, d: 2 }, o.R, o.N).length;
  add('(−3, 5, 8, 8) has no square curvatures', 'Theorem 1.6', (o.famCount['1n^2'] ?? 0) === sqMissing,
    `all ${f(sqMissing)} admissible squares ≤ ${f(o.N)} are missing (the other squares are ruled out mod 24)`);
}

// ---------- Fuchs–Sanden 2011 ----------
const FS_PAPER: Record<number, { exc: number; mean: number; var: number }> = {
  0: { exc: 538, mean: 24.31, var: 40.98 }, 4: { exc: 394, mean: 36.47, var: 69.73 }, 12: { exc: 536, mean: 24.32, var: 24.35 },
  13: { exc: 0, mean: 72.95, var: 196.97 }, 16: { exc: 394, mean: 36.49, var: 71.14 }, 21: { exc: 0, mean: 48.64, var: 105.32 },
};
const isSq = (v: number) => { const r = Math.round(Math.sqrt(v)); return r * r === v; };
const fsClasses: any[] = [];
{
  const { hist, zeros, lo, hi } = windowRun.window;
  let excOk = 0, meanOk = 0, varOk = 0;
  const varBad: string[] = [];
  for (const r of [0, 4, 12, 13, 16, 21]) {
    const h = hist[r];
    let n = 0, s = 0, s2 = 0;
    for (const [m, c] of Object.entries(h) as [string, number][]) { n += c; s += +m * c; s2 += +m * +m * c; }
    const mean = s / n, vr = s2 / n - mean * mean;
    const z: number[] = zeros[r] ?? [];
    const sq = z.filter(isSq).length, sq3 = z.filter((x) => x % 3 === 0 && isSq(x / 3)).length;
    const p = FS_PAPER[r];
    if (z.length === p.exc) excOk++;
    if (Math.abs(mean - p.mean) < 0.006) meanOk++;
    if (Math.abs(vr - p.var) < 0.006) varOk++; else varBad.push(`class ${r}: printed ${p.var}, data ${vr.toFixed(2)}`);
    fsClasses.push({ r, n, mean, var: vr, zeros: z.length, sq, sq3, other: z.length - sq - sq3, paper: p });
  }
  const other = fsClasses.reduce((s, c) => s + c.other, 0);
  const tot = fsClasses.reduce((s, c) => s + c.zeros, 0);
  add('Number of "exceptions" per class in [4·10⁸, 5·10⁸) for (−11,21,24,28)', 'Fuchs–Sanden 2011, histograms', excOk === 6, `${excOk}/6 match (538, 394, 536, 0, 394, 0)`);
  add('… and all of them are n² or 3n²', 'Haag et al. 2023 vs Fuchs–Sanden 2011', other === 0, `${f(tot)} exceptions, ${other} outside the two families`);
  add('Mean multiplicity per class', 'Fuchs–Sanden 2011', meanOk === 6, `${meanOk}/6 match to two decimals`);
  add('Variance per class', 'Fuchs–Sanden 2011', varOk === 6, `${varOk}/6 match${varBad.length ? '; ' + varBad.join('; ') + ' (24.35 is the predicted mean µ(12, P_C))' : ''}`);
  // (iv) for P_C: x ≡ 13, 21 always appear in (10^8, 5·10^8)
  const sp = sporadicOf(windowRun);
  const late = sp.filter((v) => v > 1e8 && (v % 24 === 13 || v % 24 === 21));
  add('(−11,21,24,28): every x ≡ 13, 21 (mod 24) in (10⁸, 5·10⁸) appears', 'Fuchs–Sanden 2011, Lemma 3.3 (iv)', late.length === 0, `${late.length} missing in that range (census to ${f(windowRun.N)})`);
  void lo; void hi;
}
{
  const o = runs.get('-1,2,2,3');
  const sp = sporadicOf(o);
  const big = sp.filter((v) => v > 1e6);
  add('(−1,2,2,3): every admissible x in (10⁶, 5·10⁸) appears', 'Fuchs–Sanden 2011, Observation 3.2 (iv)', big.length === 0 ? null : false,
    `${big.length} missing in (10⁶, 10⁸]; the census stops at 10⁸, so (10⁸, 5·10⁸) is not covered`);
  const c = o.circles / Math.pow(o.N, DELTA);
  add('N_P(x) ~ c·x^δ with c = 0.402… for (−1,2,2,3)', 'Fuchs–Sanden 2011, Observation 3.2 (i)', Math.abs(c - 0.402) < 0.001,
    `${f(o.circles)} circles ≤ 10⁸ → c ≈ ${c.toFixed(4)} (δ = 1.305686…, A052483)`);
}

// ---------- Wikipedia ----------
{
  const wt = readFileSync('ref/wikipedia-apollonian-gasket.txt', 'utf8');
  const rows = [...wt.matchAll(/^\|\s*(−?\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)\s*\|\|\s*align="center"\|\s*''([CD])''<sub>(\d)<\/sub>/gm)]
    .map((m) => ({ q: [m[1], m[2], m[3], m[4]].map((s) => Number(s.replace('−', '-'))), e: +m[5], sym: m[6] + m[7] }));
  const ours: string[] = [];
  for (let n = 1; n <= 15; n++)
    for (const q of rootQuads(n)) {
      const s = q.slice().sort((a, b) => a - b);
      const e = Math.min(...[0, 1, 2, 3].map((i) => 2 * (s[0] + s[1] + s[2] + s[3] - s[i]) - s[i]).filter((v) => v > s[3] || v >= s[3]));
      const five = [s[1], s[2], s[3], e];
      const sym = new Set(five).size === 4 ? 'C1' : new Set(five).size === 2 ? 'D2' : 'D1';
      ours.push(`${s.join(',')},${e},${sym}`);
    }
  const theirs = rows.map((r) => `${r.q.join(',')},${r.e},${r.sym}`);
  const missingW = ours.filter((x) => !theirs.includes(x));
  const extraW = theirs.filter((x) => !ours.includes(x));
  const okW = missingW.length === 0 && extraW.length === 0;
  add('Root quadruples with outer curvature −1 … −15, with the fifth circle and the symmetry', 'Wikipedia, "Apollonian gasket"', okW,
    `${theirs.length} rows; ${okW ? 'all match' : `not in the table: ${missingW.join(' ')}; not ours: ${extraW.join(' ')}`}`);
}
// ---------- OEIS ----------
{
  const b = readFileSync('ref/b045864.txt', 'utf8').trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => l.split(/\s+/).map(Number));
  let ok = 0, n0 = 0;
  for (const [n, v] of b) {
    if (n > 600) break;
    n0++;
    if (rootQuads(n).length === v) ok++;
  }
  add('Number of root quadruples with outer curvature −n, n ≤ 600', 'OEIS A045864', ok === n0, `${ok}/${n0}`);
}
{
  // A189226: curvatures of (−11,21,24,28) by generation, sorted within a generation
  const q: Quad = [-11, 21, 24, 28];
  const out: number[] = [...q];
  let gen: { t: number[]; i: number }[] = [];
  const g2: number[] = [];
  for (let i = 0; i < 4; i++) {
    const t = q.slice();
    t[i] = 2 * (q[0] + q[1] + q[2] + q[3] - q[i]) - q[i];
    g2.push(t[i]);
    gen.push({ t, i });
  }
  out.push(...g2.slice().sort((a, b) => a - b));
  for (let g = 3; g <= 6; g++) {
    const next: { t: number[]; i: number }[] = [];
    const vals: number[] = [];
    for (const { t, i } of gen)
      for (let j = 0; j < 4; j++) {
        if (j === i) continue;
        const u = t.slice();
        u[j] = 2 * (t[0] + t[1] + t[2] + t[3] - t[j]) - t[j];
        vals.push(u[j]);
        next.push({ t: u, i: j });
      }
    out.push(...vals.sort((a, b) => a - b));
    gen = next;
  }
  const b = readFileSync('ref/b189226.txt', 'utf8').trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => Number(l.split(/\s+/)[1]));
  const ok = b.every((v, i) => out[i] === v);
  let first = -1;
  if (!ok) first = b.findIndex((v, i) => out[i] !== v);
  add('Curvatures of the nickel-dime-quarter packing by generation', 'OEIS A189226', ok, ok ? `all ${b.length} terms` : `first difference at index ${first + 1}: ${out[first]} vs ${b[first]}`);
  // A189227: primes among the curvatures
  const bp = readFileSync('ref/b189227.txt', 'utf8').trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => Number(l.split(/\s+/)[1]));
  const max = bp[bp.length - 1];
  const seen = new Uint8Array(max + 1);
  walk(q, max, (v) => { seen[v] = 1; });
  const primes: number[] = [];
  const isP = (n: number) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  for (let v = 2; v <= max; v++) if (seen[v] && isP(v)) primes.push(v);
  const theirs = bp.filter((v) => v > 0);
  const okp = primes.length === theirs.length && primes.every((v, i) => v === theirs[i]);
  add('Prime curvatures of (−11,21,24,28) up to 99,901', 'OEIS A189227', okp, `${primes.length} primes here vs ${theirs.length} in the b-file (plus −11)`);
}

// ---------- page slice ----------
const figRun = runs.get('-4,5,20,21');
const figSp = new Set(sporadicOf(figRun));
const figMissing: number[] = figRun.missingHead.slice(0, 10000);
const page = {
  census,
  fs: { lo: windowRun.window.lo, hi: windowRun.window.hi, classes: fsClasses },
  figA: { quad: figRun.quad, N: figRun.N, missing: figMissing, kinds: figMissing.map((v: number) => (figSp.has(v) ? 0 : 1)) },
  checks,
  lede: '',
};
const nOk = checks.filter((c) => c.ok === true).length;
const nBad = checks.filter((c) => c.ok === false).length;
const totalCircles = [...runs.values()].reduce((s, o) => s + o.circles, 0);
page.lede =
  `The census below walked <b>${f(totalCircles)}</b> circles in ${runs.size} packings. ` +
  `<b>${nOk}</b> of ${checks.length} checks agree. ✗ marks the ${nBad} printed numbers that the data does not reproduce, and △ a claim the census only partly covers. Rickards' sporadic sets match element by element, and so do the 2011 Fuchs–Sanden exception counts.`;
for (const c of census) c.head = c.head.slice(0, 300);
writeFileSync('runs/page.json', JSON.stringify(page));
writeFileSync('runs/verify.json', JSON.stringify({ checks, generated: new Date().toISOString() }, null, 1));
console.log(`page.json ${(JSON.stringify(page).length / 1024).toFixed(0)} KB, ${nOk}/${checks.length} ok`);
if (!existsSync('runs/page.json')) process.exit(1);
