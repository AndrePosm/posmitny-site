// Stockholm study, part 4: the bay, the year and the flight.
// Five places stand round one bay. Scrolling turns the camera once round it, and one turn is one year:
// spring dawn, summer evening, autumn, winter, and the white night of the next summer.
window.ST = window.ST || {};
{
const ST = window.ST, D = Math.PI / 180, { cl, mix, ss } = ST;
const BAY = 720;
// heading: where the camera looks from the middle of the bay to see the place
const PLACES = { riddarholmen: 0, skeppsbron: -72, albanova: -144, cityhall: -216, archipelago: -288 };
const frame = (deg, r = BAY) => { const a = deg * D; return { x: Math.sin(a) * r, z: Math.cos(a) * r, turn: a + Math.PI }; };
const FR = {}; for (const k in PLACES) FR[k] = frame(PLACES[k]);
const local = (f, p) => { const c = Math.cos(f.turn), d = Math.sin(f.turn); return [c * p[0] + d * p[2] + f.x, p[1], -d * p[0] + c * p[2] + f.z]; };
{ const o = local(FR.albanova, [177, 0, -8]); FR.sports = { x: o[0], z: o[2], turn: FR.albanova.turn }; }
FR.bay = { x: 0, z: 0, turn: 0 };
ST.frames = FR; ST.toWorld = (place, p) => local(FR[place], p);

// ---------- what gets built, in the order it is needed ----------
ST.build = () => {
  const B = ST.backdrop || {}, back = (deg, r, fn) => ({ name: 'back' + deg, ...frame(deg, r), radius: 330, far: 2600, build: fn });
  return [
    { name: 'riddarholmen', ...FR.riddarholmen, radius: 330 },
    back(31, 800, (k) => B.cliff(k, { width: 400, seed: 4 })),
    back(-37, 800, (k) => { B.city(k, { width: 400, depth: 150, rise: 26, seed: 7 }); }),
    { name: 'skeppsbron', ...FR.skeppsbron, radius: 330 },
    back(-107, 820, (k) => { B.gronalund(k); k.at(250, 0, -30, -.25, () => B.wood(k, { width: 240, seed: 3 })); }),
    { name: 'albanova', ...FR.albanova, radius: 330 },
    { name: 'sports', ...FR.sports, y: .16, radius: 130 },
    back(-184, 860, (k) => B.city(k, { width: 420, depth: 160, rise: 22, seed: 15, tall: 1 })),
    { name: 'cityhall', ...FR.cityhall, radius: 400 },
    back(-252, 860, (k) => B.wood(k, { width: 420, seed: 9 })),
    { name: 'archipelago', ...FR.archipelago, radius: 420, far: 3000 },
  ];
};

// ---------- the light and the season at each stop ----------
// sun: direction in the place's own frame (0 behind the viewer, 90 right, 180 behind the houses, 270 left), then its height, both in degrees
const DAWN = { sun: [214, -.4], snow: 0, leaf: .30, autumn: 0, ice: 0, cover: .24, high: .30, streak: .8, fog: .00016, mist: .0005, wave: .07, long: .010, gust: .3, air: 0, birds: 1, tint: [1, 1, 1] };
const GOLD = { sun: [278, 3.0], snow: 0, leaf: 1, autumn: 0, ice: 0, cover: .46, high: .8, streak: .85, fog: .00026, mist: .0001, wave: .46, long: .016, gust: .7, air: 0, birds: 1, tint: [1.12, 1, .84] };
const FALL = { sun: [290, 13], snow: 0, leaf: .86, autumn: 1, ice: 0, cover: .40, high: .5, streak: .15, fog: .00016, mist: 0, wave: .42, long: .012, gust: 1, air: .7, airKind: 1, birds: 0, tint: [1.01, 1, .98] };
const DUSK = { sun: [262, -3.4], snow: 0, leaf: .30, autumn: 1, ice: 0, cover: .42, high: .7, streak: .6, fog: .00038, mist: .0003, wave: .22, long: .014, gust: .5, air: .25, airKind: 1, birds: 0, tint: [1, 1, 1.02] };
const COLD = { sun: [226, -3.0], snow: 1, leaf: .02, autumn: 1, ice: .80, cover: .40, high: .95, streak: .9, fog: .00034, mist: .0002, wave: .05, long: .010, gust: .2, air: .22, airKind: 0, birds: 0, tint: [.98, 1, 1.03] };
const NIGHT = { ...COLD, sun: [212, -13], cover: .10, high: .1, air: .06, aurora: 1, fog: .00026 };
const PALE = { sun: [250, 3.6], snow: 0, leaf: 1, autumn: 0, ice: 0, cover: .22, high: .8, streak: .8, fog: .00014, mist: .0002, wave: .13, long: .008, gust: .25, air: 0, birds: 1, tint: [1.07, 1, .93] };
// One line for each point on the way: u, place, where the camera stands, what it looks at, lens, light, extras.
const KEYS = [
  [0.00, 'riddarholmen', [-14, 24, 300], [12, 26, 0], 38, DAWN],
  [0.30, 'riddarholmen', [-60, 13, 236], [0, 29, 0], 40, { ...DAWN, sun: [216, 1.6] }],
  [0.62, 'riddarholmen', [130, 30, 380], [330, 22, 60], 40, { ...GOLD, sun: [226, 4], leaf: .8, wave: .26, mist: .0002 }],
  [1.00, 'skeppsbron', [150, 19, 176], [-34, 27, -14], 38, GOLD, { side: 8, wide: 1.14 }],
  [1.42, 'skeppsbron', [122, 9, 134], [-20, 33, -14], 45, { ...GOLD, sun: [276, 2.2] }, { side: 9, wide: 1.12 }],
  [1.70, 'albanova', [-70, 36, 330], [-190, 20, 40], 40, { ...FALL, sun: [330, 14], leaf: 1, autumn: .35, air: .1, cover: .42 }],
  [2.00, 'albanova', [-78, 27, 190], [6, 24, -50], 38, FALL],
  [2.44, 'albanova', [-14, 24, 74], [54, 27, -50], 44, { ...FALL, sun: [286, 10] }],
  [2.72, 'sports', [-150, 52, 120], [-20, 6, -40], 40, { ...FALL, sun: [300, 9], leaf: .6 }, { plan: 1, grow: 0 }],
  [3.00, 'sports', [-98, 66, 98], [2, 2, -46], 38, { ...DUSK, sun: [280, 1], leaf: .45 }, { plan: 1, grow: 0 }],
  [3.24, 'sports', [-84, 46, 88], [4, 5, -46], 38, { ...DUSK, sun: [272, -1] }, { plan: 1, grow: 1, side: 7 }],
  [3.52, 'sports', [-62, 20, 76], [6, 8, -44], 42, DUSK, { plan: 0, grow: 1, side: 7 }],
  [3.76, 'bay', [-90, 40, -410], [-18, 20, -608], 44, { ...COLD, sun: [236, -7], snow: .85, ice: .45, air: 1, fog: .0011, mist: .0010, cover: .8 }],
  [4.00, 'cityhall', [-104, 9, 330], [-22, 34, 0], 36, COLD, { side: 9 }],
  [4.40, 'cityhall', [-40, 5, 214], [-2, 40, 0], 44, { ...COLD, sun: [222, -5.6], cover: .24, high: .6, aurora: .0 }, { side: 10, wide: 1.08 }],
  [4.62, 'cityhall', [24, 10, 268], [84, 74, 0], 50, NIGHT],
  [4.70, 'cityhall', [34, 10, 256], [98, 76, 0], 50, NIGHT],
  [4.85, 'archipelago', [150, 56, 320], [40, 22, -60], 46, { ...PALE, sun: [262, .6], snow: .1, ice: 0, leaf: .6, mist: .0005, cover: .2, aurora: 0 }],
  [5.00, 'archipelago', [-46, 48, 194], [10, 6, -40], 40, PALE],
  [5.50, 'archipelago', [-84, 13, 150], [6, 9, -90], 42, { ...PALE, sun: [224, 1.3] }],
];
const NUM = ['snow', 'leaf', 'autumn', 'ice', 'cover', 'high', 'streak', 'fog', 'mist', 'wave', 'long', 'gust', 'air', 'aurora', 'birds'];
const near = (a, b) => a + Math.round((b - a) / (2 * Math.PI)) * 2 * Math.PI; // a, turned to lie closest to b
let sunWas = null, azWas = null;
const K = KEYS.map(([u, place, pos, look, fov, L, X = {}]) => {
  const f = FR[place], p = local(f, pos), q = local(f, look), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; let az = Math.atan2(d[0], d[2]), sun = L.sun[0] * D + f.turn;
  az = azWas == null ? az : near(az, azWas); azWas = az; sun = sunWas == null ? sun : near(sun, sunWas); sunWas = sun;
  return { u, place, v: [p[0], p[1], p[2], az, Math.asin(d[1] / Math.hypot(...d)), fov * D, Math.hypot(...d)], l: [sun, L.sun[1] * D, ...NUM.map((n) => L[n] || 0), ...L.tint], kind: L.airKind || 0, plan: X.plan || 0, grow: X.grow ?? 1, side: X.side || 0, wide: X.wide || 1 };
});
ST.last = K[K.length - 1].u;
const soft = (k0, k1, t, a, b) => a + (b - a) * (t * t * (3 - 2 * t));
// Smooth path through all points, without overshoot between equal values
const path = (u, i) => { let j = 0; while (j < K.length - 2 && u > K[j + 1].u) j++; const a = K[Math.max(0, j - 1)], b = K[j], c = K[j + 1], d = K[Math.min(K.length - 1, j + 2)], h = c.u - b.u, t = cl((u - b.u) / h), s1 = (c.v[i] - b.v[i]) / h, sl = (p, q, r) => { const x = q.u - p.u || 1, y = r.u - q.u || 1, m = (q.v[i] - p.v[i]) / x, n = (r.v[i] - q.v[i]) / y; return p === q || q === r ? 0 : m * n <= 0 ? 0 : 3 * (x + y) / ((2 * y + x) / m + (y + 2 * x) / n); }, m0 = sl(a, b, c), m1 = sl(b, c, d), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b.v[i] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * c.v[i] + (t3 - t2) * h * m1 + 0 * s1; };
const lerp = (u, get) => { let j = 0; while (j < K.length - 2 && u > K[j + 1].u) j++; const b = K[j], c = K[j + 1]; return soft(b, c, cl((u - b.u) / (c.u - b.u)), get(b), get(c)); };
const segment = (u) => { let j = 0; while (j < K.length - 2 && u > K[j + 1].u) j++; const t = (u - K[j].u) / (K[j + 1].u - K[j].u); return [K[j], K[j + 1], t]; };

// ---------- the real sun over Stockholm, for the clock ----------
const SEASONS = { spring: { dec: 6, noon: 12.83, leaf: .55, autumn: 0, snow: 0, ice: 0 }, summer: { dec: 23.4, noon: 12.83, leaf: 1, autumn: 0, snow: 0, ice: 0 }, autumn: { dec: -7, noon: 12.6, leaf: .8, autumn: 1, snow: 0, ice: 0 }, winter: { dec: -23.4, noon: 11.77, leaf: .02, autumn: 1, snow: 1, ice: .8 } };
const LAT = 59.33 * D;
// dec and noon (the clock time of the highest sun) may be passed on their own, so a change of season can glide
ST.elevation = (h, season, dec = SEASONS[season].dec, noon = SEASONS[season].noon) => { const d = dec * D, e = Math.asin(Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos((h - noon) * 15 * D)); return e < 0 ? e * mix(1, .5, ss(15, 23, dec)) : e; }; // the white night stays light
ST.seasons = SEASONS;

// ---------- the state of the world at a point of the way ----------
// over: { hour, season, cover } set by hand; each comes in through its weight so nothing jumps
ST.state = (u, asp, over = {}, t = 0) => {
  u = cl(u, 0, ST.last); const [a, b, tt] = segment(u), v = [0, 1, 2, 3, 4, 5, 6].map((i) => path(u, i)), l = K[0].l.map((_, i) => lerp(u, (k) => k.l[i])), o = {}; NUM.forEach((n, i) => { o[n] = l[i + 2]; });
  const tall = 1 - cl((asp - .5) / .9), home = (tt < .5 ? a : b).place.replace('bay', 'cityhall'), fr = FR[home], w = over.w || 0;
  const s = { ...o, pos: [v[0], v[1], v[2]], az: v[3], el: v[4], fov: mix(v[5], Math.min(v[5] * 1.55, 64 * D) * lerp(u, (k) => k.wide), tall), sunAz: l[0], sunEl: l[1], tint: l.slice(-3), airKind: tt < .5 ? a.kind : b.kind, home };
  // small life of a hand-held camera
  s.pos[0] += Math.sin(t * .13) * .35; s.pos[1] += Math.sin(t * .21) * .12; s.az += Math.sin(t * .11) * .0012; s.el += Math.sin(t * .17) * .0007;
  s.az -= lerp(u, (k) => k.side) * D * tall; // on a tall screen the main thing moves to the middle
  // where the picture sits: to the right of the text on a wide screen, above it on a tall one
  const text = over.text ?? 1, k = u < .30 ? ss(.05, .5, u) * .55 : 1; s.shift = [mix(-.24, 0, tall) * text * k, mix(0, -.30, tall) * text * k - mix(.24 * (1 - ss(.30, .62, u)) * text, .06, tall)];
  s.plan = [0, 1, 0, 0]; const P = lerp(u, (q) => q.plan); s.grow = lerp(u, (q) => q.grow);
  if (P > .001) { const g = FR.sports, d = [Math.cos(-.5), Math.sin(-.5)], c = g.x * d[0] + g.z * d[1]; s.planDir = d; s.plan = [c + (P < .25 ? mix(-500, -150, P / .25) : P < .9 ? mix(-150, 230, (P - .25) / .65) : 230 + 270 * (P - .9) / (1.0001 - P)), 26, P, 1]; s.air *= 1 - ss(0, .5, P); }
  s.grow = u > 2.5 && u < 3.6 ? s.grow : 1;
  if (w > 0) { const S = SEASONS[over.season], noon = over.noon ?? S.noon, el = ST.elevation(over.hour, over.season, over.dec, noon), dh = over.hour - noon, ang = (300 - 15 * dh + 17 * Math.sin(dh * 15 * D)) * D + fr.turn; s.sunEl = mix(s.sunEl, el, w); s.sunAz = mix(s.sunAz, near(ang, s.sunAz), w); for (const n of ['leaf', 'autumn', 'snow', 'ice']) s[n] = mix(s[n], S[n], w); s.cover = mix(s.cover, over.cover, w); s.aurora = mix(s.aurora, S.snow * (1 - over.cover) * .8, w); s.air = mix(s.air, S.snow ? .15 + .85 * ss(.5, .9, over.cover) : S.autumn ? .4 : 0, w); if (w > .5) s.airKind = S.snow ? 0 : 1; s.tint = s.tint.map((x) => mix(x, 1, w)); }
  { const p = local(FR.cityhall, [-26, 0, 165]); s.lead = [p[0], p[2], FR.cityhall.turn - .42, ss(3.3, 3.6, u) * (1 - ss(4.85, 4.96, u))]; }
  s.moonAz = s.sunAz + 2.7; s.moonEl = .42; const far = [s.pos[0] + Math.sin(s.az) * v[6] * .92, 0, s.pos[2] + Math.cos(s.az) * v[6] * .92]; s.focus = far; s.reach = cl(v[6] * .95, 130, 330);
  s.flock = s.birds > .3 ? [...local(fr, [30, 34, 90]), 46] : null; s.birds = s.flock; return s;
};
ST.keys = K;
}
