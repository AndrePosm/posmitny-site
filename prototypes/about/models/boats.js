// Stockholm study: boats. Each stands at the origin with its bow towards +x and the waterline at y = 0. Hulls go down to y = -1.2.
{
const ST = window.ST, S = ST.style, PI = Math.PI;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// from 0 at a pointed or round end to 1 without a crease: q how soon it is full, p how blunt the end is
const full = (x, q = 2, p = 1) => Math.pow(1 - Math.pow(1 - cl(x), q), p);
const C = {
  white: () => S('bo-white', { color: '#bfbbb0', rough: .42 }), cream: () => S('bo-cream', { color: '#b8ae95', rough: .6 }), deck: () => S('bo-deck', { color: '#80694c', rough: .8 }), roof: () => S('bo-roof', { color: '#a5a399', rough: .7 }),
  red: () => S('bo-red', { color: '#642a22', rough: .7, snow: 0 }), green: () => S('bo-green', { color: '#24483f', rough: .6, snow: 0 }), rail: () => S('bo-rail', { color: '#b9b6ac', rough: .5, snow: .3 }), wood: () => S('bo-wood', { color: '#5a3821', rough: .35, snow: .6 }), varnish: () => S('bo-varnish', { color: '#78381a', rough: .28, snow: .4 }),
  pane: () => S('bo-pane', { kind: 'glow', color: '#26303a', light: '#ffa048', power: 3.2, snow: 0 }), black: () => S('bo-black', { color: '#24262a', rough: .5 }), gold: () => S('bo-gold', { color: '#b08a3a', rough: .4, metal: .5, snow: 0 }), steel: () => S('bo-steel', { color: '#8d9194', rough: .4, metal: .4, snow: .2 }), canvas: () => S('bo-canvas', { color: '#b3ad9e', rough: .9 }), blue: () => S('bo-blue', { color: '#274a5c', rough: .5 }), awning: () => S('bo-awning', { color: '#416d74', rough: .85 }),
  port: () => S('bo-port', { kind: 'glow', color: '#28323a', light: '#ff9d45', power: 2.4, snow: 0 }), dark: () => S('bo-port-dark', { color: '#1b2126', rough: .2, snow: 0 }), glow: () => S('bo-lantern', { kind: 'glow', color: '#e6d6b4', light: '#ffc27d', power: 22, snow: 0 }),
  // rows of windows: one strip of wall is one row
  saloon: () => S('bo-saloon', { kind: 'facade', color: '#bab6ab', trim: '#99958a', bay: 1.45, floor: 2.2, base: 0, win: [1.1, .92], sill: .82, recess: .06, frame: '#5d3d27', panes: 0, surround: .03, band: 0, lit: .92, warm: .5, snow: .3 }),
  cabin: () => S('bo-cabin', { kind: 'facade', color: '#bab6ab', trim: '#99958a', bay: 1.9, floor: 2.2, base: 0, win: [.72, .72], sill: .95, recess: .06, frame: '#8f8b80', panes: 0, surround: .04, band: 0, lit: .7, warm: .42, snow: .3 }),
  bridge: () => S('bo-bridge', { kind: 'facade', color: '#bab6ab', trim: '#99958a', bay: 1, floor: 2.1, base: 0, win: [.82, .85], sill: .95, recess: .05, frame: '#5d3d27', panes: 0, surround: .02, band: 0, lit: .45, warm: .25, snow: .3 }),
  teak: () => S('bo-teak', { kind: 'facade', color: '#6a4127', trim: '#5a3722', bay: 1.5, floor: 2.3, base: 0, win: [1.15, 1.15], sill: .72, recess: .06, frame: '#45291a', panes: 0, surround: .03, band: 0, lit: .95, warm: .5, snow: .3 }),
};

// ---------- a hull from a few numbers ----------
// o: L length, B half beam, sheer(u) deck height, plan(u, h) half breadth 0..1 at station u (0 stern, 1 bow) and height h (0 keel, 1 deck), rake(u, y) shift along x by height
const hull = (o) => {
  const P = (u, h) => { const top = o.sheer(u), y = -1.2 + (top + 1.2) * h, z = o.B * Math.max(.004, o.plan(u, h)); return [(u - .5) * o.L + o.rake(u, y), y, z]; };
  const atY = (u, y) => P(u, (y + 1.2) / (o.sheer(u) + 1.2));
  return { P, atY, L: o.L, B: o.B, sheer: o.sheer };
};
// a loft whose light normals stay close to level: the shader shades steep faces as walls and others as roofs, and a flared hull must not change sides halfway up
const skin = (k, sec, st) => { const level = (n) => { const y = cl(n[1], -.33, .33), h = Math.hypot(n[0], n[2]) || 1, m = Math.sqrt(1 - y * y) / h; return [n[0] * m, y, n[2] * m]; }, quad = k.quad; k.quad = (a, b, c, d, s, o) => quad.call(k, a, b, c, d, s, { ...o, n: o.n.map(level) }); k.loft(sec, st); delete k.quad; };
// bands: [[from, to, style, rows], ...] in metres above the water; null = the deck line. st = stations
const shell = (k, H, us, bands, bul = 0) => {
  for (const [y0, y1, st, n = 1] of bands) for (const s of [1, -1]) {
    const sec = us.map((u) => Array.from({ length: n + 1 }, (_, i) => { const t = H.sheer(u) + bul, a = y0 == null ? t : Math.min(y0, t), b = y1 == null ? t : Math.min(y1, t), p = H.atY(u, a + (b - a) * i / n); return [p[0], p[1], p[2] * s]; }));
    // the outside must face out: port and starboard run through the points in opposite order
    skin(k, s > 0 ? sec.map((r) => r.slice().reverse()) : sec, st);
  }
  // the stern plate closes the first station
  const u = us[0], ys = [-1.2, 0, H.sheer(u) * .5, H.sheer(u) + bul]; for (let i = 0; i < 3; i++) { const a = H.atY(u, ys[i]), b = H.atY(u, ys[i + 1]); if (a[2] > .05 || b[2] > .05) k.quad([a[0], a[1], -a[2]], [a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]], bands[Math.min(bands.length - 1, i ? bands.length - 1 : 0)][2]); }
};
// a deck laid between the two sides, following the sheer
const deck = (k, H, us, st, dy = 0, inset = 0) => { const n = [0, 1, 0]; for (let i = 0; i < us.length - 1; i++) { const a = H.P(us[i], 1), b = H.P(us[i + 1], 1), p = Math.max(.01, a[2] - inset), q = Math.max(.01, b[2] - inset); k.quad([a[0], a[1] + dy, p], [b[0], b[1] + dy, q], [b[0], b[1] + dy, -q], [a[0], a[1] + dy, -p], st, { n, ao: [.8, .8, .8, .8] }); } };
// a flat opening on the hull side at station u and height y: a round port (n corners), or a square window when h is given
const port = (k, H, u, y, r, st, s, o = {}) => {
  const a = H.atY(u - .004, y), b = H.atY(u + .004, y), c = H.atY(u, y + .2), p = H.atY(u, y), tl = Math.hypot(b[0] - a[0], b[2] - a[2]), T = [(b[0] - a[0]) / tl, 0, (b[2] - a[2]) * s / tl], w = [c[0] - p[0], .2, (c[2] - p[2]) * s], wl = Math.hypot(...w), W = w.map((v) => v / wl), N = s > 0 ? [-T[2], 0, T[0]] : [T[2], 0, -T[0]], n = o.n || 8, out = o.out ?? .02;
  const at = (x, v, e) => [p[0] + N[0] * e + T[0] * x + W[0] * v, y + W[1] * v, p[2] * s + N[2] * e + T[2] * x + W[2] * v], face = (rx, ry, e, S1) => { const q = o.h ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, v]) => at(x * rx * s, v * ry, e)) : Array.from({ length: n }, (_, i) => { const g = i / n * PI * 2 * s; return at(Math.cos(g) * rx, Math.sin(g) * ry, e); }), sd = k.seed(), ed = k.edge; k.edge = 0; for (let i = 1; i < q.length - 1; i++) k.tri(q[0], q[i], q[i + 1], S1, { n: N, seed: sd }); k.edge = ed; };
  const h = o.h || r; if (o.rim) face(r + .05, h + .05, out * .6, o.rim); face(r, h, out + (o.rim ? .012 : 0), st);
};
// a house on deck: straight sides, a front that is rounded by a few facets, windows on the long sides. Returns the footprint
const house = (k, x0, x1, w, y, h, side, front, o = {}) => {
  const r = o.round ?? w * .35, W = w / 2, n = o.facets ?? 3, f = Array.from({ length: n + 1 }, (_, i) => { const a = PI / 2 * i / n; return [x1 - r + r * Math.sin(a), W * (1 - (r ? .55 : 0)) + W * .55 * Math.cos(a) * (r ? 1 : 0)]; }), nose = r ? f : [[x1, W]], poly = [[x0, W], ...nose, ...nose.slice().reverse().map(([a, b]) => [a, -b]), [x0, -W]];
  const m = poly.length; poly.forEach((p, i) => { const q = poly[(i + 1) % m], long = i === 0 || i === m - 2, L = Math.hypot(q[0] - p[0], q[1] - p[1]); k.wall(p[0], p[1], q[0], q[1], y, y + h, long ? side : i === m - 1 ? (o.back ?? front) : front, { uv: undefined, ...fit(long ? side : i === m - 1 ? (o.back ?? front) : front, L, h) }); });
  const g = ST.Kit.grow(poly, o.eave ?? .18), rf = o.roof ?? C.roof(), t = o.thick ?? .12; g.forEach((p, i) => { const q = g[(i + 1) % m]; k.quad([p[0], y + h, p[1]], [q[0], y + h, q[1]], [q[0], y + h + t, q[1]], [p[0], y + h + t, p[1]], o.edge ?? rf); }); k.cap_(g, y + h + t, rf); if ((o.eave ?? .18) > .5) k.cap_(g, y + h, rf, true); return poly;
};
// whole windows on a short wall, one floor high
const fit = (st, L, h) => { const s = ST.styleOf(st); return s.kind === 'facade' ? { uv: [0, 0, Math.max(1, Math.round(L / s.bay)) * s.bay, s.floor] } : {}; };
// a rail along points: posts and n wires
const rail = (k, pts, h, st, gap = 1.6, wires = 2, r = .022) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / gap)); for (let w = 1; w <= wires; w++) k.bar([a[0], a[1] + h * w / wires, a[2]], [b[0], b[1] + h * w / wires, b[2]], w === wires ? r * 1.3 : r * .7, st, 3); for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, p = a.map((v, c) => v + (b[c] - v) * t); k.quad([p[0] - r, p[1], p[2]], [p[0] + r, p[1], p[2]], [p[0] + r, p[1] + h, p[2]], [p[0] - r, p[1] + h, p[2]], st); } } };
const line = (k, a, b, st, r = .014) => k.bar(a, b, r, st, 3);
const both = (f) => { f(1); f(-1); };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// the blue flag with the yellow cross, on a staff that leans out over the stern
const flag = (k, x, y, s = 1) => { const b = S('bo-flag-blue', { color: '#1d4470', rough: .9, snow: 0 }), g = S('bo-flag-gold', { color: '#b8902c', rough: .9, snow: 0 }); k.bar([x, y, 0], [x - .5 * s, y + 2.1 * s, 0], .03 * s, C.wood(), 4); const Z = (u) => Math.sin(u * 5) * .10 * s, X = (u, v) => x - .5 * s + .24 * s * (1 - v) - u * 1.45 * s, Y = (u, v) => y + 2.05 * s - (1 - v) * .9 * s - u * .22 * s, us = [0, .31, .46, .75, 1], vs = [0, .4, .6, 1]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.quad([X(us[i], vs[j]), Y(us[i], vs[j]), Z(us[i])], [X(us[i + 1], vs[j]), Y(us[i + 1], vs[j]), Z(us[i + 1])], [X(us[i + 1], vs[j + 1]), Y(us[i + 1], vs[j + 1]), Z(us[i + 1])], [X(us[i], vs[j + 1]), Y(us[i], vs[j + 1]), Z(us[i])], i === 1 || j === 1 ? g : b); };
// a lifeboat under its canvas cover, pointed at both ends
const lifeboat = (k, L, B, D, out, o) => {
  const n = o.n ?? 6, us = span(0, 1, n), half = (u) => B * Math.pow(Math.sin(PI * cl(u, .02, .98)), .62), sh = (u) => D * (1 + .28 * (2 * u - 1) ** 2), X = (u, h) => (u - .5) * L * (.9 + .1 * h), keel = (u) => D * .55 * Math.max(0, u - .7) / .3 * .7, ring = (u) => { const w = half(u), t = sh(u), b = keel(u); return [[X(u, 1), t, w], [X(u, .6), b + (t - b) * .4, w * .82], [X(u, .2), b, w * .12]]; };
  const R = us.map(ring); both((s) => { const m = R.map((r) => r.map((p) => [p[0], p[1], p[2] * s])); skin(k, s > 0 ? m : m.map((r) => r.slice().reverse()), out); });
  for (let i = 0; i < n; i++) both((s) => { const a = R[i][0], b = R[i + 1][0], c = [a[0], a[1] + .28 * B, 0], d = [b[0], b[1] + .28 * B, 0]; s > 0 ? k.quad(a, b, d, c, o.cover) : k.quad([b[0], b[1], -b[2]], [a[0], a[1], -a[2]], c, d, o.cover); });
};
// Boats open chunks of their own; afterwards the chunk of the place goes on. The small ones cast no shadow: the shadow map is too coarse for a hull half a metre high
const build = (f) => (k) => { const c = k.cur, { name, near, refl, shadow, group } = c, two = c.twoSided; f(k, { solid: (n, o) => k.chunk('boat-' + n, { group, near, ...o }), fine: (n, far = 220) => k.chunk('boat-' + n + '-fine', { near: Math.min(near, far), refl: false, shadow: false, twoSided: true, group }) }); k.chunk(name, { near, refl, shadow, group, twoSided: two }); };

// ---------- the archipelago steamer: 34 m, two decks, tall funnel, wheelhouse in front ----------
const steamer = build((k, go) => {
  const L = 34, H = hull({ L, B: 3.5, sheer: (u) => 1.75 + 1.35 * Math.max(0, u - .45) ** 2 / .3 + .5 * Math.max(0, .3 - u) ** 2 / .09, rake: (u, y) => .28 * Math.max(0, y) * ss(.86, 1, u) - .22 * Math.max(0, y) * ss(.12, 0, u), plan: (u, h) => full((1 - u) / .52, 1.7 + .9 * h) * full((u + .001) / .3, 2.6, .5) * (.74 + .26 * Math.pow(h, .55)) });
  const us = [0, .004, .012, .026, .045, .075, .115, .17, .25, .36, .47, .57, .64, .7, .76, .82, .87, .91, .945, .97, .988, 1], W = C.white();
  go.solid('steamer'); shell(k, H, us, [[-1.2, .22, C.red()], [.22, .3, W], [.3, null, W, 4]]); deck(k, H, us, C.deck());
  both((s) => { // rubbing strake and gold line
    const p = (u, y, o) => { const a = H.atY(u, y); return [a[0], y, (a[2] + o) * s]; }; for (let i = 1; i < us.length - 1; i++) { const a = us[i], b = us[i + 1], ya = H.sheer(a), yb = H.sheer(b), q = [p(a, ya - .16, .06), p(b, yb - .16, .06), p(b, yb + .02, .06), p(a, ya + .02, .06)]; s > 0 ? k.quad(...q, C.wood()) : k.quad(q[1], q[0], q[3], q[2], C.wood()); }
    for (let i = 0; i < 15; i++) port(k, H, .16 + i * .05, .98 + .25 * Math.max(0, i - 10) / 5, .17, i % 4 === 2 ? C.dark() : C.port(), s, { rim: C.steel() });
    port(k, H, .915, 1.95, .24, C.black(), s, { rim: C.steel(), n: 6 }); // the hawse
  });
  // main deck saloon, upper deck saloon, wheelhouse
  const d1 = 1.72, h1 = 2.25; house(k, -13.2, 9, 5.5, d1, h1, C.saloon(), C.cabin(), { eave: .55, roof: C.deck(), edge: W, thick: .14, round: 2.6, facets: 4 });
  const d2 = d1 + h1 + .14, h2 = 2.05; house(k, -8.6, 6.6, 4.3, d2, h2, C.saloon(), C.saloon(), { eave: .5, roof: C.roof(), edge: W, round: 1.6, facets: 3 });
  // the after deck has an awning on posts
  k.box(-11.3, d2 + 2.02, 0, 5.6, .07, 5.4, C.canvas()); both((s) => { for (let i = 0; i < 4; i++) k.bar([-14 + i * 1.8, d2, s * 2.62], [-14 + i * 1.8, d2 + 2.02, s * 2.62], .035, C.rail(), 4); });
  const d3 = d2 + h2 + .12; house(k, 2.6, 6.3, 3.1, d3, 2.05, C.bridge(), C.bridge(), { eave: .28, roof: C.roof(), edge: C.wood(), round: .9, facets: 2 });
  k.box(4.6, d3 - .02, 0, 2, .08, 6.2, W); both((s) => k.box(4.6, d3 + .06, s * 3.02, 2, .85, .07, C.wood())); // bridge wings
  // funnel, leaning a little aft
  k.at(-1.2, d3, 0, 0, () => k.tilt(0, .07, () => { k.at(0, 0, 0, 0, () => { k.lathe(0, 0, [[.95, 0], [.95, .35], [.72, .4], [.70, 3.0]], 12, C.cream()); k.lathe(0, 0, [[.705, 3.0], [.70, 3.45]], 12, C.blue()); k.lathe(0, 0, [[.70, 3.45], [.76, 3.5], [.76, 3.68], [.6, 3.7], [.55, 3.3]], 12, C.black()); k.cap_(ST.Kit.ring(0, 0, .6, 12), 3.5, C.black()); }, [1.25, 1, 1]); }));
  k.bar([-.05, d3, .42], [-.4, d3 + 3.2, .42], .06, C.gold(), 5); // steam pipe
  both((s) => { for (const x of [-4.6, .6]) { k.lathe(x, s * 1.2, [[.16, d3], [.16, d3 + .9], [.3, d3 + 1.05], [.3, d3 + 1.3], [0, d3 + 1.35]], 7, W); } });
  // skylight, life rafts, lifeboats on davits
  k.gable(-6.4, 0, 2.6, 1.3, d3, .5, C.wood()); both((s) => { k.at(-5.9, d3 + .32, s * 1.95, 0, () => lifeboat(k, 4.6, .72, .62, W, { cover: C.canvas(), n: 6 })); for (const x of [-7.6, -4.2]) k.path([[x, d3 - .1, s * 1.15], [x, d3 + 1.3, s * 1.3], [x, d3 + 1.75, s * 1.95]], .05, C.rail(), 4); });
  both((s) => { for (let i = 0; i < 5; i++) { const x = -12.6 + i * 1; k.box(x, d2 + .02, s * 1.2, .5, .42, 1.5, C.wood()); } k.box(1.2, d3, s * 1.9, 1.5, .5, .5, C.red());
    k.path(span(0, 7, 7).map((i) => [4.4 + Math.cos(i / 8 * PI * 2) * .27, d3 + .5 + Math.sin(i / 8 * PI * 2) * .27, s * 3.1]), .07, S('bo-buoy', { color: '#a3472c', rough: .7 }), 4, true); for (let i = 0; i < 4; i++) { const u = .2 + i * .19, p = H.atY(u, 1); k.bar([p[0], 1.35, (p[2] + .16) * s], [p[0], .45, (p[2] + .16) * s], .15, C.canvas(), 6); } });
  // masts
  k.bar([8.3, d2, 0], [7.9, 13.2, 0], .11, C.wood(), 6, .05); k.bar([-11.2, d2, 0], [-11.6, 11.4, 0], .09, C.wood(), 6, .04); k.box(8.12, 10, 0, .3, .28, .3, C.glow());
  k.cyl(13.6, .5, .16, H.sheer(.9), H.sheer(.9) + .5, 6, C.black()); k.cyl(13.6, -.5, .16, H.sheer(.9), H.sheer(.9) + .5, 6, C.black()); k.box(12.2, H.sheer(.86) - .02, 0, 1.1, .6, .9, C.wood());
  go.fine('steamer'); const R = C.rail(), hr = (u, s, i = .08) => { const p = H.P(u, 1); return [p[0], p[1], Math.max(0, p[2] - i) * s]; };
  both((s) => { rail(k, [.78, .84, .9, .95, .985, 1].map((u) => hr(u, s)), .95, R, 1.4, 3); rail(k, [.12, .075, .045, .02, .006, 0].map((u) => hr(u, s)), .95, R, 1.3, 3); rail(k, [[-13.6, d2, s * 3.25], [6.6, d2, s * 3.25], [9, d2, s * 2.5], [9.5, d2, s * 1.5], [9.5, d2, 0]], .95, R, 1.7, 3); rail(k, [[-8.9, d3, s * 2.5], [2.4, d3, s * 2.5]], .8, R, 1.9, 2);
    line(k, [7.9, 13, 0], [6, d3, s * 2.4], R); line(k, [-11.6, 11.2, 0], [-9, d3, s * 2.4], R); });
  rail(k, [[-13.6, d2, 3.25], [-13.6, d2, -3.25]], .95, R, 1.6, 3); line(k, [7.9, 13, 0], [17.6, H.sheer(1) + .9, 0], R); line(k, [7.9, 13, 0], [-11.6, 11.2, 0], R); line(k, [-11.6, 11.2, 0], [-16.8, H.sheer(0) + 1, 0], R); k.bar([18, H.sheer(1), 0], [18.4, H.sheer(1) + 2, 0], .03, C.wood(), 4);
  flag(k, -17, H.sheer(0) + .1, 1.15);
  k.light(-11, d2 + 1.7, 0, { power: 0.5, reach: 9, glow: .7 }); k.light(11.5, d1 + 2, 0, { power: 0.37, reach: 8, glow: .6 }); k.light(8.2, 10.2, 0, { power: 0.22, reach: 8, glow: .8, color: '#ffe2b8' }); k.light(-1, d1 + 1.8, 3.4, { power: 0.31, reach: 8, glow: 0 }); k.light(-1, d1 + 1.8, -3.4, { power: 0.31, reach: 8, glow: 0 });
});

// ---------- the white motor yacht of the 1920s: 71 m, long and low ----------
const yacht = build((k, go) => {
  const L = 66, H = hull({ L, B: 5, sheer: (u) => 3.9 + 1.9 * Math.max(0, u - .35) ** 2 / .42 + .55 * Math.max(0, .3 - u) ** 2 / .09, rake: (u, y) => .72 * Math.max(-.6, y) * ss(.80, 1, u) - .62 * Math.max(-.5, y) * cl((.2 - u) / .2) ** 1.6, plan: (u, h) => full((1 - u) / .55, 1.45 + .95 * h) * full((u + .0008) / .36, 2.4, .62 - .1 * h) * (.74 + .26 * Math.pow(h, .5)) });
  const us = [0, .003, .009, .02, .035, .055, .08, .115, .16, .21, .27, .34, .41, .48, .54, .6, .65, .7, .745, .785, .82, .855, .885, .915, .94, .962, .98, .992, 1], W = C.white();
  go.solid('yacht'); shell(k, H, us, [[-1.2, .38, C.green()], [.38, .46, C.gold()], [.46, 2.32, W, 3], [2.32, 2.42, S('bo-strake', { color: '#9c988d', rough: .5, snow: 0 })], [2.42, null, W, 2]]);
  const D = (u) => H.sheer(u); deck(k, H, us, C.deck(), -.02);
  both((s) => {
    const rim = C.steel(); for (let i = 0; i < 34; i++) port(k, H, .085 + i * .0252, 1.7 + .5 * Math.max(0, i / 34 - .5), .2, (i * 7) % 5 === 1 ? C.dark() : C.port(), s, { rim });
    for (let i = 0; i < 13; i++) port(k, H, .335 + i * .0252, 3.05, .21, (i * 5) % 6 === 2 ? C.dark() : C.port(), s, { rim });
    for (const [u, n] of [[.155, 6], [.70, 6]]) for (let i = 0; i < n; i++) port(k, H, u + i * .0205, u > .5 ? 3.42 : 3.05, .46, i === 4 ? C.dark() : C.pane(), s, { h: .38, rim: C.wood() });
    port(k, H, .935, 4.1, .34, C.black(), s, { rim: C.steel() });
    // the cap rail
    for (let i = 0; i < us.length - 1; i++) { const a = H.P(us[i], 1), b = H.P(us[i + 1], 1), q = (p, o, y) => [p[0], p[1] + y, (p[2] + o) * s], e = [q(a, .05, -.14), q(b, .05, -.14), q(b, .05, .06), q(a, .05, .06)]; s > 0 ? k.quad(...e, C.wood()) : k.quad(e[1], e[0], e[3], e[2], C.wood()); }
  });
  // main deckhouse, promenade under the boat deck, upper saloon, bridge
  const d1 = 3.86, h1 = 2.35; house(k, -20.5, 17, 6.6, d1, h1, C.teak(), C.teak(), { eave: 1.25, roof: C.deck(), edge: W, thick: .16, round: 2.6, facets: 4 });
  house(k, 18.6, 25.2, 4.2, d1 + .5, 1.5, C.cabin(), W, { eave: .15, roof: C.roof(), round: 1.5, facets: 3 }); // fore cabin
  const d2 = d1 + h1 + .16, h2 = 2.15; house(k, -2.5, 12.6, 4.8, d2, h2, C.saloon(), C.bridge(), { eave: .35, roof: C.roof(), edge: W, round: 1.9, facets: 4 }); house(k, -13.8, -6.4, 4, d2, h2, C.cabin(), C.cabin(), { eave: .3, roof: C.roof(), edge: W, round: 0 });
  const d3 = d2 + h2 + .12; house(k, 6.8, 11.4, 4, d3, 2, C.bridge(), C.bridge(), { eave: .3, roof: C.roof(), edge: W, round: 1.3, facets: 3 }); k.box(8.6, d3 - .02, 0, 2.2, .1, 8.6, W); both((s) => k.box(8.6, d3 + .08, s * 4.25, 2.2, .85, .08, W));
  // awnings on the after deck and in front of the bridge
  const awn = (x0, x1, y, w, n) => { const m = 4, q = (x, i, e) => { const t = i / m * 2 - 1; return [x, y + (1 - t * t) * .34 - e * .22, -t * w / 2]; }; for (let i = 0; i < m; i++) { k.quad(q(x0, i, 0), q(x1, i, 0), q(x1, i + 1, 0), q(x0, i + 1, 0), C.awning()); k.quad(q(x0, i + 1, .15), q(x1, i + 1, .15), q(x1, i, .15), q(x0, i, .15), C.canvas()); } both((s) => { const z = w / 2 * s, f = [[x0, y - .26, z], [x1, y - .26, z], [x1, y, z], [x0, y, z]]; s > 0 ? k.quad(...f, C.awning()) : k.quad(f[1], f[0], f[3], f[2], C.awning()); for (let j = 0; j <= n; j++) k.bar([x0 + (x1 - x0) * j / n, y - 2.2, z * .985], [x0 + (x1 - x0) * j / n, y, z * .985], .035, C.rail(), 4); }); };
  awn(-31.2, -21.6, d1 + 2.65, 7, 6); awn(-20.8, -14.6, d2 + 2.3, 6.8, 4); awn(13.2, 17.4, d2 + 2.25, 5.6, 2);
  // funnel: oval, white below, blue above with a gold ring
  k.at(1.4, d3, 0, 0, () => k.tilt(0, .1, () => k.at(0, 0, 0, 0, () => { k.lathe(0, 0, [[1.28, 0], [1.24, .5], [1.05, .56], [1.02, 1.9]], 16, W); k.lathe(0, 0, [[1.025, 1.9], [1.02, 2.1]], 16, C.gold()); k.lathe(0, 0, [[1.02, 2.1], [1, 3.7]], 16, C.blue()); k.lathe(0, 0, [[1, 3.7], [1.07, 3.75], [1.07, 4], [.92, 4.02], [.9, 3.6]], 16, C.black()); k.cap_(ST.Kit.ring(0, 0, .92, 16), 3.8, C.black()); }, [1.8, 1.2, 1.2])));
  both((s) => { for (const x of [-1.6, 4.6, -5.2]) k.lathe(x, s * 1.5, [[.2, x < -5 ? d2 : d3], [.2, d3 + .8], [.4, d3 + 1], [.4, d3 + 1.35], [0, d3 + 1.4]], 8, W);
    for (const x of [-10.8, -4.4]) { k.at(x, d2 + .42, s * 3.35, 0, () => lifeboat(k, 5.6, .82, .72, W, { cover: C.canvas(), n: 7 })); for (const e of [-2, 2]) k.path([[x + e, d2, s * 2.5], [x + e, d2 + 1.7, s * 2.6], [x + e, d2 + 2.3, s * 3.35]], .06, C.rail(), 4); }
    k.box(7.5, d3 + .5, s * 3.3, .55, .55, .55, C.wood()); });
  // benches, deck chairs and skylights
  both((s) => { for (let i = 0; i < 6; i++) { k.box(-29.8 + i * 1.5, d1 + .05, s * 1.7, .7, .74, .7, C.wood()); k.box(-29.8 + i * 1.5, d1 + .05, s * 2.7, .45, .45, .45, C.canvas()); } for (let i = 0; i < 4; i++) k.box(-19.8 + i * 1.35, d2, s * 1.6, .6, .5, 1.3, C.wood()); k.box(-9.8, d3, s * .9, 2.2, .4, .8, C.wood()); }); k.gable(-4.2, 0, 2.4, 1.5, d3 - .1, .55, C.wood()); k.box(13.8, d2, 0, 1.6, .75, 1, C.wood());
  // two masts with a yard and a crow's nest light
  k.bar([20.6, d1, 0], [19.6, 21.5, 0], .19, C.cream(), 7, .06); k.bar([-13.4, d2, 0], [-14.4, 20.4, 0], .17, C.cream(), 7, .06); k.bar([20.05, 14.2, -2.4], [20.05, 14.2, 2.4], .05, C.cream(), 4); k.bar([-14.05, 14.4, -2], [-14.05, 14.4, 2], .05, C.cream(), 4); k.cyl(20.15, 0, .42, 12.2, 13, 7, C.cream()); k.box(20.4, 13.1, 0, .3, .3, .3, C.glow()); k.box(-13.7, 13, 0, .3, .3, .3, C.glow());
  // foredeck: windlass, hatch, bollards, and the bowsprit spar with its gold tip
  k.box(27.4, D(.91), 0, 1.4, .7, 1.8, C.black()); k.gable(23.8, 0, 2, 1.6, d1 + 2.1, .4, C.wood()); both((s) => { for (const u of [.88, .8, .06]) { const p = H.P(u, 1); k.cyl(p[0], (p[2] - .6) * s, .15, p[1], p[1] + .5, 6, C.black()); } });
  const tip = H.P(1, 1); k.bar([tip[0] - 2.2, tip[1] + .1, 0], [tip[0] + 2.6, tip[1] + .85, 0], .13, C.wood(), 6, .05); k.box(tip[0] + .1, tip[1] - .55, 0, .5, .5, .24, C.gold());
  go.fine('yacht'); const R = C.rail(), hr = (u, s) => { const p = H.P(u, 1); return [p[0], p[1], Math.max(0, p[2] - .06) * s]; };
  both((s) => { rail(k, us.map((u) => hr(u, s)), .95, R, 2, 3); rail(k, [[-21.4, d2, s * 4.4], [14.6, d2, s * 4.4], [16.8, d2, s * 3.4], [18.1, d2, s * 1.7], [18.1, d2, 0]], .95, R, 2, 3); rail(k, [[-2.4, d3, s * 2.6], [6.8, d3, s * 2.6]], .85, R, 2, 2);
    for (let i = 0; i <= 12; i++) { const x = -20 + i * 3.1; k.bar([x, d1, s * 4.42], [x, d1 + h1, s * 4.42], .045, R, 4); }
    for (const x of [16.8, 18, 22.6]) line(k, [19.75, 18.5, 0], [x, d1 + (x < 18.5 ? 2.5 : .6), s * 3.7], R, .026); for (const x of [-15.8, -12.2, -10.6]) line(k, [-14.3, 17.6, 0], [x, d2, s * 4.2], R, .026); });
  rail(k, [[-21.4, d2, 4.4], [-21.4, d2, -4.4]], .95, R, 2, 3); line(k, [19.6, 21.3, 0], [tip[0] + 2.4, tip[1] + .8, 0], R, .026); line(k, [19.75, 18.5, 0], [tip[0], tip[1] + .2, 0], R, .026); line(k, [19.6, 21.3, 0], [-14.4, 20.3, 0], R, .026); line(k, [-14.4, 20.2, 0], [-34.5, D(0) + 1, 0], R, .026);
  // the gangway to the quay lies along the port side; and strings of lamps under the awnings
  for (let i = 0; i < 6; i++) k.box(-29.6 + i * 1.6, d1 + 2.48, 0, .14, .14, .14, C.glow()); flag(k, H.P(0, 1)[0] + .5, D(0), 1.7);
  k.light(-26, d1 + 2.2, 0, { power: 0.62, reach: 12, glow: .8 }); k.light(-17, d2 + 1.9, 0, { power: 0.5, reach: 10, glow: .7 }); k.light(15.4, d2 + 1.9, 0, { power: 0.43, reach: 9, glow: .6 }); k.light(20.4, 13.3, 0, { power: 0.25, reach: 9, glow: 1, color: '#ffe2b8' }); k.light(-13.7, 13.2, 0, { power: 0.25, reach: 9, glow: 1, color: '#ffe2b8' });
});

// ---------- a classic wooden yacht: 11 m, varnished, tall mast, sails stowed ----------
const sailboat = build((k, go) => {
  const H = hull({ L: 9.4, B: 1.32, sheer: (u) => .8 + .46 * (u - .4) ** 2 / .36, rake: (u, y) => .95 * Math.max(-.7, y) * cl((u - .55) / .45) ** 2.2 - 1.25 * Math.max(-.5, y) * cl((.42 - u) / .42) ** 1.8, plan: (u, h) => full((1 - u) / .62, 1.5 + .7 * h) * full((u + .012) / .52, 1.9, .78 - .16 * h) * Math.pow(cl(h * .96 + .04), .42) });
  const us = [0, .02, .05, .09, .14, .2, .27, .35, .43, .51, .59, .67, .74, .81, .87, .92, .96, .985, 1], V = C.varnish(), wd = C.wood();
  go.solid('sailboat', { shadow: false }); shell(k, H, us, [[-1.2, .02, C.red(), 2], [.02, .09, C.canvas()], [.09, null, V, 3]]); deck(k, H, us, C.deck(), -.01);
  both((s) => { for (let i = 0; i < us.length - 1; i++) { const a = H.P(us[i], 1), b = H.P(us[i + 1], 1), q = (p, o, y) => [p[0], p[1] + y, (p[2] + o) * s], e = [q(a, .02, -.05), q(b, .02, -.05), q(b, .02, .06), q(a, .02, .06)], g = [q(a, .02, .06), q(b, .02, .06), q(b, -.05, .06), q(a, -.05, .06)]; s > 0 ? (k.quad(...e, wd), k.quad(...g, wd)) : (k.quad(e[1], e[0], e[3], e[2], wd), k.quad(g[1], g[0], g[3], g[2], wd)); } });
  // coachroof, cockpit, hatch
  const y = .78; house(k, -1.15, 2.1, 1.5, y, .42, V, V, { eave: .03, roof: C.canvas(), edge: wd, thick: .05, round: .7, facets: 3 }); k.box(-.7, y + .47, 0, .75, .07, .62, wd); k.box(1.1, y + .47, 0, .42, .06, .42, wd);
  both((s) => { for (let i = 0; i < 4; i++) { const x = -.75 + i * .6, a = [x - .17, y + .15, s * .757], b = [x + .17, y + .15, s * .757], c = [x + .17, y + .3, s * .757], d = [x - .17, y + .3, s * .757]; s > 0 ? k.quad(a, b, c, d, C.pane()) : k.quad(b, a, d, c, C.pane()); } });
  const cp = [[-3.2, .5], [-1.2, .62], [-1.2, -.62], [-3.2, -.5]]; k.walls(cp.slice().reverse(), y - .35, y + .16, V); k.walls(ST.Kit.grow(cp, .04), y - .02, y + .16, V); k.cap_(cp, y + .012, C.dark()); both((s) => k.quad([-3.1, y + .06, s * .28 + .16], [-1.3, y + .06, s * .32 + .18], [-1.3, y + .06, s * .32 - .18], [-3.1, y + .06, s * .28 - .16], C.deck()));
  k.bar([-3.7, y + .25, 0], [-2.7, y + .42, .06], .03, wd, 4); // tiller
  // mast, boom and the stowed mainsail; the jib lies rolled on its stay
  const m = .75, top = 13.6, spar = S('bo-spar', { color: '#8a5d33', rough: .35, snow: 0 }), sail = S('bo-sail', { color: '#b9b2a1', rough: .9 }), by = 1.75; k.bar([m, y, 0], [m - .22, top, 0], .085, spar, 7, .045); k.bar([m - .05, by, 0], [-3.7, by - .06, 0], .05, spar, 5);
  const roll = (P, R, n, st, sq = 1) => k.loft(P.map((p, i) => Array.from({ length: n }, (_, j) => { const a = -j / n * PI * 2; return [p[0], p[1] + Math.sin(a) * R[i] * sq, p[2] + Math.cos(a) * R[i]]; })), st, { close: true });
  roll([[m - .08, by + .1, 0], [m - .3, by + .26, 0], [-.6, by + .2, .02], [-1.6, by + .17, -.02], [-2.6, by + .11, .01], [-3.5, by + .04, 0], [-3.6, by + .02, 0]], [.02, .17, .16, .135, .12, .07, .01], 7, sail, 1.25);
  const bw = H.P(1, 1); k.bar([bw[0] - .3, bw[1] + .15, 0], [m - .12, 10.6, 0], .055, sail, 6, .025);
  both((s) => k.bar([m - .1, 7.4, 0], [m - .16, 7.35, s * .72], .022, spar, 4));
  k.box(m - .02, y + .55, .12, .1, .3, .05, C.gold());
  go.fine('sailboat', 130); const R = S('bo-wire', { color: '#7d8082', rough: .4, metal: .5, snow: 0 }); both((s) => { const cz = 1.2 * s; line(k, [m - .16, 7.35, s * .72], [m - .05, y + .05, cz], R, .011); line(k, [m - .2, 12.6, 0], [m - .16, 7.35, s * .72], R, .011); line(k, [m - .1, 7.4, 0], [m + .5, y + .05, cz * .98], R, .011); line(k, [m - .1, 7.4, 0], [m - .75, y + .05, cz], R, .011); line(k, [m - .2, 12, 0], [-4.4, H.sheer(.04) + .05, .5 * s], R, .011);
    rail(k, [.99, .93, .86].map((u) => { const p = H.P(u, 1); return [p[0], p[1], p[2] * .92 * s]; }), .5, C.steel(), 1, 2, .014); });
  line(k, [m - .22, top - .1, 0], [H.P(0, 1)[0] + .1, H.sheer(0) + .05, 0], R, .011); line(k, [bw[0] - .05, bw[1] + .05, 0], [m - .22, top - .15, 0], R, .011); line(k, [-3.6, by - .05, 0], [-3.4, y, .1], R, .012); line(k, [-3.65, by, 0], [m - .22, top - .2, 0], R, .008); flag(k, H.P(0, 1)[0] + .25, H.sheer(0), .48);
});

// ---------- a small motor launch, 6 m: white hull, varnished decks, a low cuddy with a raked screen ----------
const launch = build((k, go) => {
  const H = hull({ L: 5.6, B: 1.08, sheer: (u) => .62 + .36 * Math.max(0, u - .15) ** 2 / .7, rake: (u, y) => .42 * Math.max(-.6, y) * cl((u - .55) / .45) ** 2, plan: (u, h) => full((1 - u) / .66, 1.6 + .9 * h) * (.84 + .16 * ss(0, .45, u)) * (.62 + .38 * Math.pow(h, .6)) });
  const us = [0, .1, .22, .35, .48, .6, .7, .79, .87, .94, 1], V = C.varnish(), wd = C.wood(), m = 5, w = .22, fl = .08;
  go.solid('launch', { twoSided: true, shadow: false }); shell(k, H, us, [[-1.2, .07, C.green()], [.07, .11, C.canvas()], [.11, null, C.white(), 2]]);
  deck(k, H, us.slice(m), wd); deck(k, H, us.slice(0, 2), wd);
  both((s) => { for (let i = 0; i < us.length - 1; i++) { const a = H.P(us[i], 1), b = H.P(us[i + 1], 1), q = (p, d, y) => [p[0], y ?? p[1], Math.max(0, p[2] - d) * s], f = (e, st, n) => k.quad(...e, st, { n }); f([q(a, -.03), q(b, -.03), q(b, -.03, b[1] - .07), q(a, -.03, a[1] - .07)], wd, [0, .2, s]); if (i && i < m) { f([q(a, -.03), q(b, -.03), q(b, w), q(a, w)], wd, [0, 1, 0]); f([q(a, w), q(b, w), q(b, w + .03, fl), q(a, w + .03, fl)], C.cream(), [0, .1, -s]); } } });
  const x0 = H.P(us[1], 1)[0], x1 = H.P(us[m], 1)[0], z0 = H.P(us[1], 1)[2] - w, z1 = H.P(us[m], 1)[2] - w; k.quad([x0, fl, z0], [x1, fl, z1], [x1, fl, -z1], [x0, fl, -z0], C.deck(), { n: [0, 1, 0], ao: [.6, .6, .6, .6] }); k.quad([x0, fl, z0], [x0, fl, -z0], [x0, .64, -z0], [x0, .64, z0], V, { n: [1, 0, 0] });
  k.box(x0 + .28, fl, 0, .5, .36, z0 * 1.96, C.canvas()); k.box(-.75, fl, 0, .42, .36, 1.5, V); k.box(-.95, fl + .36, 0, .06, .34, 1.4, V); k.box(x1 - .12, fl, -.38, .24, .56, .5, V); k.bar([x1 - .3, .7, -.38], [x1 - .24, .72, -.38], .17, C.black(), 8);
  const y = .7, hc = .3; house(k, x1, x1 + 1.15, 1.3, y, hc, V, V, { eave: .02, roof: C.canvas(), edge: V, thick: .04, round: .55, facets: 3 }); both((s) => { for (const x of [.3, .72]) k.quad([x1 + x - .14, y + .1, s * .66], [x1 + x + .14, y + .1, s * .66], [x1 + x + .14, y + .22, s * .66], [x1 + x - .14, y + .22, s * .66], C.dark(), { n: [0, 0, s] }); });
  const g = S('bo-screen', { color: '#31444c', rough: .12, snow: 0 }), t = y + hc + .04; for (const [a, b] of [[-.62, -.02], [.02, .62]]) k.quad([x1 + .2, t, b], [x1 + .2, t, a], [x1 - .02, t + .36, a], [x1 - .02, t + .36, b], g, { n: [.85, .5, 0] }); both((s) => { k.quad([x1 + .2, t, s * .63], [x1 - .45, t, s * .66], [x1 - .45, t + .13, s * .66], [x1 - .02, t + .36, s * .63], g, { n: [0, 0, s] }); }); k.path([[x1 + .2, t, -.64], [x1 - .02, t + .37, -.64], [x1 - .02, t + .37, .64], [x1 + .2, t, .64]], .018, C.steel(), 4);
  both((s) => { for (const u of [.2, .52]) { const q = H.atY(u, .45); k.bar([q[0], .62, (q[2] + .08) * s], [q[0], .2, (q[2] + .08) * s], .075, C.canvas(), 6); } });
  go.fine('launch', 110); both((s) => rail(k, [.74, .86, .985].map((u) => { const p = H.P(u, 1); return [p[0], p[1], p[2] * .9 * s]; }), .3, C.steel(), .7, 1, .014)); flag(k, -2.72, .62, .42);
});

// ---------- a rowing boat, 4 m, with its oars shipped ----------
const rowboat = build((k, go) => {
  const out = S('bo-row', { color: '#6b4327', rough: .55 }), ins = S('bo-row-in', { color: '#84613c', rough: .8 }), y = -.14; go.solid('rowboat', { twoSided: true, shadow: false });
  const L = 3.9, half = (u) => .7 * full((1 - u) / .7, 2.1) * (.66 + .34 * ss(0, .5, u)), sh = (u) => .5 + .2 * (u - .42) ** 2 / .33, bot = (u) => .2 * Math.max(0, u - .72) ** 2 / .08, us = [0, .14, .3, .46, .62, .76, .87, .95, 1], X = (u, v) => (u - .5) * L + (v - 1) * .5 * cl((u - .6) / .4) + (1 - v) * .1 * cl(1 - u * 4), V = [0, .18, .5, 1], Z = [.0, .62, .88, 1], P = (u, i, d = 0) => { const v = V[i], b = Math.min(bot(u), sh(u) * .8); return [X(u, v), y + b + (sh(u) - b) * v + (i < 3 ? d : 0), Math.max(0, half(u) * Z[i] - d)]; };
  both((s) => { const m = us.map((u) => [3, 2, 1, 0].map((i) => { const p = P(u, i); return [p[0], p[1], p[2] * s]; })), q = us.map((u) => [3, 2, 1, 0].map((i) => { const p = P(u, i, .05); return [p[0], p[1], p[2] * s]; })); skin(k, s > 0 ? m : m.map((r) => r.slice().reverse()), out); skin(k, s > 0 ? q.map((r) => r.slice().reverse()) : q, ins);
    const g = us.map((u) => { const p = P(u, 3); return [p[0], p[1] + .01, p[2] * s]; }); for (let i = 0; i < g.length - 1; i++) { const e = (p, d) => [p[0], p[1], Math.sign(s) * Math.max(0, Math.abs(p[2]) + d)]; k.quad(e(g[i], .025), e(g[i + 1], .025), e(g[i + 1], -.05), e(g[i], -.05), out, { n: [0, 1, 0] }); } });
  for (let i = 0; i < 3; i++) { const a = P(0, i), b = P(0, i + 1); k.quad([a[0], a[1], -a[2]], [a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]], out, { n: [-1, 0, 0] }); }
  for (const u of [.08, .4, .66]) { const x = (u - .5) * L; k.box(x, y + .3, 0, .22, .035, (half(u + .03) * .78 - .02) * 2, ins); }
  both((s) => { k.bar([-1.3, y + .37, s * .16], [1.05, y + .42, s * .22], .02, ins, 4); k.quad([-1.75, y + .37, s * .09], [-1.75, y + .37, s * .22], [-1.25, y + .38, s * .19], [-1.25, y + .38, s * .13], ins, { n: [0, 1, 0] }); });
});
ST.boats = { steamer, yacht, sailboat, launch, rowboat };
}
