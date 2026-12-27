# apollonian-gasket

Take four mutually tangent circles with integer curvatures (curvature = 1/radius; the outer circle counts as negative), for example **(−11, 21, 24, 28)**. Then keep filling every curved triangle with the circle that touches all three sides. Descartes' theorem gives the new curvature as **2(a + b + c) − d**, so every circle in this **Apollonian packing** has an integer curvature.

Every curvature lies in one of 6 or 8 residue classes mod 24. The **local-global conjecture** (Graham–Lagarias–Mallows–Wilks–Yan 2003, Fuchs–Sanden 2011) said that every large enough integer in those classes does appear. In 2023 **Haag, Kertzer, Rickards and Stange** showed it is false (*Annals of Math.* 200, 2024; [arXiv:2307.02749](https://arxiv.org/abs/2307.02749)). Quadratic and quartic reciprocity rule out whole families such as n² and 3n². For example, the packing above has no square curvatures and no curvatures of the form 3n².

This repository recomputes the missing curvatures in plain TypeScript and checks them against the published data:

- every circle with curvature ≤ 10⁸ in all 42 packings of the paper's Tables A and B, ≤ 10⁹ in 9 of them, and ≤ 5·10⁸ in the coin packing (−11, 21, 24, 28);
- every missing curvature, classified as a member of a reciprocity family (Theorem 2.4) or as **sporadic**;
- a comparison of the sporadic sets with [Rickards' data files](https://github.com/JamesRickards-Canada/Apollonian-Missing-Curvatures), the paper's tables, the 2011 Fuchs–Sanden histograms, Wikipedia and the OEIS.

Demo: https://sen.ltd/portfolio/apollonian-gasket/

![screenshot](assets/screenshot.png)

## Results

| packing | type | families that never appear | N | missing ≤ N | in families | sporadic | largest sporadic | table row |
|---|---|---|---|---|---|---|---|---|
| (-1, 2, 2, 3) | (8,11,1) | — | 10⁸ | 61 | 0 | **61** | 97,287 | ✓ |
| (0, 0, 1, 1) | (6,1,1,1) | — | 10⁸ | 215 | 0 | **215** | 1,199,820 | ✓ |
| (-2, 3, 6, 7) | (8,7,-1) | 2n² | 10⁸ | 1,415 | 1,179 | **236** | 429,039 | ✓ |
| (-3, 5, 8, 8) | (6,5,-1) | n², 6n² | 10⁸ | 4,383 | 3,707 | **676** | 3,122,880 | ✓ |
| (-3, 4, 12, 13) | (6,13,1) | 2n², 6n² | 10⁸ | 3,950 | 3,219 | **731** | 7,354,464 | ✓ |
| (-4, 5, 20, 21) | (6,5,1) | 2n², 3n² | 10⁸ | 10,080 | 6,421 | **3,659** | 32,084,460 | ✓ |
| (-8, 13, 21, 24) | (6,13,-1) | n², 3n² | 10⁸ | 13,159 | 7,886 | **5,273** | 45,348,900 | ✓ |
| (-11, 21, 24, 28) | (6,13,-1) | n², 3n² | 5·10⁸ | 38,637 | 17,634 | **21,003** | 176,441,136 | ✓ |
| (-10, 18, 23, 27) | (8,11,1) | — | 10⁹ | 25,944 | 0 | **25,944** | 124,625,694 | ✓ |
| (-15, 28, 33, 40) | (6,1,-1) | n², 2n², 3n², 6n² | 10⁹ | 131,402 | 50,930 | **80,472** | 820,523,160 | ✓ |
| (-16, 29, 36, 45) | (6,5,1) | 2n², 3n² | 10⁹ | 100,564 | 20,308 | **80,256** | 927,211,800 | ✓ |
| (-12, 21, 29, 32) | (6,5,-1) | n², 6n² | 10⁹ | 42,071 | 11,724 | **30,347** | 312,225,420 | ✓ |
| (-11, 16, 36, 37) | (6,13,1) | 2n², 6n² | 10⁹ | 30,928 | 10,180 | **20,748** | 226,988,340 | ✓ |
| (-16, 32, 33, 41) | (6,17,1,1) | 3n², 6n², 9n⁴, 36n⁴ | 10⁹ | 97,533 | 15,756 | **81,777** | 841,440,840 | ✓ |
| (-12, 17, 41, 44) | (6,17,-1) | n², 2n² | 10⁹ | 53,571 | 21,720 | **31,851** | 270,186,456 | ✓ |
| (-15, 24, 41, 44) | (6,17,-1) | n², 2n² | 10⁹ | 101,826 | 21,720 | **80,106** | 803,343,900 | ✓ |
| (-13, 23, 30, 38) | (8,11,-1) | 2n², 3n², 6n² | 10⁹ | 98,105 | 26,764 | **71,341** | 598,107,510 | ✓ |

- **42 / 42** packings of Tables A and B: the sporadic sets equal Rickards' data files element by element up to N (10⁸ for all, 10⁹ for 9, 5·10⁸ for the coin packing). 121,720,041,352 circles in total.
- **24** table rows have their largest sporadic value below our N, and their |S_A(N)| and maximum are reproduced exactly. The other 18 have values beyond our bound.
- Types (x, k, χ₂, χ₄) agree with the tables for all 42. Every admissible member of all 96 families is missing, and every other candidate family u·n², u·n⁴ has members that do appear.
- **Fuchs–Sanden 2011**: the 1,862 "exceptions" of the coin packing in [4·10⁸, 5·10⁸) are reproduced class by class, and **all of them are n² or 3n²**. The class-12 variance is printed as 24.35, but the data gives 40.05 (24.35 is that class's predicted mean).
- Smaller items: one "N/max" value in Table A is truncated (15.75 for 15.757). Remark 6.1, Theorem 1.6, Fuchs–Sanden's c = 0.402, the Wikipedia root-quadruple table and OEIS A045864, A189226 and A189227 all match.
- `runs/verify.json`: 19 of 22 checks agree, 2 are the two printed slips above, and 1 is only partly covered (Fuchs–Sanden's "every admissible x in (10⁶, 5·10⁸) appears" for (−1, 2, 2, 3), which is checked only to 10⁸).

## How it works

**Walking the packing.** A packing is a ternary tree of curved triangles ("interstices"). The interstice bounded by circles x, y, z, with w on the other side of them, holds the circle v = 2(x + y + z) − w. That circle splits it into three smaller interstices (x, y, v | z), (x, z, v | y) and (y, z, v | x). Curvatures strictly increase down the tree, so a branch stops at the first v > N. Each circle is visited exactly once, so the walk also gives exact multiplicities. The strip packing (0, 0, 1, 1) is periodic, so it is walked over one period: one unit circle and the two (0, 1, 1) gaps next to it.

**Marking.** Only the 6 or 8 admissible residues mod 24 can occur, so the bitset stores just those: index = ⌊v/24⌋·|R| + rank(v mod 24). For 10⁹ with 6 classes that is 250 M bits, or 31 MB. The main thread walks the tree down to curvature N/3000 and hands the remaining interstices (10⁴–10⁵ of them) to 11 worker threads through a shared counter. Each worker does a plain read before `Atomics.or`, so the many repeat visits to a curvature never write. The scan then lists every admissible v ≤ N whose bit is still 0.

**Classifying.** The type of a packing is (number of residues, smallest residue prime to 24, χ₂, χ₄). χ₂ is computed from Definition 4.3 of the paper as a Kronecker symbol over a pair of tangent circles with coprime curvatures n and b, using ρ = n + b. χ₄ is not computed. It only decides between two rows of Theorem 2.4 for types (6, 1, 1) and (6, 17, 1), and is read off the data: whether the admissible n⁴ and 4n⁴ are all missing. Theorem 2.4 then gives the families u·n² and u·n⁴. Everything missing outside those families is sporadic.

## Run it

```sh
npm install
npm test                                        # 10 tests
node tools/census.mts 100000000 runs/quads-1e8.txt
node tools/census.mts 1000000000 runs/quads-1e9.txt
node tools/census.mts 500000000 -11,21,24,28 --window 400000000 500000000
node tools/verify.mts                           # needs ref/full/ (see below)
npm run dev
```

`tools/verify.mts` compares with Rickards' data files. Download them into `ref/full/` as JSON with the small script in `tools/fetch-rickards.sh`. They are 450 MB and are not committed.

## Data

- `runs/census/*.json`: one file per packing and bound (type, families, counts, number and largest of the sporadic set, the first 300 sporadic and the first 12,000 missing curvatures).
- `runs/full/` (not committed, 51 MB): the full sporadic set of each run, one value per line, written by the census and read by `tools/verify.mts`.
- `runs/verify.json`: every check with its result. `runs/page.json` is the slice the page loads.
- `ref/`: the Wikipedia page source, OEIS entries and b-files (A045864, A189226, A189227, A052483).

## License

MIT. © 2026 SEN LLC

<!-- sen-publish:links -->
## Links

- 🌐 Demo: https://sen.ltd/portfolio/apollonian-gasket/
- 📝 記事: https://qiita.com/sen-ltd/items/4e687eb1a66fb7256364
<!-- /sen-publish:links -->
