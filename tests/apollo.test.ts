import { describe, it, expect } from 'vitest';
import {
  isDescartes, reduce, rootQuads, residues, kronecker, packingType, families, missing, classify, familyOf, familyMembers, walk, type Quad,
} from '../src/apollo';
import { circles } from '../src/geom';

// Rickards, Apollonian-Missing-Curvatures: the complete sporadic set of (−1,2,2,3) to 10^10
const B61 = [78,159,207,243,246,342,435,603,711,834,1422,1923,2010,2022,2175,2319,2454,2718,2766,3150,3402,3510,3711,3774,4167,4854,4959,4995,5283,6015,6018,6666,6879,7470,7863,10095,10638,10923,11295,12063,12534,13154,13206,13806,16311,16515,18051,19815,20406,21135,23175,24270,28323,32670,41655,42186,45258,48075,55878,68055,97287];
// same source, (0,0,1,1) up to 10^5
const STRIP = [48,120,132,208,241,252,300,328,340,360,468,528,552,636,712,720,748,780,888,912,1080,1140,1168,1176,1272,1392,1476,1560,1572,1704,1848,1968,1980,2100,2148,2184,2208,2488,2628,2736,2820,2868,2880,2980,3012,3240,3400,3408,3492,3552,3828,3900,4080,4212,4392,4464,4584,4680,4692,4896,5028,5040,5088,5148,5200,5340,5452,5760,5796,6192,6516,6684,6888,6900,7272,7380,7908,8280,8772,8880,9792,10020,10212,10260,10380,10548,10680,10920,10944,11268,11380,11760,11868,11928,12876,13152,13572,13600,14100,14160,14244,14328,14724,14916,15088,15300,15588,16008,16617,17160,17232,17520,18000,19260,19320,19620,20712,20940,21732,21825,22908,23160,23652,24252,24804,25140,25812,25896,26100,26124,26472,26760,27552,27600,27660,27768,28860,29424,29532,29688,30288,30540,31092,31440,31932,34440,34488,35232,36408,36564,36648,36816,37908,37968,38772,38928,39168,39780,41460,41964,43056,43392,44988,45240,45652,46056,46980,50448,52260,52788,52800,58728,59400,61596,66120,67308,69324,69420,74976,75900,76908,79740,80280,82200,87192,88140,93216,96912,96960];

describe('Descartes quadruples', () => {
  it('checks the equation and reduces to the root', () => {
    expect(isDescartes([-1, 2, 2, 3])).toBe(true);
    expect(isDescartes([-1, 2, 2, 4])).toBe(false);
    expect(reduce([2, 3, 15, 38])).toEqual([-1, 2, 2, 3]);
    expect(reduce([21, 24, 28, 157])).toEqual([-11, 21, 24, 28]);
  });
  it('counts root quadruples like OEIS A045864', () => {
    const a = [1, 1, 2, 2, 2, 3, 3, 3, 4, 3, 4, 6, 4, 5, 6, 5, 5, 7, 6, 6, 10, 7, 7, 10, 6, 7, 10, 10, 8, 10];
    expect(a.map((_, i) => rootQuads(i + 1).length)).toEqual(a);
  });
});

describe('invariants', () => {
  it('residues mod 24 are the six sets of Proposition 2.1', () => {
    expect(residues([-1, 2, 2, 3])).toEqual([2, 3, 6, 11, 14, 15, 18, 23]);
    expect(residues([-11, 21, 24, 28])).toEqual([0, 4, 12, 13, 16, 21]);
    expect(residues([-3, 5, 8, 8])).toEqual([0, 5, 8, 12, 20, 21]);
    expect(residues([0, 0, 1, 1])).toEqual([0, 1, 4, 9, 12, 16]);
  });
  it('Kronecker symbol agrees with Euler\'s criterion for odd primes', () => {
    for (const p of [3, 5, 7, 11, 13, 101])
      for (let a = 1; a < p; a++) {
        let r = 1;
        for (let i = 0; i < (p - 1) / 2; i++) r = (r * a) % p;
        expect(kronecker(a, p)).toBe(r === 1 ? 1 : -1);
      }
    expect(kronecker(3, 8)).toBe(-1);
    expect(kronecker(7, 8)).toBe(1);
  });
  it('types and families of Theorem 2.4', () => {
    const t = (q: Quad) => { const x = packingType(q); return [x.x, x.k, x.chi2]; };
    expect(t([-3, 5, 8, 8])).toEqual([6, 5, -1]);
    expect(t([-11, 21, 24, 28])).toEqual([6, 13, -1]);
    expect(t([-1, 2, 2, 3])).toEqual([8, 11, 1]);
    expect(t([-2, 3, 6, 7])).toEqual([8, 7, -1]);
    expect(families(6, 13, -1)).toEqual([{ u: 1, d: 2 }, { u: 3, d: 2 }]);
    expect(familyOf(48, families(6, 13, -1))).toEqual({ u: 3, d: 2 });
    expect(familyMembers({ u: 2, d: 2 }, residues([-2, 3, 6, 7]), 1000)).toEqual([18, 162, 450, 882]);
  });
});

describe('missing curvatures', () => {
  it('(−1,2,2,3) to 10^6: exactly the 61 of the data file', () => {
    const r = missing([-1, 2, 2, 3], 1e6);
    expect(r.missing).toEqual(B61);
  });
  it('(0,0,1,1) strip packing to 10^5 matches the data file', () => {
    expect(missing([0, 0, 1, 1], 1e5).missing).toEqual(STRIP);
  });
  it('Theorem 1.6: (−3,5,8,8) has no square curvatures', () => {
    let sq = 0;
    walk([-3, 5, 8, 8], 1e6, (v) => { const r = Math.round(Math.sqrt(v)); if (r * r === v) sq++; });
    expect(sq).toBe(0);
    const r = missing([-3, 5, 8, 8], 1e6);
    const c = classify(r.missing, families(6, 5, -1));
    expect(c.byFamily.get('1n^2')).toBe(familyMembers({ u: 1, d: 2 }, r.R, 1e6).length);
  });
  it('the interstice walk equals a plain generation-by-generation reflection walk', () => {
    const N = 3000;
    const a: number[] = [];
    walk([-11, 21, 24, 28], N, (v) => a.push(v));
    // naive: quadruples with the index last replaced; reflect every other index
    const b: number[] = [21, 24, 28];
    const q: Quad = [-11, 21, 24, 28];
    let gen: [number[], number][] = [];
    for (let i = 0; i < 4; i++) {
      const t = q.slice();
      t[i] = 2 * (q[0] + q[1] + q[2] + q[3] - q[i]) - q[i];
      if (t[i] <= N) { b.push(t[i]); gen.push([t, i]); }
    }
    while (gen.length) {
      const next: [number[], number][] = [];
      for (const [t, i] of gen)
        for (let j = 0; j < 4; j++) {
          if (j === i) continue;
          const u = t.slice();
          u[j] = 2 * (t[0] + t[1] + t[2] + t[3] - t[j]) - t[j];
          if (u[j] <= N) { b.push(u[j]); next.push([u, j]); }
        }
      gen = next;
    }
    expect(a.sort((x, y) => x - y)).toEqual(b.sort((x, y) => x - y));
    expect(a.slice(0, 7)).toEqual([21, 24, 28, 40, 52, 61, 76]);
  });
});

describe('geometry', () => {
  it('circles of (−11,21,24,28) are tangent to their parents', () => {
    const cs = circles([-11, 21, 24, 28], 300);
    const R = 1 / 11;
    for (const c of cs) {
      let t = Math.abs(R - Math.hypot(c.x, c.y) - c.r) < 1e-9 ? 1 : 0;
      for (const d of cs) if (d !== c && Math.abs(Math.hypot(c.x - d.x, c.y - d.y) - c.r - d.r) < 1e-9) t++;
      expect(t).toBeGreaterThanOrEqual(3);
    }
  });
});
