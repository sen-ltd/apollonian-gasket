import { missing, packingType, families, hasQuarticChoice, classify, walk, type Quad } from './apollo';

self.onmessage = (e: MessageEvent) => {
  const { kind, quad, N, n } = e.data as { kind: string; quad: Quad; N: number; n: number };
  const t0 = performance.now();
  if (kind === 'missing') {
    const r = missing(quad, N);
    const t = packingType(quad);
    let chi4: number | undefined;
    if (hasQuarticChoice(t.x, t.k, t.chi2)) {
      // χ4 = −1 rows miss every admissible n^4, 4n^4; test with those below N
      const set = new Set(r.missing);
      let all = true;
      let tested = 0;
      for (const u of [1, 4])
        for (let x = 1; u * x ** 4 <= N; x++) {
          const v = u * x ** 4;
          if (!t.R.includes(v % 24)) continue;
          tested++;
          if (!set.has(v)) all = false;
        }
      chi4 = tested && all ? -1 : 1;
    }
    const fams = families(t.x, t.k, t.chi2, chi4 ?? 1);
    const c = classify(r.missing, fams);
    const sp = new Set(c.sporadic);
    const kinds = r.missing.map((v) => (sp.has(v) ? 0 : 1));
    self.postMessage({
      kind,
      N,
      circles: r.circles,
      missing: r.missing,
      kinds,
      sporadic: c.sporadic,
      byFamily: [...c.byFamily],
      chi4: chi4 ?? null,
      ms: performance.now() - t0,
    });
  } else if (kind === 'count') {
    let c = 0;
    walk(quad, n, (v) => {
      if (v === n) c++;
    });
    self.postMessage({ kind, n, count: c, ms: performance.now() - t0 });
  }
};
