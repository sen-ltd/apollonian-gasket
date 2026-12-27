import './style.css';
import page from '../runs/page.json';
import { circles, type Circ } from './geom';
import { packingType, families, hasQuarticChoice, isDescartes, isPrimitive, reduce, fmtType, type Quad } from './apollo';

interface CensusRow {
  quad: Quad;
  N: number;
  type: string;
  families: string[];
  circles: number;
  missing: number;
  famCount: Record<string, number>;
  sporadic: number;
  maxSporadic: number | null;
  head: number[];
  at: Record<number, number>;
  rick: { N: number; count: number; max: number | null; leN: number; same: boolean };
  paper: { N: number; S: number; max: number } | null;
  rowFull: boolean;
}
interface Check {
  claim: string;
  src: string;
  ok: boolean | null;
  res: string;
}
const P = page as unknown as {
  census: CensusRow[];
  fs: {
    lo: number;
    hi: number;
    classes: { r: number; n: number; mean: number; var: number; zeros: number; sq: number; sq3: number; other: number; paper: { exc: number; mean: number; var: number } }[];
  };
  figA: { quad: Quad; N: number; missing: number[]; kinds: number[] };
  checks: Check[];
  lede: string;
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number) => n.toLocaleString('en-US');
const fmtN = (n: number) => {
  const e = Math.floor(Math.log10(n) + 1e-9);
  const m = n / 10 ** e;
  if (Math.abs(m - Math.round(m)) < 1e-9) return m === 1 ? `10${sup(e)}` : `${Math.round(m)}·10${sup(e)}`;
  return fmt(n);
};
const sup = (e: number) => String(e).replace(/[0-9]/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
const famHtml = (f: string) => f.replace(/^1n/, 'n').replace(/n\^(\d)/, (_, d) => `n${sup(+d)}`);

$('lede').innerHTML = P.lede;

// ---------- packing picture ----------
const cv = $<HTMLCanvasElement>('gasket');
const ctx = cv.getContext('2d')!;
let drawn: { c: Circ; px: number; py: number; pr: number }[] = [];
let curQuad: Quad = [-11, 21, 24, 28];
const RES_COL = ['#338ced', '#e76624', '#8fc7a0', '#d6a0d8', '#e3b45f', '#7fb6e0', '#ef6b7b', '#b7b3a8'];

function isSq(v: number) {
  const r = Math.round(Math.sqrt(v));
  return r * r === v;
}

function draw(q: Quad) {
  curQuad = q;
  const t = packingType(q);
  const W = cv.width;
  const H = cv.height;
  ctx.fillStyle = '#1d1f23';
  ctx.fillRect(0, 0, W, H);
  const strip = q[0] === 0 && q[1] === 0;
  const kmax = strip ? 3000 : Math.max(2000, -q[0] * 400);
  const cs = circles(q, kmax, 40000);
  let scale: number;
  let ox: number;
  let oy: number;
  if (strip) {
    scale = H / 2.1;
    ox = W / 2 - scale;
    oy = H / 2;
  } else {
    const R = -1 / q[0];
    scale = (H / 2 - 8) / R;
    ox = W / 2;
    oy = H / 2;
  }
  const mode = ($<HTMLSelectElement>('colorBy')).value;
  drawn = [];
  const shifts = strip ? [-4, -2, 0, 2, 4] : [0];
  if (strip) {
    ctx.strokeStyle = '#9c9fa6';
    ctx.lineWidth = 1.5;
    for (const y of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, oy - y * scale);
      ctx.lineTo(W, oy - y * scale);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#9c9fa6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ox, oy, scale * (-1 / q[0]), 0, 2 * Math.PI);
    ctx.stroke();
  }
  for (const s of shifts)
    for (const c of cs) {
      const px = ox + (c.x + s) * scale;
      const py = oy - c.y * scale;
      const pr = c.r * scale;
      if (pr < 0.6 || px + pr < 0 || px - pr > W) continue;
      let fill = 'rgba(255,255,255,0.04)';
      let stroke = 'rgba(236,235,231,0.55)';
      if (mode === 'res') {
        const i = t.R.indexOf(c.k % 24);
        fill = RES_COL[i] + '33';
        stroke = RES_COL[i] + 'cc';
      } else {
        if (isSq(c.k)) {
          fill = '#338ced88';
          stroke = '#338ced';
        } else if (c.k % 3 === 0 && isSq(c.k / 3)) {
          fill = '#e7662488';
          stroke = '#e76624';
        }
      }
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = pr > 6 ? 1 : 0.5;
      ctx.stroke();
      if (pr > 16) {
        ctx.fillStyle = '#ecebe7';
        ctx.font = `${Math.min(28, pr * 0.55) | 0}px ui-monospace, Menlo, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(c.k), px, py);
      }
      drawn.push({ c, px, py, pr });
    }
  // type line
  const row = P.census.find((r) => r.quad.join() === q.join());
  let chi4: number | undefined;
  if (hasQuarticChoice(t.x, t.k, t.chi2)) {
    chi4 = row ? (/,\s*-1\)$/.test(row.type) ? -1 : 1) : undefined;
  }
  const fams = chi4 === undefined && hasQuarticChoice(t.x, t.k, t.chi2) ? null : families(t.x, t.k, t.chi2, chi4 ?? 1);
  const legend =
    mode === 'res'
      ? t.R.map((r, i) => `<span><b style="background:${RES_COL[i]}"></b>${r}</span>`).join(' ')
      : `<span><b style="background:#338ced"></b>n²</span> <span><b style="background:#e76624"></b>3n²</span>`;
  $('typeOut').innerHTML =
    `<div class="legend">${legend}</div>` +
    `<p>Residues mod 24: <b>${t.R.join(', ')}</b> · type <b>${fmtType(t.x, t.k, t.chi2, chi4)}</b> ` +
    `(χ₂ from the Kronecker symbol of a tangent coprime pair) · ` +
    (fams === null
      ? 'quartic families depend on χ₄ (run the search below to see which row applies)'
      : fams.length
        ? `families that can never appear: <b>${fams.map((f) => famHtml(`${f.u}n^${f.d}`)).join(', ')}</b>`
        : 'no reciprocity families: the conjecture may still hold here') +
    ` · ${fmt(cs.length)} circles drawn (curvature ≤ ${fmt(kmax)}).</p>`;
}

const tip = $('tip');
cv.addEventListener('mousemove', (e) => {
  const rect = cv.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * cv.width;
  const y = ((e.clientY - rect.top) / rect.height) * cv.height;
  let best: (typeof drawn)[number] | null = null;
  for (const d of drawn) {
    const dd = Math.hypot(d.px - x, d.py - y);
    if (dd <= d.pr && (!best || d.pr < best.pr)) best = d;
  }
  if (!best) {
    tip.hidden = true;
    return;
  }
  const k = best.c.k;
  const tags = [isSq(k) ? 'a square' : '', k % 3 === 0 && isSq(k / 3) ? '3 × a square' : ''].filter(Boolean).join(', ');
  tip.hidden = false;
  tip.innerHTML = `curvature <b>${k}</b><br>${k} mod 24 = ${k % 24}${tags ? '<br>' + tags : ''}`;
  tip.style.left = `${((best.px + 14) / cv.width) * rect.width}px`;
  tip.style.top = `${((best.py + 14) / cv.height) * rect.height + 50}px`;
});
cv.addEventListener('mouseleave', () => (tip.hidden = true));

const sel = $<HTMLSelectElement>('quadSel');
for (const r of P.census) {
  const o = document.createElement('option');
  o.value = r.quad.join(',');
  o.textContent = `(${r.quad.join(', ')}) ${r.type}`;
  sel.append(o);
}
sel.value = '-11,21,24,28';
const quadIn = $<HTMLInputElement>('quadIn');
function parseQuad(s: string): Quad | null {
  const v = s.split(/[\s,()]+/).filter(Boolean).map(Number);
  if (v.length !== 4 || v.some((x) => !Number.isInteger(x) || Math.abs(x) > 1e6)) return null;
  const q = v as Quad;
  if (!isDescartes(q) || !isPrimitive(q)) return null;
  const r = reduce(q);
  if (r[0] > 0) return null;
  return r;
}
function go(s: string) {
  const q = parseQuad(s);
  quadIn.classList.toggle('bad', !q);
  if (!q) {
    $('typeOut').innerHTML = '<p class="ng">Not a primitive integral Descartes quadruple (need (a+b+c+d)² = 2(a²+b²+c²+d²), gcd 1, and a bounded packing).</p>';
    return;
  }
  quadIn.value = q.join(',');
  draw(q);
  $('runOut').innerHTML = '';
  drawDiffs(null);
}
sel.addEventListener('change', () => go(sel.value));
$('quadGo').addEventListener('click', () => go(quadIn.value));
quadIn.addEventListener('keydown', (e) => e.key === 'Enter' && go(quadIn.value));
$('colorBy').addEventListener('change', () => draw(curQuad));

// ---------- successive differences ----------
const dv = $<HTMLCanvasElement>('diffs');
const dctx = dv.getContext('2d')!;
function drawDiffs(data: { missing: number[]; kinds: number[]; title: string } | null) {
  const W = dv.width;
  const H = dv.height;
  dctx.fillStyle = '#1d1f23';
  dctx.fillRect(0, 0, W, H);
  if (!data) data = { missing: P.figA.missing, kinds: P.figA.kinds, title: `(${P.figA.quad.join(', ')}) up to ${fmtN(P.figA.N)}, from the census` };
  const m = data.missing;
  const n = m.length - 1;
  if (n < 2) {
    $('diffNote').textContent = `${data.title}: fewer than 3 missing curvatures, nothing to plot.`;
    $('diffLegend').innerHTML = '';
    return;
  }
  const diffs = m.slice(1).map((v, i) => v - m[i]);
  const sorted = diffs.slice().sort((a, b) => a - b);
  const ymax = Math.max(1, sorted[Math.floor(sorted.length * 0.995)]);
  const L = 100;
  const B = 40;
  dctx.strokeStyle = '#34373e';
  dctx.fillStyle = '#9c9fa6';
  dctx.font = '20px ui-monospace, Menlo, monospace';
  dctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = H - B - ((H - B - 10) * i) / 4;
    dctx.beginPath();
    dctx.moveTo(L, y);
    dctx.lineTo(W, y);
    dctx.stroke();
    dctx.fillText(fmt(Math.round((ymax * i) / 4)), L - 6, y + 4);
  }
  dctx.textAlign = 'center';
  for (let i = 0; i <= 5; i++) dctx.fillText(fmt(Math.round((m.length * i) / 5)), L + ((W - L - 10) * i) / 5, H - 8);
  for (let i = 0; i < n; i++) {
    const x = L + ((W - L - 10) * i) / n;
    const y = H - B - ((H - B - 10) * Math.min(diffs[i], ymax)) / ymax;
    dctx.fillStyle = data.kinds[i + 1] ? 'rgba(231,102,36,0.85)' : 'rgba(51,140,237,0.75)';
    dctx.fillRect(x, y, 2.6, 2.6);
  }
  const fam = data.kinds.filter(Boolean).length;
  $('diffLegend').innerHTML = `<span><b style="background:#338ced"></b>next missing is sporadic</span><span><b style="background:#e76624"></b>next missing is in a reciprocity family</span>`;
  $('diffNote').textContent =
    `${data.title}: gap to the next missing curvature against its index, for ${fmt(m.length)} missing curvatures (${fmt(fam)} in families, ` +
    `${fmt(m.length - fam)} sporadic; y axis cut at the 99.5th percentile). Once the sporadic ones thin out, the families leave smooth arcs, as in Figure A of the paper.`;
}

// ---------- live search ----------
const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
worker.onmessage = (e) => {
  const r = e.data;
  if (r.kind !== 'missing') return;
  ($('go') as HTMLButtonElement).disabled = false;
  const row = P.census.find((x) => x.quad.join() === curQuad.join());
  const fam = (r.byFamily as [string, number][]).map(([k, v]) => `${famHtml(k)}: <b>${fmt(v)}</b>`).join(' · ');
  let cmp = '';
  if (row && row.at[r.N] !== undefined) {
    cmp =
      row.at[r.N] === r.sporadic.length
        ? ` <span class="ok">✓ the census and Rickards' data file have the same ${fmt(r.sporadic.length)} sporadic values up to ${fmtN(r.N)}</span>`
        : ` <span class="ng">✗ the census has ${fmt(row.at[r.N])} up to ${fmtN(r.N)}</span>`;
  }
  $('runOut').innerHTML =
    `<p>${fmt(r.circles)} circles with curvature ≤ ${fmtN(r.N)} in ${(r.ms / 1000).toFixed(1)} s. ` +
    `<b>${fmt(r.missing.length)}</b> admissible curvatures never appear: ${fam || 'none in families'}${fam ? ' · ' : ''}sporadic: <b>${fmt(r.sporadic.length)}</b>${cmp}</p>` +
    (r.chi4 !== null ? `<p class="small dim">χ₄ = ${r.chi4} (read off the data: ${r.chi4 === -1 ? 'every admissible n⁴ and 4n⁴ is missing' : 'some n⁴ or 4n⁴ appears'}).</p>` : '') +
    `<div class="termlist">${r.sporadic.slice(0, 400).map((v: number) => `<span>${v}</span>`).join('')}${r.sporadic.length > 400 ? '<span>…</span>' : ''}</div>`;
  drawDiffs({ missing: r.missing, kinds: r.kinds, title: `(${curQuad.join(', ')}) up to ${fmtN(r.N)}, computed in this browser` });
};
$('go').addEventListener('click', () => {
  ($('go') as HTMLButtonElement).disabled = true;
  $('runOut').innerHTML = '<p class="dim">walking the packing…</p>';
  worker.postMessage({ kind: 'missing', quad: curQuad, N: Number(($('liveN') as HTMLSelectElement).value) });
});

// ---------- Fuchs–Sanden ----------
{
  const f = P.fs;
  const rows = f.classes
    .map(
      (c) =>
        `<tr><td class="num">${c.r}</td><td class="num">${fmt(c.paper.exc)}</td><td class="num">${fmt(c.zeros)}</td>` +
        `<td class="num">${fmt(c.sq)}</td><td class="num">${fmt(c.sq3)}</td><td class="num ${c.other ? 'ng' : 'ok'}">${c.other}</td>` +
        `<td class="num">${c.paper.mean.toFixed(2)} / ${c.mean.toFixed(2)}</td>` +
        `<td class="num ${Math.abs(c.paper.var - c.var) < 0.006 ? '' : 'warn'}">${c.paper.var.toFixed(2)} / ${c.var.toFixed(2)}</td></tr>`,
    )
    .join('');
  $('fsTable').innerHTML =
    `<tr><th>mod 24</th><th class="r">2011</th><th class="r">here</th><th class="r">n²</th><th class="r">3n²</th><th class="r">other</th><th class="r">mean</th><th class="r">variance</th></tr>` +
    rows;
  const tot = f.classes.reduce((s, c) => s + c.zeros, 0);
  $('fsNote').innerHTML =
    `Fuchs and Sanden (<i>Experimental Math.</i> 2011) histogrammed how often each curvature in [4·10⁸, 5·10⁸) occurs in this packing and counted the ones that occur zero times. ` +
    `They read these as a sign that the local-global bound is above 10⁸. Every count is reproduced here. All <b>${fmt(tot)}</b> of those "exceptions" are <b>n²</b> or <b>3n²</b>, ` +
    `exactly the families that the 2023 paper proved can never occur. The window holds no sporadic exception at all. Twelve years before the proof, the counterexample was already in these histograms. ` +
    `Columns: exceptions counted in 2011, missing curvatures found here, how many of them are n², 3n² or neither, then mean and variance of the multiplicity (2011 / here). One printed number does not match: the class-12 variance is given as 24.35, but the data gives ${f.classes.find((c) => c.r === 12)!.var.toFixed(2)} (24.35 is that class's predicted mean).`;
}

// ---------- census table ----------
{
  const rows = P.census
    .map((r) => {
      const fams = r.families.map(famHtml).join(', ') || '—';
      const rk = r.rick.same ? '<span class="ok">✓</span>' : '<span class="ng">✗</span>';
      let pp = '';
      if (r.paper) pp = r.rowFull ? `<span class="ok">✓ ${fmt(r.paper.S)}</span>` : `<span class="dim">${fmt(r.paper.S)} at ${fmtN(r.paper.N)}</span>`;
      return (
        `<tr data-q="${r.quad.join(',')}"><td class="mono">(${r.quad.join(', ')})</td><td>${fams}</td>` +
        `<td class="num">${fmtN(r.N)}</td><td class="num">${fmt(r.sporadic)}</td><td class="num">${r.maxSporadic === null ? '—' : fmt(r.maxSporadic)}</td><td>${rk}</td><td class="num">${pp}</td></tr>`
      );
    })
    .join('');
  $('census').innerHTML =
    `<tr><th>root quadruple</th><th>families</th><th class="r">N</th><th class="r">|S(N)| here</th><th class="r">largest</th><th>= data file</th><th class="r">paper |S(N)|</th></tr>` +
    rows;
  $('census').addEventListener('click', (e) => {
    const tr = (e.target as HTMLElement).closest('tr[data-q]') as HTMLElement | null;
    if (!tr) return;
    sel.value = tr.dataset.q!;
    go(tr.dataset.q!);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ---------- checks ----------
$('checks').innerHTML = P.checks
  .map(
    (c) =>
      `<div class="claim"><span class="${c.ok === null ? 'warn' : c.ok ? 'ok' : 'ng'}">${c.ok === null ? '△' : c.ok ? '✓' : '✗'}</span> ${c.claim} ` +
      `<span class="src">— ${c.src}</span><div class="res">${c.res}</div></div>`,
  )
  .join('');

const hash = decodeURIComponent(location.hash.slice(1));
go(hash && parseQuad(hash) ? hash : '-11,21,24,28');
if (hash && parseQuad(hash)) sel.value = parseQuad(hash)!.join(',');
