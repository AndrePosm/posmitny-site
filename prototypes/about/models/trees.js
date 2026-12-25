// Stockholm study: trees. Each one is 1 m tall with its foot at the origin and is drawn as an instance.
// How a tree grows: leaf clusters are scattered through an uneven crown, limbs are led to groups of clusters,
// branches to single clusters, twigs to single leaves. The three levels of detail share one skeleton, so they share one outline.
{
const ST = window.ST, S = ST.style, T = Math.PI * 2;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], sub = (a, b) => add(a, b, -1), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ball = (r) => { const y = r() * 2 - 1, a = r() * T, q = Math.sqrt(1 - y * y); return [q * Math.cos(a), y, q * Math.sin(a)]; };
const bez = (a, b, c, t) => mix(mix(a, b, t), mix(b, c, t), t);

// ---------- a list of parts, written into the kit at the end, scaled to be exactly 1 m tall ----------
const swayAt = (p) => cl(p[1] * p[1] * .45 + Math.hypot(p[0], p[2]) * 1.3 * cl(p[1] * 3));
class Parts {
  constructor() { this.l = []; this.top = 0; }
  up(...p) { for (const q of p) if (q[1] > this.top) this.top = q[1]; }
  // a round stem through points, thinner towards the end
  tube(P, R, sides, st, ao = [1, 1]) { this.up(...P); this.l.push((k) => { let old = null; P.forEach((p, i) => { const d = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])), u = unit(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), w = cross(d, u), ring = [], a = ao[0] + (ao[1] - ao[0]) * i / (P.length - 1); k.sway = swayAt(p); for (let j = 0; j <= sides; j++) { const g = j / sides * T, n = add([u[0] * Math.cos(g), u[1] * Math.cos(g), u[2] * Math.cos(g)], w, Math.sin(g)); ring.push(k.v(add(p, n, R[i]), n, j, i, st, 7, 0, 0, a)); } if (old) for (let j = 0; j < sides; j++) k.idx.push(old[j], old[j + 1], ring[j + 1], old[j], ring[j + 1], ring[j]); old = ring; }); }); }
  // a twig: one long thin triangle, or a flat strip when it ends with a width
  twig(a, b, w, st, side, w1 = 0) { this.up(b); this.l.push((k) => { const d = unit(sub(b, a)), s = unit(cross(d, side)), n = unit(add(cross(s, d), [0, .5, 0])); k.sway = swayAt(a); const i = k.v(add(a, s, -w), n, 0, 0, st, 7, 0, 0, .8), j = k.v(add(a, s, w), n, 1, 0, st, 7, 0, 0, .8); k.sway = swayAt(b); const e = k.v(add(b, s, w1), n, 0, 1, st, 7, 0, 0, .9); k.idx.push(i, j, e); if (w1) k.idx.push(i, e, k.v(add(b, s, -w1), n, 0, 1, st, 7, 0, 0, .9)); }); }
  // a leaf spray: one uneven triangle round p, longest along d. n is the light normal, not the true one. It is wound so that the engine never turns that normal round
  leaf(p, d, face, l, w, st, n, ao, seed, skew = 0) { d = unit(d); let s = cross(d, face); if (len(s) < .05) s = cross(d, [face[1], face[2], face[0] + .3]); s = unit(s); const a = add(add(p, d, -l * (.36 + skew * .3)), s, w), b = add(add(p, d, -l * (.36 - skew * .3)), s, -w), c = add(add(p, d, l * .64), s, w * skew), flip = dot(cross(s, d), n) < 0; this.up(a, b, c); this.l.push((k) => { k.sway = cl(swayAt(p) + .2); const o = { n, ao: flip ? [ao * .85, ao * .85, ao] : [ao * .85, ao, ao * .85], seed }; flip ? k.tri(b, a, c, st, o) : k.tri(b, c, a, st, o); }); }
  write(k) { const e = k.edge, w = k.sway; k.edge = 0; k.at(0, 0, 0, 0, () => this.l.forEach((f) => f(k)), 1 / this.top); k.edge = e; k.sway = w; }
}

// ---------- broad-leaved trees, and the pine ----------
const broad = (o) => (k, lod) => {
  const q = new Parts(), r = ST.random(o.seed), st = o.styles(), L = o.limbs, h = o.y1 - o.y0;
  const p1 = r() * T, p2 = r() * T, p3 = r() * T, lump = (a, t) => 1 + o.lump * (Math.sin(a * 2 + p1 + t * 2.5) * .6 + Math.sin(a * 3 + p2 - t * 5) * .5 + Math.sin(a + p3 + t * 9) * .45);
  const trunk = (y) => { const b = o.bend * cl(y / o.y1); return [Math.sin(y * 5 + p1) * b - Math.sin(p1) * b, y, Math.cos(y * 4 + p2) * b - Math.cos(p2) * b]; };
  // where the leaf clusters hang
  const C = []; for (let i = 0; i < o.n; i++) { let best = null, far = -1; for (let j = 0; j < 12; j++) { const t = r(), a = r() * T, R = o.env(t) * lump(a, t) * (o.hollow + (1 - o.hollow) * Math.sqrt(r())), c = trunk(o.y0 + t * h), p = [c[0] + Math.cos(a) * R, c[1], c[2] + Math.sin(a) * R]; let m = r() * .05 + (r() < o.env(t) / o.wide ? .1 : 0); let e = 9; for (const v of C) e = Math.min(e, Math.hypot(v.p[0] - p[0], (v.p[1] - p[1]) * (o.flat || 1), v.p[2] - p[2])); m += Math.min(e, .5); if (m > far) { far = m; best = { p, t, s: .75 + r() * .5 }; } } C.push(best); }
  // group them: one limb for each group
  let G = Array.from({ length: L }, (_, i) => C[Math.floor((i + .5) / L * o.n)].p); for (let g = 0; g < 7; g++) { const sum = G.map(() => [0, 0, 0, 0]); for (const c of C) { let m = 9; G.forEach((v, i) => { const d = len(sub(v, c.p)); if (d < m) { m = d; c.g = i; } }); sum[c.g] = [...add(sum[c.g], c.p), sum[c.g][3] + 1]; } G = G.map((v, i) => sum[i][3] ? [sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] : v); }
  const top = o.stem ? o.fork + (o.y1 - o.fork) * o.stem : 0, rad = (y) => o.r * (1 - .86 * cl(y / (top || 1)) ** .8) * (1 + .5 * Math.exp(-y * 28));
  if (o.stem) { const m = [5, 3, 1][lod], P = [0], split = o.split || 0; for (let i = 1; i <= m; i++) P.push(top * i / m); if (!lod) P.splice(1, 0, .035); const sides = [6, 4, 3][lod];
    const put = (l, s) => q.tube(l.map(trunk), l.map(rad), sides, s, [1, .75]); if (split) { put([...P.filter((y) => y < split - .03), split], st.bark); put([split, ...P.filter((y) => y > split + .03)], st.bark2); } else put(P, st.bark); if (o.marks) o.marks(q, r, trunk, rad, lod, st, top); }
  const limb = G.map((g) => { const c = Math.hypot(g[0], g[2]), y = o.stem ? cl(g[1] - c * o.rise - .04, o.fork, top * .985) : 0, a = o.stem ? trunk(y) : [g[0] * .12, 0, g[2] * .12], e = mix(a, g, .82), b = [a[0] + (e[0] - a[0]) * o.arch[0], a[1] + (e[1] - a[1]) * o.arch[1], a[2] + (e[2] - a[2]) * o.arch[0]], R = o.stem ? rad(y) * .74 : o.r * .6; return { a, b, e, R, at: (t) => bez(a, b, e, t) }; });
  for (const b of limb) { if (lod === 2) q.twig(b.a, b.e, b.R, st.limb, [.3, .2, 1], b.R * .5); else { const T0 = lod ? [0, .55, 1] : [0, .3, .65, 1]; q.tube(T0.map(b.at), T0.map((t) => b.R * (1 - t * .72)), 3, st.limb, [.7, .9]); } }
  C.forEach((c, i) => {
    const b = limb[c.g], z = ST.random(o.seed * 131 + i * 17), dir = unit(sub(c.p, [0, o.y0 + h * .35, 0]));
    let s = 1, m = 9; for (let t = .3; t <= 1.001; t += .1) { const d = len(sub(b.at(t), c.p)) + (b.at(t)[1] > c.p[1] + .02 ? .08 : 0); if (d < m) { m = d; s = t; } }
    const a = b.at(s), R = b.R * (1 - s * .72) * .7, mid = add(mix(a, c.p, .55), [(z() - .5) * .3, .12 + z() * .15, (z() - .5) * .3], m), at = (t) => bez(a, mid, c.p, t), side = ball(z);
    if (!lod) { q.twig(a, at(.5), R, st.limb, side, R * .6); q.twig(at(.46), c.p, R * .7 + .0004, st.twig, side); } else if (lod === 1) q.twig(a, c.p, R * 1.1 + .001, st.twig, side); else q.twig(a, c.p, Math.max(R * 1.3, .0028), st.twig, side);
    // one tone for a whole cluster, so that the crown reads as masses of light and shade and not as confetti; the seeds still fall evenly
    const leaf = st.leaf[z() < .6 ? 0 : 1], tone = z() * .7;
    // twigs and leaves. A cluster is a squashed ball, or a hanging tassel for the birch
    const nt = [o.twigs, 2, 0][lod], ends = [], rho = o.rho.map((v) => v * c.s); for (let j = 0; j < o.twigs; j++) { const v = ball(z), w = unit(add(v, dir, .55)); ends.push(add(c.p, [w[0] * rho[0], w[1] * rho[1] - (o.hang || 0) * z(), w[2] * rho[0]], .6 + z() * .5)); } ends.slice(0, nt).forEach((e, j) => q.twig(j % 3 === 2 ? b.at(cl(s + .15 - z() * .35, .2, 1)) : at(.1 + .8 * (j + z()) / nt), e, R * [.42, .8][lod] + [.0013, .002][lod], st.twig, ball(z)));
    const nl = Math.max(1, Math.round(o.leaves[lod] * (lod < 2 ? c.s ** 2 : 1))), size = o.size * Math.sqrt(o.leaves[0] / o.leaves[lod]) * [1, .95, .88][lod];
    for (let j = 0; j < nl; j++) {
      const v = ball(z), e = ends[(j * (lod === 2 ? 3 : 1)) % o.twigs], u = lod === 2 ? .45 : .25 + z() * .85, p = add(mix(at(.75), e, u), [v[0] * rho[0], v[1] * rho[1], v[2] * rho[0]], [.5, .45, .3][lod]), loc = unit(sub(p, add(c.p, [0, -rho[1] * .5, 0]))), n = unit(add(add(add(dir, loc, o.needle ? 1.1 : .5), ball(z), .08), [0, o.lift ?? .15, 0])), l = size * (.7 + z() * .6) * (lod === 2 ? 1 : 1.34 - .68 * u); // big sprays inside, small ones on the outline
      const depth = Math.hypot(p[0], p[2]) / (o.env(cl((p[1] - o.y0) / h)) + .02), ao = cl(.34 + depth * .42 + loc[1] * .22 + cl((p[1] - o.y0) / h) * .15, .22, 1);
      const d = o.needle ? unit(add(add(loc, [0, [.6, .4, .1][lod], 0]), ball(z), .6)) : unit(add(add(ball(z), loc, .4), [0, -(o.weep || 0), 0])), face = o.needle ? unit(add([0, lod, 0], ball(z))) : unit(add(n, ball(z), .8));
      q.leaf(p, d, face, l, l * o.aspect * (o.needle ? [.78, 1, 1.25][lod] : 1) * (.7 + z() * .6), leaf, n, ao, Math.floor((Math.floor(z() * 13) + tone + z() * .3) / 13.7 * 65535), z() - .5);
    }
  });
  q.write(k);
};

// ---------- the spruce: whorls of drooping boughs round one straight stem ----------
const spruce = (k, lod) => {
  const q = new Parts(), r = ST.random(41), bark = S('tr-spruce-bark', { color: '#4b3a2e', rough: .95, snow: .3 }), A = S('tr-spruce', { color: '#293a24', rough: .92, snow: .9 }), B = S('tr-spruce-tip', { color: '#3a5030', rough: .92, snow: .9 });
  q.tube(lod === 2 ? [[0, 0, 0], [0, .9, 0]] : [[0, 0, 0], [0, .04, 0], [.004, .5, 0], [0, .97, 0]], lod === 2 ? [.017, .003] : [.019, .014, .009, .002], [6, 4, 3][lod], bark, [.7, .7]);
  const W = [20, 13, 10][lod], M = [[8, 4], [6, 4], [5, 3]][lod], off = r() * T, wob = (a, y) => 1 + .14 * Math.sin(a * 2 + y * 9 + off) + .12 * Math.sin(a * 3 - y * 17);
  for (let w = 0; w < W; w++) {
    const u = w / (W - 1), y = .075 + .87 * u ** .92, n = Math.round(M[0] + (M[1] - M[0]) * u), R = .168 * (1 - u) ** .74 + .016;
    for (let j = 0; j < n; j++) {
      const a = (j + (w % 2) * .5 + (r() - .5) * .5) / n * T + w * .37, L = R * wob(a, y) * (.78 + r() * .38), dx = Math.cos(a), dz = Math.sin(a), drop = Math.max((.66 - .5 * u) * L + .012, .87 / W * [1.2, 1.25, 1.35][lod]), s = [-dz, 0, dx], root = [0, y + (r() - .5) * .014, 0], mid = [dx * L * .55, root[1] - drop * .75, dz * L * .55], tip = [dx * L, root[1] - drop, dz * L], wd = Math.max(.012, L * [.36, .56, .8][lod]) * (.8 + r() * .4), sag = wd * .7 + .1 / W, sd = Math.floor(r() * 65535), tilt = r() < [.15, .35, .4][lod] ? .1 : .72, up = unit([dx * .62, tilt, dz * .62]), ao = .5 + .3 * u;
      // the bough is a roof: a ridge with two needle curtains
      const hang = (c, e, g) => [mid[0] + s[0] * e - dx * L * g, mid[1] - sag * c, mid[2] + s[2] * e - dz * L * g], sl = hang(1, wd, .05), sr = hang(1, -wd, .05), nl = unit(add(up, s, .55)), nr = unit(add(up, s, -.55)), st = r() < .3 ? B : A;
      q.up(root, tip); q.l.push((k) => { k.sway = cl(swayAt(tip) * .8); const tri = (a, b, c, n, o) => { const f = cross(sub(b, a), sub(c, a)); dot(f, n) > 0 ? k.tri(a, c, b, st, { n, ao: [o[0], o[2], o[1]], seed: sd }) : k.tri(a, b, c, st, { n, ao: o, seed: sd }); }; const e = [ao * .45, ao * .8, 1]; if (lod === 2) { tri(root, sl, tip, nl, e); tri(root, sr, tip, nr, e); } else { tri(root, sl, mid, nl, e); tri(mid, sl, tip, nl, e); tri(root, mid, sr, nr, [e[0], .9, e[1]]); tri(mid, sr, tip, nr, e); } });
      // side sprays break the outline
      const sp = lod === 0 ? (u < .85 ? 7 : 4) : lod === 1 ? (u < .7 ? 2 : 1) : 0; for (let i = 0; i < sp; i++) { const t = .35 + .6 * (i + r()) / sp, g = i % 2 ? 1 : -1, p = t < .55 ? mix(root, mid, t / .55) : mix(mid, tip, (t - .55) / .45), d = unit(add(add([dx, -.55 + .3 * u, dz], s, g * (.9 + r() * .4)), ball(r), .2)); q.leaf(p, d, up, L * (.42 + r() * .2) * (lod ? 1.3 : 1), L * .075 * (lod ? 1.9 : 1) + .003, r() < .5 ? A : B, unit(add(add([dx, r() < .35 ? .8 : .12, dz], s, g * .5), ball(r), .15)), .5 + .4 * t, Math.floor(r() * 65535), 0); }
    }
  }
  q.leaf([0, .95, 0], [0, 1, 0], [0, 0, 1], .1, .006, A, unit([.3, .6, .7]), 1, 9); q.leaf([0, .95, 0], [0, 1, 0], [1, 0, 0], .1, .006, A, unit([.7, .6, -.3]), 1, 9); q.write(k);
};

// Birch bark: dark lenses round the stem and a black patch under every few branches
const birchMarks = (q, r, trunk, rad, lod, st, top) => { if (lod === 2) return; for (let i = 0; i < [46, 14][lod]; i++) { const y = .012 + (r() ** 1.35) * top * .86, a = r() * T, w = .35 + r() * .75, h = (r() < .22 ? .010 : .0035) * (lod ? 1.7 : 1) * (.7 + r() * .7) * (y < .07 ? 2 : 1), p = (g, e) => { const c = trunk(y + e), R = rad(y + e) * 1.05 + .0004; return [c[0] + Math.cos(g) * R, y + e, c[2] + Math.sin(g) * R]; }, A = [p(a - w, 0), p(a, h), p(a + w, h * .3), p(a, -h)], n = [Math.cos(a), 0, Math.sin(a)]; q.l.push((k) => { k.sway = swayAt(A[0]); k.quad(A[0], A[1], A[2], A[3], st.mark, { n, seed: 7 }); }); } };

// Leaf colours: two styles a species, in summer and in October. The scene can tint the rows ST.styles[id][0..2] (linear rgb)
const LEAF = { linden: ['#475c30', '#526836', '#a87a2a', '#a45f30'], birch: ['#586b38', '#667a43', '#bb9537', '#a87c2e'], poplar: ['#4a6033', '#566c3b', '#b08a35', '#92702d'], bush: ['#43562e', '#4f6335', '#873a29', '#a0532e'] };
const leaves = (n) => [S(`tr-${n}-a`, { kind: 'leaf', color: LEAF[n][0] }), S(`tr-${n}-b`, { kind: 'leaf', color: LEAF[n][1] })];
ST.leafStyles = []; ST.leafAutumn = {}; for (const n in LEAF) leaves(n).forEach((id, i) => { ST.leafStyles.push(id); ST.leafAutumn[id] = LEAF[n][2 + i]; });

const egg = (w, low, p = .5) => (t) => w * Math.pow(Math.max(0, t < low ? 1 - ((low - t) / low) ** 2 * .72 : 1 - ((t - low) / (1 - low)) ** 2), p);
Object.assign(ST.trees, {
  linden: broad({ seed: 12, y0: .24, y1: .97, wide: .33, env: egg(.33, .36), lump: .17, hollow: .3, n: 41, limbs: 8, fork: .2, stem: .56, r: .021, bend: .012, rise: .75, arch: [.42, .55], twigs: 7, rho: [.085, .068], leaves: [29, 13, 8], size: .058, aspect: .33, styles: () => ({ bark: S('tr-linden-bark', { color: '#57493c', rough: .95 }), limb: S('tr-linden-limb', { color: '#4b3f35', rough: .95, snow: .6 }), twig: S('tr-linden-twig', { color: '#43352c', rough: .95, snow: .25 }), leaf: leaves('linden') }) }),
  birch: broad({ seed: 27, y0: .27, y1: .95, wide: .2, env: egg(.205, .36, .62), lump: .22, hollow: .25, n: 40, limbs: 8, fork: .25, stem: .82, r: .0125, bend: .014, rise: 1.5, arch: [.35, .72], twigs: 7, rho: [.05, .06], hang: .075, weep: .8, leaves: [27, 13, 8], size: .042, aspect: .25, marks: birchMarks, styles: () => ({ bark: S('tr-birch-bark', { color: '#cfcabf', rough: .85 }), mark: S('tr-birch-mark', { color: '#2b2624', rough: .95 }), limb: S('tr-birch-limb', { color: '#8d8378', rough: .9, snow: .6 }), twig: S('tr-birch-twig', { color: '#4a3732', rough: .95, snow: .25 }), leaf: leaves('birch') }) }),
  poplar: broad({ seed: 8, y0: .1, y1: .97, wide: .115, env: egg(.115, .34, .6), lump: .18, hollow: .3, n: 46, limbs: 9, fork: .07, stem: .84, r: .0135, bend: .006, rise: 2.6, arch: [.6, .35], twigs: 7, rho: [.036, .07], leaves: [23, 11, 7], size: .043, aspect: .27, weep: -.7, styles: () => ({ bark: S('tr-poplar-bark', { color: '#5d5549', rough: .95 }), limb: S('tr-poplar-limb', { color: '#554b40', rough: .95, snow: .6 }), twig: S('tr-poplar-twig', { color: '#4b4036', rough: .95, snow: .25 }), leaf: leaves('poplar') }) }),
  bush: broad({ seed: 33, y0: .1, y1: .92, wide: .5, env: egg(.5, .32), lump: .2, hollow: .25, n: 34, limbs: 7, fork: 0, stem: 0, r: .02, bend: 0, rise: 0, arch: [.35, .6], twigs: 7, rho: [.15, .13], leaves: [34, 13, 8], size: .096, aspect: .31, styles: () => ({ bark: S('tr-bush-bark', { color: '#55463a', rough: .95 }), limb: S('tr-bush-bark'), twig: S('tr-bush-twig', { color: '#4a332b', rough: .95, snow: .25 }), leaf: leaves('bush') }) }),
  // Scots pine: bare orange stem, a flat broken crown of needle cushions in the upper half
  pine: broad({ seed: 19, y0: .5, y1: .96, wide: .25, env: (t) => .26 * Math.sqrt(Math.max(0, 1 - ((t - .45) / .62) ** 2)), lump: .34, hollow: .35, flat: 1.9, n: 30, limbs: 8, fork: .42, stem: .8, split: .36, r: .0195, bend: .035, rise: .25, arch: [.55, .35], twigs: 5, rho: [.082, .03], lift: .12, needle: 1, leaves: [40, 16, 9], size: .056, aspect: .15, styles: () => ({ bark: S('tr-pine-bark', { color: '#65503f', rough: .95 }), bark2: S('tr-pine-upper', { color: '#a5623a', rough: .85 }), limb: S('tr-pine-limb', { color: '#91583a', rough: .9, snow: .6 }), twig: S('tr-pine-twig', { color: '#5e4433', rough: .95, snow: .25 }), leaf: [S('tr-pine-a', { color: '#36472b', rough: .92, snow: .9 }), S('tr-pine-b', { color: '#475a36', rough: .92, snow: .8 })] }) }),
  spruce,
});
}
