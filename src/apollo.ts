// Integral Apollonian circle packings: residues mod 24, the χ2 invariant,
// the reciprocity families of Haag–Kertzer–Rickards–Stange (2023), and a
// depth-first walk that marks every curvature up to N.

export type Quad = [number, number, number, number];

/** Descartes: (a+b+c+d)^2 = 2(a^2+b^2+c^2+d^2). */
export function isDescartes(q: Quad): boolean {
  const s = q[0] + q[1] + q[2] + q[3];
  return s * s === 2 * (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) && s > 0;
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function isPrimitive(q: Quad): boolean {
  return gcd(gcd(q[0], q[1]), gcd(q[2], q[3])) === 1;
}

/** Reduce a Descartes quadruple to its root (the four smallest curvatures), sorted. */
export function reduce(q0: Quad): Quad {
  const q = [...q0].sort((x, y) => x - y) as Quad;
  for (let guard = 0; guard < 100000; guard++) {
    // replace the largest by the other root if that makes it smaller
    const d = q[3];
    const d2 = 2 * (q[0] + q[1] + q[2]) - d;
    if (d2 >= d) break;
    q[3] = d2;
    q.sort((x, y) => x - y);
  }
  return q;
}

/** Root quadruples with outer curvature −n (n ≥ 1), as in Graham et al. / Wikipedia. */
export function rootQuads(n: number): Quad[] {
  const out: Quad[] = [];
  for (let m = 0; 3 * m * m <= n * n; m++) {
    const s = m * m + n * n;
    for (let d1 = Math.max(2 * m, 1); d1 * d1 <= s; d1++) {
      if (s % d1) continue;
      const d2 = s / d1;
      if (gcd(gcd(n, d1), d2) !== 1) continue;
      out.push([-n, d1 + n, d2 + n, d1 + d2 + n - 2 * m]);
    }
  }
  return out;
}

/** Residues mod 24 of all curvatures in the packing (orbit of the quadruple mod 24). */
export function residues(q: Quad): number[] {
  const m = (x: number) => ((x % 24) + 24) % 24;
  const start = q.map(m);
  const key = (t: number[]) => ((t[0] * 24 + t[1]) * 24 + t[2]) * 24 + t[3];
  const seen = new Uint8Array(24 ** 4);
  const stack = [start];
  seen[key(start)] = 1;
  const res = new Set<number>();
  while (stack.length) {
    const t = stack.pop()!;
    for (const v of t) res.add(v);
    for (let i = 0; i < 4; i++) {
      const u = t.slice();
      u[i] = m(2 * (t[0] + t[1] + t[2] + t[3] - t[i]) - t[i]);
      const k = key(u);
      if (!seen[k]) {
        seen[k] = 1;
        stack.push(u);
      }
    }
  }
  return [...res].sort((a, b) => a - b);
}

/** Kronecker symbol (a/n), n ≥ 1. */
export function kronecker(a: number, n: number): number {
  if (n <= 0) throw new Error('n must be positive');
  let r = 1;
  let a0 = a;
  while (n % 2 === 0) {
    n /= 2;
    const am8 = ((a0 % 8) + 8) % 8;
    if (am8 % 2 === 0) return 0;
    if (am8 === 3 || am8 === 5) r = -r;
  }
  // Jacobi (a/n), n odd
  a0 = ((a0 % n) + n) % n;
  let x = a0;
  let y = n;
  while (x) {
    while (x % 2 === 0) {
      x /= 2;
      const ym8 = y % 8;
      if (ym8 === 3 || ym8 === 5) r = -r;
    }
    [x, y] = [y, x];
    if (x % 4 === 3 && y % 4 === 3) r = -r;
    x %= y;
  }
  return y === 1 ? r : 0;
}

/**
 * χ2 of a circle of curvature n > 0 tangent to a circle of curvature b with
 * gcd(n, b) = 1 (Definition 4.3 with ρ = n + b, which f_C properly represents).
 */
export function chi2Pair(n: number, b: number): number {
  const rho = n + b;
  if (rho <= 0 || gcd(n, b) !== 1) throw new Error('need n + b > 0 and gcd(n, b) = 1');
  const r4 = n % 4;
  if (r4 === 0 || r4 === 1) return kronecker(rho, n);
  if (r4 === 2) return kronecker(-rho, n / 2);
  return kronecker(2 * rho, n);
}

/** Packing invariants: residue set, type (x, k), χ2 (from a coprime tangent pair). */
export function packingType(q: Quad): { R: number[]; x: number; k: number; chi2: number } {
  const R = residues(q);
  const k = R.find((r) => gcd(r, 24) === 1)!;
  // find a coprime tangent pair (n > 0): in the quadruple, or deeper in the walk
  let chi = 0;
  const tryQuad = (t: number[]) => {
    for (let i = 0; i < 4 && !chi; i++)
      for (let j = 0; j < 4 && !chi; j++) {
        if (i === j || t[i] <= 0) continue;
        if (gcd(t[i], t[j]) === 1 && t[i] + t[j] > 0) chi = chi2Pair(t[i], t[j]);
      }
  };
  tryQuad(q);
  let frontier: number[][] = [q.slice()];
  for (let depth = 0; !chi && depth < 6; depth++) {
    const next: number[][] = [];
    for (const t of frontier) {
      for (let i = 0; i < 4; i++) {
        const u = t.slice();
        u[i] = 2 * (t[0] + t[1] + t[2] + t[3] - t[i]) - t[i];
        tryQuad(u);
        next.push(u);
      }
    }
    frontier = next;
  }
  return { R, x: R.length, k, chi2: chi };
}

export interface Family {
  u: number;
  d: 2 | 4;
}

/**
 * Theorem 2.4 of Haag–Kertzer–Rickards–Stange. For types (6,1,1) and (6,17,1)
 * the quartic families depend on χ4: pass chi4 = 1 or −1 (see quarticRows).
 */
export function families(x: number, k: number, chi2: number, chi4 = 1): Family[] {
  const q = (...u: number[]) => u.map((v) => ({ u: v, d: 2 as const }));
  const f = (...u: number[]) => u.map((v) => ({ u: v, d: 4 as const }));
  const t = `${x},${k},${chi2}`;
  switch (t) {
    case '6,1,1':
      return chi4 === 1 ? [] : f(1, 4, 9, 36);
    case '6,1,-1':
      return q(1, 2, 3, 6);
    case '6,5,1':
      return q(2, 3);
    case '6,5,-1':
      return q(1, 6);
    case '6,13,1':
      return q(2, 6);
    case '6,13,-1':
      return q(1, 3);
    case '6,17,1':
      return [...q(3, 6), ...(chi4 === 1 ? f(9, 36) : f(1, 4))];
    case '6,17,-1':
      return q(1, 2);
    case '8,7,1':
      return q(3, 6);
    case '8,7,-1':
      return q(2);
    case '8,11,1':
      return [];
    case '8,11,-1':
      return q(2, 3, 6);
  }
  throw new Error('unknown type ' + t);
}

/** Types whose row depends on χ4. */
export function hasQuarticChoice(x: number, k: number, chi2: number): boolean {
  return x === 6 && chi2 === 1 && (k === 1 || k === 17);
}

export function isPerfectPower(v: number, d: 2 | 4): boolean {
  const r = Math.round(Math.pow(v, 1 / d));
  for (let s = Math.max(0, r - 1); s <= r + 1; s++) if (s ** d === v) return true;
  return false;
}

/** Which family (if any) v belongs to. */
export function familyOf(v: number, fams: Family[]): Family | null {
  for (const f of fams) if (v % f.u === 0 && isPerfectPower(v / f.u, f.d)) return f;
  return null;
}

/** Index of an admissible curvature v in a bitset that stores only residues R. */
export function makeIndexer(R: number[]): { rank: Int8Array; per: number } {
  const rank = new Int8Array(24).fill(-1);
  R.forEach((r, i) => (rank[r] = i));
  return { rank, per: R.length };
}

/**
 * Depth-first walk over every circle of the packing with curvature ≤ N.
 * Each interstice (x, y, z | w) produces the circle 2(x+y+z) − w; curvatures
 * strictly increase down the tree, so a branch stops at the first value > N.
 * onCircle is called once per circle (with multiplicity), root circles included.
 */
export function walk(q: Quad, N: number, onCircle: (v: number) => void): void {
  const [a, b, c, d] = q;
  const stack: number[] = [];
  if (a === 0 && b === 0) {
    // strip packing (0,0,1,1): one period = one unit circle + the two (0,1,1) gaps
    // above and below it (the two lines have curvature 0 and are not counted).
    if (N >= 1) onCircle(1);
    stack.push(0, 1, 1, 0, 0, 1, 1, 0);
  } else {
    for (const v of q) if (v > 0 && v <= N) onCircle(v);
    stack.push(a, b, c, d, a, b, d, c, a, c, d, b, b, c, d, a);
  }
  while (stack.length) {
    const w = stack.pop()!;
    const z = stack.pop()!;
    const y = stack.pop()!;
    const x = stack.pop()!;
    const v = 2 * (x + y + z) - w;
    if (v > N) continue;
    onCircle(v);
    stack.push(x, y, v, z, x, z, v, y, y, z, v, x);
  }
}

export interface MissingResult {
  N: number;
  R: number[];
  circles: number;
  missing: number[]; // all admissible v ≤ N that never appear
}

/** Single-threaded missing-curvature search (fine to ~10^7 in the browser). */
export function missing(q: Quad, N: number): MissingResult {
  const R = residues(q);
  const { rank, per } = makeIndexer(R);
  const size = Math.floor(N / 24 + 1) * per;
  const bits = new Uint8Array((size >> 3) + 1);
  let circles = 0;
  walk(q, N, (v) => {
    circles++;
    const qq = Math.floor(v / 24);
    const i = qq * per + rank[v - qq * 24];
    bits[i >> 3] |= 1 << (i & 7);
  });
  const out: number[] = [];
  for (let v = 1; v <= N; v++) {
    const qq = Math.floor(v / 24);
    const r = rank[v - qq * 24];
    if (r < 0) continue;
    const i = qq * per + r;
    if (!(bits[i >> 3] & (1 << (i & 7)))) out.push(v);
  }
  return { N, R, circles, missing: out };
}

/** Split missing curvatures into the reciprocity families and the sporadic rest. */
export function classify(miss: number[], fams: Family[]): { sporadic: number[]; byFamily: Map<string, number> } {
  const sporadic: number[] = [];
  const byFamily = new Map<string, number>();
  for (const v of miss) {
    const f = familyOf(v, fams);
    if (f) {
      const key = `${f.u}n^${f.d}`;
      byFamily.set(key, (byFamily.get(key) ?? 0) + 1);
    } else sporadic.push(v);
  }
  return { sporadic, byFamily };
}

/** Admissible members u·x^d ≤ N of a family (the values the theorem says are missing). */
export function familyMembers(f: Family, R: number[], N: number): number[] {
  const out: number[] = [];
  const set = new Set(R);
  for (let x = 1; f.u * x ** f.d <= N; x++) {
    const v = f.u * x ** f.d;
    if (set.has(v % 24)) out.push(v);
  }
  return out;
}

export const fmtType = (x: number, k: number, chi2: number, chi4?: number) =>
  `(${x}, ${k}, ${chi2}${chi4 === undefined ? '' : ', ' + chi4})`;
