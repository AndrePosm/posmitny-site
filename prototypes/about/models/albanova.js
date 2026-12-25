// AlbaNova University Center: the long curved physics building, its observatory tower, and the hill it stands on.
// The hill meets the water at z = 0, the terrace of the building is at y = 16. The ground from x 95 to 260 stays flat and empty at y = 3.
{
const ST = window.ST, { sin, cos, abs, min, max, round, ceil, floor, PI, hypot } = Math;
const ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
// smooth value noise, about -1..1
const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, z) => { const i = floor(x), j = floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };
// a smooth curve through [d, y] points
const curve = (t) => (d) => { if (d <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (d < t[i][0]) { const [a, y] = t[i - 1], [b, w] = t[i], m = (j) => j < 1 || j > t.length - 2 ? 0 : (t[j + 1][1] - t[j - 1][1]) / (t[j + 1][0] - t[j - 1][0]), h = b - a, u = (d - a) / h, u2 = u * u, u3 = u2 * u; return y * (2 * u3 - 3 * u2 + 1) + m(i - 1) * h * (u3 - 2 * u2 + u) + w * (3 * u2 - 2 * u3) + m(i) * h * (u3 - u2); } return t[t.length - 1][1]; };

ST.models.albanova = (k) => {
  const S = ST.style, r = ST.random(71), Y = 16;
  // ----- materials -----
  const white = S('an-white', { color: '#b4ada1', tex: 'stucco', rough: .85, snow: .8 }), coping = S('an-coping', { color: '#a9acab', rough: .45, metal: .3 });
  const steel = S('an-steel', { color: '#1b1f22', rough: .5, metal: .3, snow: .5 }), frame = S('an-frame', { color: '#121517', rough: .5, snow: .4 }), dark = S('an-dark', { color: '#0c0e10', rough: .8, snow: 0 });
  const G = { kind: 'glass', color: '#121517', trim: '#121517', frame: '#121517', base: 0, sill: 0, surround: 0, band: 0, snow: 0 };
  // tall panes: the whole pane counts as a ground floor, which keeps the paper stars of December out of the curtain wall
  const tall = (w, h) => ({ bay: w, floor: h, win: [w, h], base: h + .45 }), LOW = .25;
  const ribbon = S('an-ribbon', { ...G, bay: 1.15, floor: 1.6, win: [1.15, 1.6], recess: .05, lit: .5, warm: .9 }), slot = S('an-slot', { ...G, bay: 1.8, floor: .6, win: [1.8, .6], recess: .04, lit: .4 });
  const curtain = S('an-curtain', { ...G, ...tall(1.25, 3.25), recess: .05, lit: .31, warm: .8 }), big = S('an-big', { ...G, ...tall(2.2, 4.3), recess: .06, lit: 1, warm: .8 }), link = S('an-link', { ...G, ...tall(1.3, 3.7), recess: .05, lit: .5 }), shed = S('an-shed', { ...G, ...tall(1.3, 3.4), recess: .03, lit: .3, warm: .5, snow: .3 });
  const plinth = S('an-plinth', { kind: 'facade', color: '#aea79b', tex: 'stucco', bay: 4.3, floor: 3, base: 0, win: [1.25, 1.2], sill: 1.15, recess: .2, frame: '#121517', panes: 1, surround: 0, band: 0, lit: .45 }), rear = S('an-rear', { kind: 'facade', color: '#aea79b', tex: 'stucco', bay: 4.3, floor: 3.7, base: 3, win: [3.9, 1.5], sill: 1.1, recess: .15, frame: '#121517', panes: 3, surround: 0, band: 0, lit: .45 });
  const blind = S('an-blind', { color: '#71857f', rough: .4, snow: 0 }), blindLit = S('an-blind-lit', { kind: 'glow', color: '#84958e', light: '#ffbd7a', power: 2.3, snow: 0 }), blindCool = S('an-blind-cool', { kind: 'glow', color: '#788d88', light: '#d8dfda', power: 1.5, snow: 0 });
  const roof = S('an-roof', { color: '#3d4144', rough: .9 }), vent = S('an-vent', { color: '#a5a59f', rough: .6 }), dish = S('an-dish', { color: '#b3b1ab', rough: .5, snow: .3 });
  const silver = S('an-silver', { color: '#868f95', rough: .36, metal: .8, snow: .35 }), rib = S('an-rib', { color: '#949ca1', rough: .35, metal: .7, snow: .2 }), slat = S('an-slat', { color: '#667277', rough: .4, metal: .4, snow: .3 });
  const concrete = S('an-concrete', { color: '#9c978c', rough: .9, tex: 'stucco' }), granite = S('an-granite', { color: '#7d7871', tex: 'blocks', rough: .85 }), step = S('an-step', { color: '#8d877e', rough: .85, tex: 'stucco' }), pave = S('an-pave', { kind: 'paving', color: '#8a857b', rough: .9 }), gravel = S('an-gravel', { color: '#988b76', rough: .95, tex: 'stucco' });
  const rock = S('an-rock', { kind: 'rock', color: '#6d6862', trim: '#4c5134', rough: .85 }), lawn = S('an-lawn', { kind: 'grass', color: '#4a5a2c', trim: '#565f30', rough: .95 }), lawn2 = S('an-lawn2', { kind: 'grass', color: '#4d5c2d', trim: '#5a6031', rough: .95 }), wood = S('an-wood', { kind: 'grass', color: '#454627', trim: '#5f4d2b', rough: .95 }), meadow = S('an-meadow', { kind: 'grass', color: '#55602f', trim: '#696638', rough: .95 });
  const plank = S('an-plank', { color: '#80705c', tex: 'boards', rough: .85 }), pile = S('an-pile', { color: '#4d4238', rough: .9, tex: 'stucco' });

  // ----- the ground -----
  const shore = (x) => mix(1.6 * noise(x * .021, 3.3) * 2 + 1.1 * noise(x * .09, 8.1), -.5, ss(84, 98, x) * (1 - ss(256, 276, x)));
  const hill = curve([[-14, -5], [-3, -2.8], [0, -.5], [1.6, 1.7], [4, 3.5], [8, 5], [13, 6.6], [22, 9.4], [36, 14.3], [43, 16], [84, 16], [92, 18.5], [110, 27], [135, 35], [165, 40], [205, 45], [250, 50], [300, 54]]);
  const lot = curve([[-14, -5], [-3, -2.6], [0, -.3], [2.5, 1.6], [6.5, 3], [111, 3], [119, 5], [140, 17], [170, 31], [205, 42], [250, 49], [300, 54]]);
  const LX = (x) => ss(80, 94, x) * (1 - ss(261, 312, x)), JX = -24; // JX: the line of the jetty and its steps
  const raw = (x, z) => { const d = shore(x) - z, L = LX(x), flat = d > 40 && d < 88 && x > -136 && x < 86 ? 0 : 1; let y = mix(hill(d), lot(d), L);
    const wild = (ss(0, 3, d) * (1 - ss(28, 42, d)) * (1 - .75 * ss(12, 24, d) * ss(-66, -52, x)) * 1 + ss(90, 104, d) * 1.3 + (x < -136 ? 1 : 0) * .8) * flat * (1 - L * (d < 122 ? 1 : 0));
    y += wild * (1.15 * noise(x * .085, z * .085) + .75 * noise(x * .21 + 9, z * .21)) + (1 - L) * ss(-134, -165, x) * ss(20, 50, d) * (1 - ss(95, 130, d)) * 5;
    return y; };
  const lowRock = (x, z) => { const d = shore(x) - z; return d > -4 && d < 9 ? (1.35 * ss(-.15, .55, noise(x * .1, z * .16 + 5)) + .55 * ss(-.2, .5, noise(x * .27, z * .4)) - .3) * ss(-4, 1, d) * (1 - ss(5, 9, d)) * ss(4, 15, abs(x - JX)) * (1 - LX(x)) : 0; };
  // level pads for the houses on the hill: x, z, half width, half depth
  const inst = [[-66, -142, 48, 14, 2], [-178, -132, 32, 12, 1], [-134, -120, 19, 11, 1], [-22, -121, 17, 11, 1], [24, -133, 22, 11, 1], [58, -147, 27, 12, 1], [47, -112, 19, 10, 1], [103, -166, 40, 14, 2], [-128, -165, 26, 12, 2], [170, -172, 34, 13, 1], [6, -164, 24, 11, 1]], pads = inst.map(([x, z, w, d]) => [x, z, w / 2, d / 2, raw(x, z + d * .3)]);
  for (let i = 0; i < 14; i++) pads.push([-222 + i * 35 + [0, 0, -2, 2, 0, 3, -1, -1.5, 5, 4, 3, 6, 5, 9][i], -219 + 6 * sin(i * 1.7), 18, 9, 45 + 2.2 * sin(i * .9)]);
  const height = (x, z) => { let y = raw(x, z) + lowRock(x, z); for (const [a, b, w, d, h] of pads) { const q = max(abs(x - a) - w, abs(z - b) - d); if (q < 8) y = mix(h, y, ss(1.5, 8, q)); } const d = shore(x) - z, j = abs(x - JX); if (j < 7 && d < 16 && z < 4) y = mix(min(y, stairY(z) - .45), y, max(ss(2.6, 6.5, j), ss(11, 16, d))); return y; };
  const stairY = (z) => mix(1.05, 5.6, min(1, max(0, (-1 - z) / 9.2)));
  // a grid that is fine by the water and coarse up the hill
  const zs = [8, 5.5, 4, 2.8, 1.8, .9, 0, -.9, -1.8, -2.8, -3.9, -5, -6.2, -7.4, -8.7, -10, -11.4, -13, -14.7, -16.5, -20, -23.5, -27, -31, -35, -39, -43, -48, -58, -70, -80, -85, -90, -95, -100, -105, -110, -115, -120, -126, -132, -138, -144, -151, -158, -166, -175, -185, -196, -208, -222, -240, -262, -290];
  const xs = []; for (let x = -330; x <= 385; x += x < -150 || x >= 268 ? 7 : x >= 100 && x < 254 ? 7 : 2.5) xs.push(x);
  // the rows follow the shore line, so rock and grass meet along the grid and not across it
  const nx = xs.length - 1, nz = zs.length - 1, sh = xs.map(shore), Z = zs.map((z) => sh.map((o) => z + o * (1 - ss(-18, -42, z)))), H = Z.map((l) => l.map((z, i) => height(xs[i], z)));
  const nrm = (i, j) => { const i0 = max(0, i - 1), i1 = min(nx, i + 1), j0 = max(0, j - 1), j1 = min(nz, j + 1), a = -(H[j][i1] - H[j][i0]) / (xs[i1] - xs[i0]), b = -(H[j1][i] - H[j0][i]) / (Z[j1][i] - Z[j0][i]), l = hypot(a, 1, b); return [a / l, 1 / l, b / l]; };
  const gy = (x, z) => { let i = 0, j = 0; while (i < nx - 1 && xs[i + 1] < x) i++; const u = min(1, max(0, (x - xs[i]) / (xs[i + 1] - xs[i]))), row = (q) => mix(Z[q][i], Z[q][i + 1], u); while (j < nz - 1 && row(j + 1) > z) j++; const v = min(1, max(0, (z - row(j)) / (row(j + 1) - row(j)))), a = H[j][i], b = H[j][i + 1], c = H[j + 1][i + 1], d = H[j + 1][i]; return u > v ? a + (b - a) * u + (c - b) * v : a + (d - a) * v + (c - d) * u; };
  const ground = (x, y, z, slope) => { const d = shore(x) - z, n = noise(x * .11, z * .11) * 3.4 + noise(x * .37, z * .37) * 1.3, L = LX(x); if (d < 7.5 + n * (1 - L) - L * 1.5 || (slope > .20 && d < 45) || slope > .33 || (L > .02 && L < .98 && x < 100 && d < 112 && slope > .07)) return rock; if (L > .4 && d < 118) return meadow; if (x > -64 + n * 2 && d < 92 && x < 90) return noise(x * .05, z * .08 + 40) > .1 ? lawn2 : lawn; return wood; };
  k.edge = 0;
  for (let c = 0; c < nx; c += 40) for (const [j0, j1] of [[0, 29], [29, nz]]) { k.chunk('an-ground'); for (let j = j0; j < j1; j++) for (let i = c; i < min(nx, c + 40); i++) {
    const A = [xs[i], H[j][i], Z[j][i]], B = [xs[i + 1], H[j][i + 1], Z[j][i + 1]], C = [xs[i + 1], H[j + 1][i + 1], Z[j + 1][i + 1]], D = [xs[i], H[j + 1][i], Z[j + 1][i]]; if (max(A[1], B[1], C[1], D[1]) < -2.6) continue;
    if (zs[j] <= -58 && zs[j + 1] >= -70 && A[0] > -118 && B[0] < 42) continue; // hidden under the building
    const na = nrm(i, j), nb = nrm(i + 1, j), nc = nrm(i + 1, j + 1), nd = nrm(i, j + 1), T = (p, q, s, n) => { const x = (p[0] + q[0] + s[0]) / 3, y = (p[1] + q[1] + s[1]) / 3, z = (p[2] + q[2] + s[2]) / 3; k.tri(p, q, s, ground(x, y, z, 1 - (n[0][1] + n[1][1] + n[2][1]) / 3), { n, seed: 77, uv: [p[0], p[2], q[0], q[2], s[0], s[2]] }); };
    T(A, B, C, [na, nb, nc]); T(A, C, D, [na, nc, nd]); } }
  // stones: lumpy balls, half sunk
  const stone = (x, y, z, a, b, c, turn) => k.at(x, y, z, turn, () => { const n = 9, q = r() * 99, sec = []; for (let i = 0; i <= 4; i++) { const e = -.35 + i / 4 * 1.92, R = max(.02, cos(e)), h = sin(e); sec.push(Array.from({ length: n }, (_, j) => { const g = -j / n * PI * 2, m = 1 + .24 * noise(cos(g) * 1.3 + q, sin(g) * 1.3 + h * 1.2 + q); return [a * R * m * cos(g), b * h * (1 + .15 * noise(q + j, i)), c * R * m * sin(g)]; })); } k.loft(sec, rock, { close: true }); });
  for (let g = 0; g < 4; g++) { k.chunk('an-stones'); for (let i = 0; i < 34; i++) { const x = mix(-300 + g * 95, -205 + g * 95, r()); if (abs(x - JX) < 4.5) continue; const d = -2.2 + 9 * r() * r(), z = shore(x) - d, s = .5 + 1.9 * r() * r(); stone(x, gy(x, z) - .12 * s, z, s * (1 + .7 * r()), s * (.45 + .4 * r()), s, r() * 6); } }
  k.chunk('an-stones-lot'); for (let i = 0; i < 46; i++) { const x = 84 + 270 * r(), d = -1.6 + 5.5 * r(), z = shore(x) - d, s = .45 + 1.1 * r() * r(); stone(x, gy(x, z) - .15 * s, z, s * (1 + .6 * r()), s * (.45 + .3 * r()), s, r() * 6); }
  // outcrops of old rock in the grass
  k.chunk('an-outcrops'); for (const [x, z, s] of [[-52, -30, 2.6], [-47, -28, 1.7], [-4, -20, 2.3], [2, -18.5, 1.5], [33, -19, 2.8], [38, -21, 1.6], [60, -20, 2.4], [-70, -30, 2.2], [-100, -28, 3], [20, -34.5, 1.8], [76, -28, 2.6]]) { stone(x, gy(x, z) - .1 * s, z, s * 1.7, s * .42, s, x); stone(x + s * 1.3, gy(x + s, z) - .1 * s, z + s * .5, s * .7, s * .3, s * .6, z); }
  k.edge = 1;

  // ----- a curved wall: s runs along it from left to right as seen from outside, off is the distance in front of it -----
  const L = 184, R = 440, CX = -38, ZF = -51.5, bent = { step: 6, P: (s, o) => { const a = (s - L / 2) / R; return [CX + (R + o) * sin(a), ZF - R + (R + o) * cos(a)]; }, N: (s) => { const a = (s - L / 2) / R; return [sin(a), 0, cos(a)]; }, A: (s) => (s - L / 2) / R };
  const cuts = (M, a, b) => { const l = [a]; for (let q = (floor(a / M.step + .01) + 1) * M.step; q < b - .01; q += M.step) l.push(q); l.push(b); return l; };
  const face = (M, s0, s1, y0, y1, off, st, o = {}) => { const l = cuts(M, s0, s1), seed = o.seed ?? k.seed(), U = o.U ?? s1 - s0, V = o.V ?? y1 - y0, off1 = o.off1 ?? off, e = k.edge; k.edge = e * .45; for (let i = 0; i < l.length - 1; i++) { const a = M.P(l[i], off), b = M.P(l[i + 1], off), c = M.P(l[i + 1], off1), d = M.P(l[i], off1), f = (y1 - y0) / hypot(y1 - y0, off - off1), g = (off - off1) / hypot(y1 - y0, off - off1), n = [M.N(l[i]), M.N(l[i + 1])].map((q) => [q[0] * f, g, q[2] * f]), t = (s) => (o.u0 ?? 0) + (s - s0) / (s1 - s0) * U; k.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], st, { seed, uv: [t(l[i]), o.v0 ?? 0, t(l[i + 1]), (o.v0 ?? 0) + V], n: [n[0], n[1], n[1], n[0]], ao: o.ao }); } k.edge = e; };
  const flat = (M, s0, s1, o0, o1, y, st, down) => { const l = cuts(M, s0, s1), seed = k.seed(), n = [0, down ? -1 : 1, 0]; for (let i = 0; i < l.length - 1; i++) { const p = (s, o) => { const q = M.P(s, o); return [q[0], y, q[1]]; }, a = p(l[i], o0), b = p(l[i + 1], o0), c = p(l[i + 1], o1), d = p(l[i], o1), uv = [l[i], o0, l[i + 1], o1]; down ? k.quad(d, c, b, a, st, { seed, n, uv, ao: [.6, .6, .6, .6] }) : k.quad(a, b, c, d, st, { seed, n, uv }); } };
  // a side across the wall at s, from off o0 to o1, facing right (+1) or left (-1)
  const side = (M, s, o0, o1, y0, y1, st, dir, o) => { const a = M.P(s, o0), b = M.P(s, o1); dir > 0 ? k.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], st, o) : k.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], st, o); };
  // a sunk window with real reveals. Panes are whole; some have their blinds down.
  const hole = (M, s0, s1, y0, y1, st, deep, blinds = .5) => { const bay = ST.styleOf(st).bay, n = max(1, round((s1 - s0) / bay)), w = (s1 - s0) / n; face(M, s0, s1, y0, y1, -deep, st, { U: n * bay, V: ST.styleOf(st).floor * .999, v0: ST.styleOf(st).base ? LOW : 0 }); flat(M, s0, s1, 0, -deep, y0, frame); flat(M, s0, s1, 0, -deep, y1, frame, true); side(M, s0, 0, -deep, y0, y1, frame, 1); side(M, s1, 0, -deep, y0, y1, frame, -1);
    let mood = r(); for (let i = 0; i < n; i++) { if (r() < .3) mood = r(); if (r() > blinds * (.45 + mood * 1.1)) continue; const u = r(), dn = r() < .55 ? y0 + .09 : mix(y0 + .3, y1 - .4, r()); face(M, s0 + i * w + .09, s0 + (i + 1) * w - .09, dn, y1 - .09, -deep + .025, u < .42 ? blindLit : u < .55 ? blindCool : blind); } };
  // a wall made of level rows; each row may hold windows
  const rowsOf = (M, s0, s1, rows, st) => rows.forEach(({ y0, y1, holes = [] }) => { let q = s0; for (const [a, b, g, deep, bl] of holes) { if (a > q + .01) face(M, q, a, y0, y1, 0, st, { u0: q, v0: y0 }); hole(M, a, b, y0, y1, g, deep, bl); q = b; } if (s1 > q + .01) face(M, q, s1, y0, y1, 0, st, { u0: q, v0: y0 }); });

  // ----- the main building -----
  const F = 3.7, B = Y + 3, T = B + 4 * F + 1.7, D = 17; // floor height, first office floor, top of the wall, depth
  const wing = (s0, s1, wins) => { const rows = []; let y = B; for (let f = 0; f < 4; f++) { const a = B + f * F + 1.05, b = a + 1.6; rows.push({ y0: y, y1: a }, { y0: a, y1: b, holes: wins.map(([p, q]) => [p, q, ribbon, .24, .62]) }); y = b; } rows.push({ y0: y, y1: T }); rowsOf(bent, s0, s1, rows, white); };
  const G0 = 43, G1 = 153, BK0 = 60, BK1 = 65.5; // the great window and the dark break in it
  k.chunk('an-left'); wing(0, G0, [[2.6, 9.5], [11.8, 40.4]]);
  for (let s = 0; s < L; s += L / 6) face(bent, s, s + L / 6, Y - 1, B, 0, plinth, { V: 2.99, U: round(L / 6 / 4.3) * 4.3, v0: 0, seed: 900 + round(s) });
  k.chunk('an-right'); wing(G1, L, [[156, 162.6], [164.8, 181.2]]);
  k.chunk('an-glass');
  { const y0 = B + .35, y1 = B + 4 * F + .25, deep = .75, fl = (y1 - y0) / 4; face(bent, G0, G1, B, y0, 0, white, { u0: G0, v0: B }); face(bent, G0, G1, y1, T, 0, white, { u0: G0, v0: y1 });
    flat(bent, G0, G1, 0, -deep, y0, frame); flat(bent, G0, G1, 0, -deep, y1, frame, true); side(bent, G0, 0, -1.6, y0, y1, frame, 1); side(bent, G1, 0, -deep, y0, y1, frame, -1);
    for (const [a, b, dp] of [[G0, BK0, deep], [BK0, BK1, 1.6], [BK1, G1, deep]]) { const n = round((b - a) / 2.5), w = (b - a) / n; for (let f = 0; f < 4; f++) { const q0 = y0 + f * fl + .36, q1 = y0 + (f + 1) * fl - .02; face(bent, a, b, q0, q1, -dp, dp > 1 ? link : curtain, { U: n * 2 * (dp > 1 ? 1.3 : 1.25), V: dp > 1 ? 3.69 : 3.24, v0: LOW });
        // slab edge in front of the glass
        face(bent, a, b, q0 - .36, q0, -dp + .16, steel); flat(bent, a, b, -dp + .16, -dp, q0, steel); if (f) flat(bent, a, b, -dp + .16, -dp, q0 - .36, steel, true);
        if (dp < 1) { let mood = r(); for (let i = 0; i < n * 2; i++) { if (r() < .22) mood = r(); const u = r(), p = a + i * w / 2; if (u < .34 * (.3 + 1.4 * mood)) { const h = r() < .4 ? q0 + 1 : mix(q0 + .9, q1 - .5, r()); face(bent, p + .1, p + w / 2 - .1, h, q1 - .1, -dp + .03, r() < .5 ? blindLit : blind); } } }
      }
      // fins and a thin rail half way up each floor
      for (let i = 0; i <= n; i++) { const s = a + i * w; if (dp > 1 && i % 2) continue; const p = bent.P(s, -dp + .14); k.at(p[0], 0, p[1], bent.A(s), () => { k.edge = .5; k.wall(-.07, .16, .07, .16, y0, y1, steel); k.wall(.07, .16, .07, -.16, y0, y1, steel); k.wall(-.07, -.16, -.07, .16, y0, y1, steel); k.edge = 1; }); }
      for (let f = 0; f < 4; f++) { const q = y0 + f * fl + 1.25; face(bent, a, b, q, q + .09, -dp + .07, steel); } }
    side(bent, BK0, -deep + .2, -1.6, y0, y1, steel, 1); side(bent, BK1, -deep + .2, -1.6, y0, y1, steel, -1); }
  // ends, back and roof
  k.chunk('an-roof');
  side(bent, L, 0, -D, Y - 1, T, white, 1); side(bent, 0, 0, -D, Y - 1, T, white, -1);
  { const back = { step: 6, P: (s, o) => bent.P(L - s, -D - o), N: (s) => bent.N(L - s).map((v) => -v) }; face(back, 0, L, Y, T, 0, rear, { U: 43 * 4.3, V: 3 + 5 * 3.7 - .01 }); face(back, 14, 166, T - .4, T + 4, -1.2, white); }
  flat(bent, 0, L, -.45, -D + .4, T - .35, roof);
  flat(bent, 0, L, .07, -.45, T + .06, coping); face(bent, 0, L, T - .12, T + .06, .07, coping); flat(bent, 0, L, -D + .4, -D, T + .06, coping); face(bent, 0, L, T - .35, T + .06, -D + .4, coping);
  for (const [s, w] of [[0, .45], [L - .45, .45]]) flat(bent, s, s + w, 0, -D, T + .065, coping);
  // the stepped-back upper floor: a long leaning glass front under a white band
  { const s0 = 18, s1 = 170, g0 = 25, g1 = 147, o0 = -5, o1 = -7.6, a = T - .35, b = T + 2.7, t = T + 4.1, bk = -D + 1.2; face(bent, s0, s1, b, t, o1, white, { v0: 5 }); face(bent, s0, g0, a, b, o1, white); rowsOf({ ...bent, P: (s, o) => bent.P(s, o + o1) }, g1, s1, [{ y0: a, y1: T + .85 }, { y0: T + .85, y1: b - .25, holes: [[g1 + 4, g1 + 18, ribbon, .2, .5]] }, { y0: b - .25, y1: b }], white);
    face(bent, g0, g1, a, a + .55, o0, white); face(bent, g0, g1, a + .55, b, o0, shed, { off1: o1, U: round((g1 - g0) / 1.3) * 1.3, V: 3.39, v0: LOW });
    for (let s = g0; s <= g1 + .1; s += (g1 - g0) / 47) { const p = bent.P(s, o0), q = bent.P(s, o1); k.bar([p[0], a + .55, p[1]], [q[0], b, q[1]], .07, steel, 4); } face(bent, g0, g1, a + .5, a + .64, o0 + .05, steel);
    for (const [s, d] of [[g0, -1], [g1, 1]]) { const p = bent.P(s, o0), q = bent.P(s, o1), A = [p[0], a, p[1]], A2 = [p[0], a + .55, p[1]], C = [q[0], b, q[1]], E = [q[0], a, q[1]]; d < 0 ? k.quad(E, A, A2, C, white) : k.quad(A, E, C, A2, white); }
    side(bent, s0, o1, bk, a, t, white, -1); side(bent, s1, o1, bk, a, t, white, 1); flat(bent, s0, s1, o1 - .4, bk, t - .25, roof); flat(bent, s0, s1, o1 + .06, o1 - .4, t + .05, coping); face(bent, s0, s1, t - .12, t + .05, o1 + .06, coping);
    // roof things: vents, chimney pairs, thin masts
    const put = (s, o, y, fn) => { const p = bent.P(s, o); k.at(p[0], y, p[1], bent.A(s), fn); };
    for (let i = 0; i < 26; i++) { const s = 5 + i * 6.9 + r() * 3; if (s < L - 4) put(s, -2 - r() * 1.6, T - .35, () => { const w = .9 + r() * 1.1; k.box(0, 0, 0, w, .42 + .3 * r(), .8, vent); }); }
    for (const s of [24, 26.6, 59.5, 61.6, 98, 100.2, 158, 160]) put(s, -11, t - .25, () => { k.cyl(0, 0, .42, 0, 2.7, 10, white); k.cyl(0, 0, .5, 2.7, 2.82, 10, coping); });
    for (const s of [36, 48, 79, 88, 121, 139, 166]) put(s, -9, t - .25, () => { k.bar([0, 0, 0], [0, 3.6 + r() * 2.6, 0], .06, vent, 5, .03); k.bar([0, 2.6, 0], [.5, 2.6, 0], .025, vent, 3); });
    for (const s of [70, 112, 130, 152]) put(s, -11.6, t - .25, () => { k.box(0, 0, 0, 4 + r() * 3, 1.1, 2.6, vent, roof); });
    // dishes look up to the south and west
    const bowl = (s, o, R0, turn, tip) => put(s, o, t - .25, () => { k.cyl(0, 0, .22, 0, 1.5, 8, vent); k.box(0, 1.3, 0, .8, .5, .7, vent); k.at(0, 2, 0, turn, () => k.tilt(tip, 0, () => { const q = [0, .3, .6, .82, 1].map((u) => [u * R0, u * u * R0 * .32]); k.lathe(0, 0, q, 20, dish); k.lathe(0, 0, q.slice().reverse().map(([a, y]) => [a, y + .05]), 20, dish); k.lathe(0, 0, [[R0, R0 * .32], [R0 * 1.02, R0 * .32 + .04], [R0, R0 * .32 + .06]], 20, vent); for (const g of [0, 2.1, 4.2]) k.bar([R0 * .8 * sin(g), R0 * .22, R0 * .8 * cos(g)], [0, R0 * .85, 0], .03, vent, 3); k.box(0, R0 * .8, 0, .22, .3, .22, vent); })); });
    bowl(108, -10.4, 1.9, -.5, .85); bowl(133.5, -10.6, 1.7, .5, .7); bowl(164, -11.4, 1.35, -.9, .95); bowl(41, -11.2, 1.5, .2, .8); }

  // ----- the link and the tower -----
  k.chunk('an-tower');
  const TX = 69.5, TZ = -59, TR = 10.6, TT = Y + 25.4, q5 = PI / 36, tower = { step: TR * q5, P: (s, o) => [TX + (TR + o) * sin(s / TR), TZ + (TR + o) * cos(s / TR)], N: (s) => [sin(s / TR), 0, cos(s / TR)] }, dg = (a) => a / 5 * TR * q5;
  { const p = bent.P(L, -2.6), q = [TX - TR + .5, TZ - 5]; for (let f = 0; f < 5; f++) { const y0 = f ? Y + 3 + (f - 1) * F : Y - .5, y1 = Y + 3 + f * F; if (f < 5) { k.wall(p[0], p[1], q[0], q[1], y0 + .3, y1, link, { uv: [0, LOW, 6.5, LOW + 3.69] }); k.wall(p[0], p[1] + .12, q[0], q[1] + .12, y0, y0 + .32, steel); } }
    const top = Y + 3 + 4 * F; k.box((p[0] + q[0]) / 2, top, (p[1] + q[1]) / 2 - 2.4, q[0] - p[0] + 1, .8, 5.4, steel, roof); for (let i = 0; i <= 5; i++) { const x = mix(p[0], q[0], i / 5), z = mix(p[1], q[1], i / 5) + .1; k.bar([x, Y - .5, z], [x, top, z], .07, steel, 4); } }
  { const W = (a, b, st, dp = .28, bl = 0) => [dg(a), dg(b), st, dp, bl], s0 = dg(-150), s1 = dg(110), y = (v) => Y + v;
    rowsOf(tower, s0, s1, [{ y0: Y - 3, y1: y(2.1) }, { y0: y(2.1), y1: y(2.7), holes: [W(-80, -25, slot)] }, { y0: y(2.7), y1: y(4.8) }, { y0: y(4.8), y1: y(5.4), holes: [W(-80, -25, slot), W(45, 95, slot)] }, { y0: y(5.4), y1: y(7.3) }, { y0: y(7.3), y1: y(11.6), holes: [W(-120, -50, big, .35), W(60, 85, big, .35)] }, { y0: y(11.6), y1: y(14) }, { y0: y(14), y1: y(14.6), holes: [W(-80, -25, slot), W(35, 70, slot)] }, { y0: y(14.6), y1: y(18.2) }, { y0: y(18.2), y1: y(18.8), holes: [W(-80, -25, slot), W(35, 70, slot)] }, { y0: y(18.8), y1: y(21.2) }, { y0: y(21.2), y1: y(22.3), holes: [W(-135, -125, ribbon)] }, { y0: y(22.3), y1: y(22.7) }, { y0: y(22.7), y1: y(23.9), holes: [W(-95, 25, ribbon, .3, .15)] }, { y0: y(23.9), y1: TT }], white);
    face(tower, dg(110), dg(210), Y - 3, TT, 0, white);
    k.lathe(TX, TZ, [[TR, TT - .16], [TR + .07, TT - .14], [TR + .07, TT + .05], [TR - .4, TT + .05], [TR - .4, TT - .5]], 72, coping, { flat: false }); k.cap_(ST.Kit.ring(TX, TZ, TR - .38, 48), TT - .5, roof);
    // the dome of the observatory
    const DX = TX - 1.2, DZ = TZ - .8, DR = 4.9, y0 = TT + 1.1; k.cyl(DX, DZ, DR - .05, TT - .5, y0 - .25, 40, white, { top: false }); k.lathe(DX, DZ, [[DR - .05, y0 - .3], [DR + .16, y0 - .26], [DR + .16, y0], [DR, y0 + .02]], 40, silver);
    k.dome(DX, DZ, DR, y0, DR * .97, 48, silver, { rings: 12 });
    const pt = (g, e, q) => [DX + q * cos(e) * sin(g), y0 + q * .97 * sin(e), DZ + q * cos(e) * cos(g)]; for (let i = 0; i < 40; i++) { const g = i / 40 * PI * 2; for (let j = 0; j < 7; j++) k.bar(pt(g, j / 7 * 1.42, DR + .01), pt(g, (j + 1) / 7 * 1.42, DR + .01), .045, rib, 3); }
    // its shutter, a broad strap over the top
    { const g = -.55, sec = []; for (let j = 0; j <= 14; j++) { const e = .06 + j / 14 * 2.0, w = .95, c = [cos(g), 0, -sin(g)], o = pt(g, e, DR + .14); sec.push([[1, -.16], [1, 0], [-1, 0], [-1, -.16]].map(([u, d]) => { const b = pt(g, e, DR + .14 + d); return [b[0] + c[0] * u * w, b[1], b[2] + c[2] * u * w]; })); } k.loft(sec, rib, { flat: true }); }
    k.bar([TX - 8, TT, TZ + 3], [TX - 8, TT + 3.2, TZ + 3], .05, vent, 4, .03); k.bar([TX + 7.5, TT, TZ - 2], [TX + 7.5, TT + 5, TZ - 2], .07, vent, 5, .03); k.cyl(TX + 5.5, TZ + 3.5, .35, TT - .5, TT + 1.2, 10, vent);
    // the dark box and its louvred screen, facing the water
    const a0 = dg(-22), a1 = dg(28), b0 = Y + 4.9, b1 = Y + 21.4, off = 1.75, s = (o) => ({ ...tower, P: (q, u) => tower.P(q, u) });
    side(tower, a0, off, 0, b0, b1, steel, -1); side(tower, a1, off, 0, b0, b1, steel, 1); face(tower, a0, a1, b0, b1, off - .55, dark); flat(tower, a0, a1, off, 0, b1, steel); flat(tower, a0, a1, off, 0, b0, steel, true); face(tower, a0, a1, b0, b0 + .3, off + .02, steel); face(tower, a0, a1, b1 - .25, b1, off + .02, steel);
    for (let i = 0; i <= 5; i++) { const q = mix(a0, a1, i / 5), p = tower.P(q, off + .1); k.bar([p[0], b0 - .3, p[1]], [p[0], b1 + .9, p[1]], .07, vent, 4); } const n = 34; for (let i = 0; i < n; i++) { const q = mix(b0 + .45, b1 - .45, i / (n - 1)); face(tower, a0, a1, q, q + .17, off - .05, slat, { off1: off - .13 }); }
    k.chunk('an-screen-fine', { near: 170, refl: false, shadow: false }); for (let i = 0; i < n - 1; i++) { const q = mix(b0 + .45, b1 - .45, (i + .5) / (n - 1)); face(tower, a0, a1, q + .04, q + .13, off - .04, slat, { off1: off - .12 }); }
    { const A = tower.P(a1 - .6, .9), top = TT + .9; for (const u of [0, .5]) k.bar([A[0] + u, b1, A[1]], [A[0] + u - .8, top, A[1] - 1.2], .035, vent, 4); for (let i = 1; i < 12; i++) { const t = i / 12, x = A[0] - .8 * t, z = A[1] - 1.2 * t, y = mix(b1, top, t); k.bar([x, y, z], [x + .5, y, z], .025, vent, 3); } }
  }

  // ----- in front of the building -----
  k.chunk('an-front');
  const at = (s, o, y, fn) => { const p = bent.P(s, o); k.at(p[0], y, p[1], bent.A(s), fn); };
  flat(bent, -6, L + 5, 4.6, 0, Y + .05, pave); face(bent, -6, L + 5, Y - .7, Y + .05, 4.6, granite); 
  // three black flues that stand alone before the glass
  for (const s of [91.4, 94.2, 97]) at(s, 6.6, Y - .8, () => { k.cyl(0, 0, .78, 0, 10.2, 18, steel, { top: dark }); for (const y of [2.6, 5.2, 7.8]) k.lathe(0, 0, [[.8, y - .06], [.84, y], [.8, y + .06]], 18, frame); });
  at(94.2, 6.6, Y - .8, () => k.box(0, 0, 0, 8, .95, 2.6, concrete));
  // the entrance: a deep canopy on two posts, glass doors
  at(118, 0, Y, () => { k.box(0, 2.85, 1.9, 9, .32, 3.8, steel); for (const x of [-4, 4]) k.bar([x, 0, 3.5], [x, 2.9, 3.5], .09, steel, 8); k.wall(-3.4, .06, 3.4, .06, .05, 2.8, link, { uv: [0, LOW, 6.5, LOW + 3.6] }); });
  k.light(...(() => { const p = bent.P(118, 2.2); return [p[0], Y + 2.6, p[1]]; })(), { power: 5, glow: 0, reach: 9, color: '#ffd9a8' });
  at(72, 0, Y, () => { k.box(0, 2.7, .9, 4, .2, 1.8, steel); k.wall(-1.3, .06, 1.3, .06, .05, 2.5, link, { uv: [0, LOW, 2.6, LOW + 3.6] }); });
  // skylights on the lawn: oval drums and wedges in a row
  const drum = (x, z, w, h, turn, tip) => { const y = gy(x, z) - .5; k.at(x, y, z, turn, () => { const n = 28, P = (i, m, f) => { const g = i / n * PI * 2, a = w * m * sin(g), b = w * .86 * m * cos(g); return [a, f(b), b]; }, N = (i) => { const g = i / n * PI * 2; return [sin(g), 0, cos(g)]; }, up = (o) => (b) => h + .5 - b * tip + o, e = k.edge; k.edge = 0; for (let i = 0; i < n; i++) { const q = [N(i), N(i + 1), N(i + 1), N(i)]; k.quad(P(i, 1, () => 0), P(i + 1, 1, () => 0), P(i + 1, 1, up(-.2)), P(i, 1, up(-.2)), white, { n: q, seed: 9 }); k.quad(P(i, 1.05, up(-.24)), P(i + 1, 1.05, up(-.24)), P(i + 1, 1.05, up(.06)), P(i, 1.05, up(.06)), steel, { n: q }); k.quad(P(i, 1.05, up(.06)), P(i + 1, 1.05, up(.06)), P(i + 1, .8, up(.06)), P(i, .8, up(.06)), steel); k.tri(P(i, .8, up(.03)), P(i + 1, .8, up(.03)), [0, up(.03)(0), 0], paneTop); } k.edge = e; }); };
  const paneTop = S('an-pane', { kind: 'glow', color: '#6d8083', rough: .15, light: '#ffcf94', power: 2.2, snow: .7 });
  const wedge = (x, z, w, d, h, turn) => { const y = gy(x, z) - .6; k.at(x, y, z, turn, () => { const a = h * .62 + .6, b = h + .6, X = w / 2, Z = d / 2, g = (X, Z, o) => { const f = (z) => mix(b, a, (z + d / 2) / d) + o; return [[-X, f(Z), Z], [X, f(Z), Z], [X, f(-Z), -Z], [-X, f(-Z), -Z]]; }, box = (X, Z, o0, o1, st) => { const p = g(X, Z, o0), q = g(X, Z, o1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(p[i], p[j], q[j], q[i], st); } }; const c = g(X, Z, 0), l = [[-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(l[i], l[j], c[j], c[i], white); } box(X + .1, Z + .1, -.12, .3, steel); k.quad(...g(X + .1, Z + .1, .3), steel); const n = 5; for (let i = 0; i < n; i++) { const u = mix(-X + .16, X - .16, i / n), v = mix(-X + .16, X - .16, (i + 1) / n), q = g(X, Z - .22, .33); k.quad([u + .07, q[0][1], q[0][2]], [v - .07, q[0][1], q[0][2]], [v - .07, q[2][1], q[2][2]], [u + .07, q[2][1], q[2][2]], paneTop); } }); };
  for (const [s, o, w, h, t] of [[128, 9.6, 1.35, 1.75, .2], [132.6, 10.4, 1.35, 1.75, .35], [138.4, 9.2, 1.3, 1.6, .1], [143, 10.2, 1.3, 1.6, .3]]) { const p = bent.P(s, o); drum(p[0], p[1], w, h, t, .28); }
  for (const [s, o, w, d, h, t] of [[149.5, 10.6, 4.2, 3, 2, .12], [157, 9.4, 4, 2.9, 1.9, .16], [164, 10.2, 3.8, 2.8, 1.8, .2], [170.6, 9, 3.6, 2.7, 1.7, .24], [176.6, 9.8, 3.4, 2.6, 1.6, .28]]) { const p = bent.P(s, o); wedge(p[0], p[1], w, d, h, t); }
  // the ramp wall beside the tower
  k.at(TX + 8.5, 0, TZ + 8.6, .55, () => { k.box(0, 12, 0, 9, 5.1, .4, concrete); k.path([[-4.4, 17.1, 0], [-4.4, 18.1, 0], [4.4, 18.1, 0], [4.4, 17.1, 0]], .03, vent, 4); k.bar([-4.4, 17.6, 0], [4.4, 17.6, 0], .02, vent, 3); });

  // ----- paths, steps and the jetty -----
  k.chunk('an-path');
  const spline = (p, n) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } o.push(p[p.length - 1]); return o; };
  const way = (p, w, st, n = 16) => { const c = spline(p, n), e = k.edge; k.edge = .3; const E = c.map((q, i) => { const a = c[max(0, i - 1)], b = c[min(c.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, m = (o) => { const x = q[0] - dz / l * o, z = q[1] + dx / l * o; return [x, gy(x, z), z]; }; return [m(w / 2), m(w / 4), m(0), m(-w / 4), m(-w / 2)].map((v) => [v[0], v[1] + .1, v[2]]); }); let u = 0; for (let i = 0; i < E.length - 1; i++) { const h = hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]); for (let j = 0; j < 4; j++) k.quad(E[i][j], E[i + 1][j], E[i + 1][j + 1], E[i][j + 1], st, { uv: [u, 0, u + h, w / 4], seed: 5 }); u += h; } k.edge = e; return c; };
  const door = bent.P(118, 4.4), main = way([[door[0], door[1]], [door[0] - 1.5, -42], [-10, -35], [-21, -29], [-29, -23], [-29, -16.5], [JX, -10.4]], 2.6, gravel);
  const along = way([[JX, -10.4], [-38, -13.5], [-54, -14.5], [-72, -18], [-92, -17], [-116, -22], [-134, -34], [-142, -52]], 2, gravel, 13), east = way([[-20, -28], [2, -24.5], [26, -25], [48, -30], [62, -38], [74, -42.5]], 2, gravel, 13);
  k.chunk('an-jetty');
  { const n = 26, top = 5.6, low = 1.05; for (let i = 0; i < n; i++) { const z = -10.2 + i * .354, y = mix(top, low, (i + 1) / n); k.box(JX, y - .8, z + .18, 2.3, .8, .44, step); } for (const s of [-1, 1]) { const x = JX + s * 1.42, p = ST.Kit.rect(0, 0, 1, 1); k.quad([x - .22, -2.4, .4], [x + .22, -2.4, .4], [x + .22, 1.2, .4], [x - .22, 1.2, .4], granite); for (const d of [-1, 1]) { const a = [x + d * .22, -2.4, .4], b = [x + d * .22, -2.4 + top, -10.6], c = [x + d * .22, top + .15, -10.6], e = [x + d * .22, 1.2, .4]; d > 0 ? k.quad(a, b, c, e, granite) : k.quad(b, a, e, c, granite); } k.quad([x - .22, 1.2, .4], [x + .22, 1.2, .4], [x + .22, top + .15, -10.6], [x - .22, top + .15, -10.6], step); }
    k.box(JX, .55, 9, 2.2, .24, 18, plank); k.box(JX + 1.6, .55, 19.2, 7.4, .24, 3.2, plank); for (let z = 2; z < 20; z += 3.4) for (const x of [-1, 1]) k.cyl(JX + x, z, .13, -3, x > 0 && z > 14 ? 1.4 : 1.15, 7, pile); for (const x of [-2, 1.6, 5.2]) for (const z of [17.8, 20.6]) k.cyl(JX + x, z, .14, -3, 1.5, 7, pile); k.box(JX + 3.4, .79, 19.9, 1.8, .42, .45, plank);
    for (const x of [4.95, 5.35]) k.bar([JX + x - 1, -1.2, 20.95], [JX + x - 1, 1.5, 20.95], .03, vent, 4); for (let i = 0; i < 5; i++) k.bar([JX + 3.95, -.9 + i * .4, 20.95], [JX + 4.35, -.9 + i * .4, 20.95], .025, vent, 3); }
  // a small rowing boat tied to it
  k.chunk('an-boat', { twoSided: true, near: 420 });
  k.at(JX + 3.1, 0, 12.4, .08, () => { const hull = S('an-hull', { color: '#b9b2a2', rough: .5 }), sec = [], n = 10; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = .78 * (1 - (t > 0 ? t ** 3.2 : .3 * (-t) ** 3)), sh = .42 + .24 * t * t; sec.push([[-w, sh], [-w * .82, .08], [-w * .3, -.14], [0, -.18], [w * .3, -.14], [w * .82, .08], [w, sh]].map(([x, y]) => [x, y + (t > 0 ? t ** 4 * .12 : 0), t * 2.2])); } k.loft(sec, hull); const c = sec.map((s) => s[0]), d = sec.map((s) => s[6]); k.path(c, .035, plank, 4); k.path(d, .035, plank, 4); for (const z of [-1.2, 0, 1.1]) k.box(0, .28, z, 1.3, .05, .26, plank); k.quad([-.6, .02, 1.7], [.6, .02, 1.7], [.6, .02, -2], [-.6, .02, -2], plank); k.bar([.5, .42, -1.4], [.35, .4, 1.3], .025, plank, 4); });

  // ----- small things -----
  k.chunk('an-small', { near: 260, refl: false });
  for (const s of [8, 22, 36, 52, 84, 106, 128, 146, 160, 174]) at(s, 3.5, Y + .05, () => { for (const x of [-.8, .8]) k.box(x, 0, 0, .12, .42, .45, concrete); k.box(0, .42, 0, 2.1, .07, .5, plank); k.box(0, .62, -.27, 2.1, .3, .05, plank); });
  for (let i = 0; i < 16; i++) at(101 + i * .75, 3.4, Y + .05, () => { k.path([[0, 0, -.4], [0, .8, -.4], [0, .8, .4], [0, 0, .4]], .025, slat, 4); });
  for (let i = 0; i < 22; i++) at(3 + i * 8.4, 4.35, Y + .05, () => { k.cyl(0, 0, .1, 0, .75, 7, steel); });
  k.path([[JX - 1.42, 6.6, -10.6], [JX - 1.42, 2.1, .3], [JX - 1.42, 1.2, .3]], .03, steel, 5); for (let i = 0; i < 6; i++) { const t = i / 5; k.bar([JX - 1.42, mix(5.7, 1.2, t), mix(-10.6, .3, t)], [JX - 1.42, mix(6.6, 2.1, t), mix(-10.6, .3, t)], .025, steel, 4); }
  for (const [x, z, t] of [[-34, -20, .8], [12, -26.6, .1], [44, -30.6, .2], [-60, -17.6, -.1]]) k.at(x, gy(x, z) + .02, z, t, () => { for (const q of [-.8, .8]) k.box(q, 0, 0, .12, .42, .45, concrete); k.box(0, .42, 0, 2.1, .07, .5, plank); k.box(0, .62, -.27, 2.1, .3, .05, plank); });
  // the flag by the entrance
  k.chunk('an-flag', { twoSided: true }); at(106, 11, 0, () => { const y = gy(...(() => { const p = bent.P(106, 11); return p; })()); k.cyl(0, 0, .28, y - .3, y + .35, 10, concrete); k.bar([0, y, 0], [0, y + 12, 0], .085, vent, 8, .045); k.ball(0, y + 12.08, 0, .13, S('an-gold', { color: '#b8934a', rough: .4, metal: .5 })); const blue = S('an-blue', { color: '#26496e', rough: .8, snow: 0 }), gold = S('an-yellow', { color: '#b8923a', rough: .8, snow: 0 }), u = [0, .5, 1.05, 1.5, 1.95, 2.6, 3.2], v = [0, .72, 1.18, 1.9], q = (a, b) => [.08 + a * .97, y + 9.8 + b - a * .16 - a * a * .02, .16 * sin(a * 2.4) * min(1, a)]; k.edge = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) k.quad(q(u[i], v[j]), q(u[i + 1], v[j]), q(u[i + 1], v[j + 1]), q(u[i], v[j + 1]), j === 1 || i === 2 ? gold : blue); k.edge = 1; });

  // ----- houses up the hill -----
  const pale = S('an-pale', { kind: 'metal', color: '#9aa19f', rough: .5, metal: .2 }), brickc = S('an-chimney', { color: '#704333', tex: 'brick' }), trim = S('an-trim', { color: '#cfc3a8', rough: .85 }), dk = S('an-darkroof', { kind: 'metal', color: '#3a3c3e', rough: .6 }), redroof = S('an-redroof', { kind: 'tile', color: '#6a4236', rough: .85 });
  const I = { kind: 'facade', trim: '#cdbf9f', tex: 'stucco', bay: 2.9, floor: 3.9, base: 4.3, win: [1.15, 2.05], sill: .95, frame: '#d8d0bf', panes: 1, surround: .16, band: .12, ground: 1, lit: .4 }, inst0 = [S('an-inst1', { ...I, color: '#a5834f' }), S('an-inst2', { ...I, color: '#ab8c5b', bay: 3.2 }), S('an-inst3', { ...I, color: '#9c7c4a', arch: .35 })];
  k.chunk('an-institute0');
  inst.forEach(([x, z, w, d, f], i) => { if (i) k.chunk('an-institute' + i); const y = pads[i][4], st = inst0[i % 3], h = 4.3 + f * 3.9; k.box(x, y - 2, z, w + .5, 2.5, d + .5, granite); k.house({ x, z, w, d, y: y + .3, floors: f, roof: 'hip', roofH: d * .3, roofStyle: pale, style: st, cornice: trim, chimney: brickc, chimneys: round(w / 11) + 1, turn: 0 });
    if (w > 36) { k.at(x, y + .3, z + d / 2, 0, () => { const p = ST.Kit.rect(0, 0, 10, 2.4); k.walls(p, 0, h, st); k.cornice(p, h + .05, .55, .42, trim); k.at(0, 0, 0, PI / 2, () => k.gable(0, 0, 6, 10, h, 2.6, pale, { wall: st, over: .5 })); }); }
    k.box(x + w * .22, y + h, z - d * .1, 1.5, 7 + (i % 3) * 1.4, 1.5, brickc); k.box(x + w * .22, y + h + 7 + (i % 3) * 1.4, z - d * .1, 1.75, .3, 1.75, dk); });
  // the apartment row at the top
  { const A = { kind: 'facade', trim: '#c8b592', bay: 2.7, floor: 3.2, base: 4, win: [1.15, 1.7], sill: .9, frame: '#d5ccba', panes: 1, surround: .1, band: .08, ground: 1, lit: .5 }, col = [['#a37d50', 'stucco'], ['#603a2e', 'brick'], ['#ae8f62', 'stucco'], ['#6c4334', 'brick'], ['#8f6145', 'stucco'], ['#a5885a', 'stucco'], ['#5a3a31', 'brick'], ['#aea288', 'stucco']].map(([c, tex], i) => S('an-flat' + i, { ...A, color: c, tex, trim: tex === 'brick' ? '#a98f72' : A.trim, bay: 2.5 + (i % 3) * .25 })), seq = [0, 3, 2, 1, 5, 7, 6, 0, 3, 4, 2, 1, 5, 6];
    pads.slice(inst.length).forEach(([x, z, , , y], i) => { if (i % 4 === 0) k.chunk('an-flats'); if (i === 5 || i === 9 || i === 12) return; const w = i % 4 === 3 ? 29 : 33.4, f = [4, 5, 4, 3, 4, 5, 3, 4, 5, 4, 3, 4, 4, 3][i], st = col[seq[i]], rf = ['mansard', 'gable', 'mansard', 'hip'][i % 4]; k.box(x, y - 3, z, w, 3.2, 14, granite); k.house({ x, z, w, d: 14, y, floors: f, roof: rf, roofH: rf === 'mansard' ? 5.4 : 5, roofStyle: i % 3 === 1 ? redroof : i % 5 === 2 ? pale : dk, style: st, cornice: trim, chimney: brickc, chimneys: 3, dormers: rf === 'hip' ? 4 : undefined });
      const h = 4 + f * 3.2; if (i % 3 !== 1) { const bw = 5.2; for (const q of i % 2 ? [0] : [-w * .28, w * .28]) { k.at(x + q, y, z + 7, 0, () => { const p = ST.Kit.rect(0, .3, bw, 1.5); k.walls(p, 4, h + 1.6, st); k.cap_(p, 4, trim, true); k.cornice(p, h + 1.7, .4, .3, trim); k.at(0, 0, 0, PI / 2, () => k.gable(-0, 0, 4, bw, h + 1.6, 2.4, i % 3 === 2 ? dk : redroof, { wall: st, over: .3 })); }); } } });
    // a later white block in the gap
    const mod = S('an-modern', { kind: 'facade', color: '#b9b6ab', tex: 'stucco', bay: 3.4, floor: 3, base: 3, win: [2.5, 1.4], sill: .9, frame: '#3a4044', panes: 3, surround: 0, band: 0, lit: .55 }), [x, z, , , y] = pads[inst.length + 5]; k.box(x, y - 3, z, 26, 3.1, 14, granite); k.prism(ST.Kit.rect(x, z, 24, 13), y, y + 27, mod, roof); k.cornice(ST.Kit.rect(x, z, 24, 13), y + 27.4, .4, .15, coping); k.box(x - 5, y + 27, z, 7, 2.6, 6, vent, roof); }

  // ----- lamps -----
  const lamp = (x, z, y = gy(x, z)) => k.lamp(x, y, z, { h: 4.2 });
  k.chunk('an-lamps');
  for (let s = 6; s < L; s += 17) { const p = bent.P(s + 1, 4.1); lamp(p[0], p[1], Y + .05); }
  for (const i of [24, 48, 74]) lamp(main[i][0] + 1.7, main[i][1]); for (const i of [10, 25, 40, 55, 70]) lamp(along[i][0], along[i][1] - 1.5); for (const i of [14, 33, 51]) lamp(east[i][0], east[i][1] - 1.5); lamp(JX + 1.9, -10.9); lamp(JX + 4.6, 20, .79);
  for (const [x, z, w, d] of inst.slice(0, 10)) k.lamp(x + w * .3, gy(x + w * .3, z + d / 2 + 3), z + d / 2 + 3, { h: 4 });

  // ----- trees -----
  const spots = [], free = (x, z, q) => { for (const s of spots) if ((s[0] - x) ** 2 + (s[1] - z) ** 2 < q * q) return false; return true; }, paths = [...main, ...along, ...east];
  const plant = (n, x0, x1, d0, d1, gap, hs, mixOf, ok) => { const type0 = mixOf(0, x0, d0); for (let i = 0, t = 0; i < n && t < n * 14; t++) { const x = mix(x0, x1, r()), d = mix(d0, d1, r()), z = shore(x) - d; if (ok && !ok(x, z, d)) continue; if (x > 93 && x < 264 && (type0 !== 'bush' || d > 7) && d < 122) continue; if (d > 42 && d < 82 && x > -138 && x < 88) continue; if (pads.some(([a, b, w, e]) => abs(x - a) < w + 3 && z - b < e + 5.5 && z - b > -e - 3)) continue; const c = x * .02 + z * .01; if (paths.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 6)) continue; if (abs(x - JX) < 4 && d < 12) continue; const g = gap * (.75 + .5 * r()); if (!free(x, z, g)) continue; const y = gy(x, z); if (y < 1.2) continue; spots.push([x, z]); const u = r() + .18 * sin(c * 9), type = mixOf(u, x, d), h = mix(hs[0], hs[1], r() ** .8) * (type === 'spruce' ? 1.18 : type === 'bush' ? .3 : 1); k.tree(type, x, y - .15, z, h, { lean: (r() - .5) * .06 }); i++; } };
  const leafy = (u) => u < .36 ? 'birch' : u < .74 ? 'linden' : 'spruce', shoreMix = (u) => u < .55 ? 'birch' : u < .72 ? 'linden' : u < .85 ? 'spruce' : 'pine';
  plant(120, -240, -62, 4, 42, 4.7, [7, 12.5], shoreMix, (x, z, d) => d < 26 || x < -128 || r() < .35);
  plant(46, -330, -200, 5, 90, 6.5, [9, 15], leafy);
  plant(10, -46, 78, 4, 12, 7, [4.5, 7], (u) => u < .8 ? 'birch' : 'pine', (x) => x < -30 || x > -6);
  plant(22, -330, -134, 44, 92, 6.5, [9, 15], leafy);
  plant(34, 78, 98, 6, 92, 4, [6, 11], (u) => u < .45 ? 'birch' : u < .6 ? 'linden' : 'spruce');
  plant(330, -215, 112, 88, 200, 6, [9, 15], leafy);
  plant(170, 96, 340, 123, 206, 6.4, [9, 15], leafy);
  plant(80, 262, 372, 5, 125, 6.5, [8, 14], shoreMix);
  plant(150, -330, -196, 90, 285, 7.5, [9, 16], leafy);
  plant(60, 196, 372, 205, 285, 8, [9, 16], leafy);
  plant(34, -320, 330, 238, 280, 10, [12, 17], leafy);
  // birches in small groups on the lower lawn, clear of the view to the tower
  for (const [x, z] of [[-76, -24], [-12, -15], [16, -17], [40, -19], [66, -26]]) for (let i = 0; i < 3; i++) { const a = x + (r() - .5) * 7, b = z + (r() - .5) * 5; if (paths.every((p) => (p[0] - a) ** 2 + (p[1] - b) ** 2 > 4)) k.tree('birch', a, gy(a, b) - .1, b, 5 + r() * 3.4, { lean: (r() - .5) * .1 }); }
  // young trees on the terrace and shrubs
  for (const s of [14, 31, 47, 78, 104]) { const p = bent.P(s, 7.6 + r() * 2); k.tree(s % 2 ? 'birch' : 'linden', p[0], gy(p[0], p[1]) - .1, p[1], 4 + r() * 1.8); }
  plant(44, -230, 92, 3.5, 40, 2.4, [4, 8], () => 'bush', (x, z, d) => x < -50 || x > 74 || d < 14);
  plant(60, -60, 82, 5.5, 10.5, 1.7, [2.6, 6], () => 'bush', (x) => abs(x - JX) > 3.4 && noise(x * .13, 7) > -.25);
  plant(26, 90, 270, 3, 6.5, 3, [3, 6], () => 'bush');
};
}
