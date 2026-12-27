// Geometry of a packing from its root quadruple. Uses the complex Descartes
// theorem: for each circle keep (k, k·x, k·y); the new circle in an interstice
// is the same linear reflection as for curvatures: 2(A + B + C) − D.
// A straight line has k = 0 and carries its unit normal in place of k·centre.

import type { Quad } from './apollo';

export interface Circ {
  k: number;
  x: number; // centre
  y: number;
  r: number;
}

type V = [number, number, number]; // k, kx, ky

function solveTangent(zb: [number, number], rb: number, R: number, r: number, sign: number): [number, number] {
  // point z with |z| = R − r and |z − zb| = rb + r (zb on the x-axis)
  const d1 = R - r;
  const d2 = rb + r;
  const bx = zb[0];
  const x = (d1 * d1 - d2 * d2 + bx * bx) / (2 * bx);
  const y = sign * Math.sqrt(Math.max(0, d1 * d1 - x * x));
  return [x, y];
}

/** Starting vectors for the four root circles. */
export function rootVectors(q: Quad): V[] {
  const [a, b, c, d] = q;
  if (a === 0 && b === 0) {
    // strip: lines y = 1 and y = −1, unit circles centred at (0,0) and (2,0)
    return [
      [0, 0, 1],
      [0, 0, -1],
      [1, 0, 0],
      [1, 2, 0],
    ];
  }
  const R = -1 / a;
  const rb = 1 / b;
  const rc = 1 / c;
  const rd = 1 / d;
  const zb: [number, number] = [R - rb, 0];
  if (a === -1 && b === 2 && c === 2) {
    // b and c both through the centre: the generic solver degenerates
    return [
      [a, 0, 0],
      [b, b * 0.5, 0],
      [c, -c * 0.5, 0],
      [d, 0, d * (2 / 3)],
    ];
  }
  const zc = solveTangent(zb, rb, R, rc, 1);
  let zd = solveTangent(zb, rb, R, rd, -1);
  // pick the solution tangent to c as well
  const err = (z: [number, number]) => Math.abs(Math.hypot(z[0] - zc[0], z[1] - zc[1]) - (rc + rd));
  const alt = solveTangent(zb, rb, R, rd, 1);
  if (err(alt) < err(zd)) zd = alt;
  return [
    [a, 0, 0],
    [b, b * zb[0], 0],
    [c, c * zc[0], c * zc[1]],
    [d, d * zd[0], d * zd[1]],
  ];
}

/** All circles with curvature ≤ kmax (root circles first), as centre/radius. */
export function circles(q: Quad, kmax: number, limit = 60000): Circ[] {
  const v = rootVectors(q);
  const out: Circ[] = [];
  const push = (t: V) => {
    if (t[0] > 0) out.push({ k: t[0], x: t[1] / t[0], y: t[2] / t[0], r: 1 / t[0] });
  };
  const strip = q[0] === 0 && q[1] === 0;
  const st: V[][] = [];
  if (strip) {
    push(v[2]);
    st.push([v[0], v[2], v[3], v[1]], [v[1], v[2], v[3], v[0]]);
  } else {
    v.forEach(push);
    st.push([v[0], v[1], v[2], v[3]], [v[0], v[1], v[3], v[2]], [v[0], v[2], v[3], v[1]], [v[1], v[2], v[3], v[0]]);
  }
  // breadth-ish: process smaller first by using a simple queue
  let head = 0;
  while (head < st.length && out.length < limit) {
    const [x, y, z, w] = st[head++];
    const n: V = [
      2 * (x[0] + y[0] + z[0]) - w[0],
      2 * (x[1] + y[1] + z[1]) - w[1],
      2 * (x[2] + y[2] + z[2]) - w[2],
    ];
    if (n[0] > kmax) continue;
    push(n);
    st.push([x, y, n, z], [x, z, n, y], [y, z, n, x]);
    if (head > 200000) {
      st.splice(0, head);
      head = 0;
    }
  }
  return out;
}
