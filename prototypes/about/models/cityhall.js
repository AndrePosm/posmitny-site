// Stockholm City Hall, seen from the water in front of it, with Norr Malarstrand running away to the left,
// Vasterbron far off and the railway bridge on the right.
// The building has its own frame: origin under the middle of the tower, +z = the south front, +x = the east front.
{
const ST = window.ST, Kit = ST.Kit, S = ST.style, TAU = Math.PI * 2;
ST.models.cityhall = (k) => {
  const R = k.rnd, TX = 45, TZ = 0, TURN = -64 * Math.PI / 180, G = 3; // tower foot, turn of the building, height of the terrace
  // Uplight fades with height in the shader. This gives the power that leaves the wanted light t at height y.
  const up = (y, t) => Math.min(98, t * Math.exp(Math.max(y - 1, 0) * .055));
  const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // ---------- materials ----------
  const BR = '#69402f', BRT = '#7a4c39', FR = '#3b3027', WARM = '#ffc286';
  const brick = { kind: 'facade', color: BR, trim: BRT, tex: 'brick', rough: .88, frame: FR, light: WARM, band: 0, snow: .7 };
  const blind = (y, t, o = {}) => S(`ch-brick-${Math.round(y * 10)}-${Math.round(t * 1000)}${o.id || ''}`, { ...brick, base: 400, ground: 0, bay: 5.5, power: up(y, t), ...o });
  const plainBrick = S('ch-brick', { color: BR, tex: 'brick', rough: .88 });
  const granite = S('ch-granite', { color: '#67635d', tex: 'blocks', rough: .85 }), graniteD = S('ch-granite-dark', { color: '#4d4a47', tex: 'blocks', rough: .85 }), stone = S('ch-stone', { color: '#736c62', rough: .8 });
  const pave = S('ch-pave', { kind: 'paving', color: '#777169', rough: .9 }), gravel = S('ch-gravel', { color: '#857a67', rough: .95, tex: 'stucco' }), road = S('ch-road', { color: '#4b4b4c', rough: .92 }), lawn = S('ch-lawn', { kind: 'grass', color: '#5a7038', trim: '#7d8046' }), hedge = S('ch-hedge', { kind: 'leaf', color: '#3c5129' });
  const roof = S('ch-roof', { kind: 'metal', color: '#34413d', rough: .55, metal: .6 }), roofG = S('ch-roof-green', { kind: 'metal', color: '#45645a', rough: .6, metal: .6 }), copper = S('ch-copper', { color: '#456a5d', rough: .62 }), copperD = S('ch-copper-dark', { color: '#2c3b36', rough: .55, metal: .3 }), iron = S('ch-iron', { color: '#22262a', rough: .5, metal: .5, snow: .2 });
  const gold = S('ch-gold', { kind: 'glow', color: '#b57c22', rough: .3, metal: 1, light: '#ffb23c', power: 1.9, snow: .25 }), goldB = S('ch-gold-bright', { kind: 'glow', color: '#bb852b', rough: .28, metal: 1, light: '#ffd280', power: 4.4, snow: .2 }), goldD = S('ch-gold-dim', { color: '#96692a', rough: .35, metal: 1, snow: .3 });
  const glowG = S('ch-glow-green', { kind: 'glow', color: '#4f7768', light: '#a8ffd6', power: 2.4, snow: .3 }), glowW = S('ch-glow-white', { kind: 'glow', color: '#8fa79b', light: '#e2ffee', power: 6.5, snow: 0 });
  const bronze = S('ch-bronze', { color: '#5b4a33', rough: .45, metal: .7 });
  // floodlit copper of the lantern, one style for each height
  const lan = (y, t) => S(`ch-lan-${Math.round(y)}-${Math.round(t * 100)}`, { kind: 'facade', color: '#44695b', base: 400, ground: 0, bay: 40, band: 0, light: '#5affb4', power: up(y, t * .86), rough: .6, snow: .8 });

  // ---------- small helpers ----------
  const flat = (a, b, c, d, st) => { const n = Kit.norm(a, b, c, d); n[1] > 0 ? k.quad(a, b, c, d, st) : k.quad(d, c, b, a, st); }; // always looks up
  const deck = (x0, z0, x1, z1, y, st) => k.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], st);
  const block = (x0, x1, z0, z1, y0, y1, st, top) => k.prism([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y0, y1, st, top === undefined ? st : top);
  // an upright prism whose wall pattern starts well above its foot, so the shader adds no dirt at every joint
  const tube = (x, z, r, y0, y1, n, st, r1 = r) => { const sd = k.seed(), a = Kit.ring(x, z, r, n), b = Kit.ring(x, z, r1, n); for (let i = 0; i < n; i++) { const j = (i + 1) % n, nn = (p) => { const l = Math.hypot(p[0] - x, p[1] - z); return [(p[0] - x) / l, 0, (p[1] - z) / l]; }, u = nn(a[i]), v = nn(a[j]); k.quad([a[i][0], y0, a[i][1]], [a[j][0], y0, a[j][1]], [b[j][0], y1, b[j][1]], [b[i][0], y1, b[i][1]], st, { n: [u, v, v, u], uv: [i * r, y0, (i + 1) * r, y1], seed: sd }); } };
  // a brick band that ends in a row of small hanging arches, on a wall that faces +z at z = 0
  const scallop = (x0, x1, n, y, h, out, st) => { const w = (x1 - x0) / n, r = w * .36, M = 5, sd = k.seed(), q = (a, b, c, d) => k.quad(a, b, c, d, st, { seed: sd, uv: [a[0], a[1] + 9, c[0], c[1] + 9] }); for (let i = 0; i < n; i++) { const c = x0 + (i + .5) * w, L = c - w / 2, Q = c + w / 2; q([L, y - h, out], [c - r, y - h, out], [c - r, y, out], [L, y, out]); q([c + r, y - h, out], [Q, y - h, out], [Q, y, out], [c + r, y, out]); k.quad([L, y - h - .22, 0], [c - r, y - h - .22, 0], [c - r, y - h, out], [L, y - h, out], st); k.quad([c + r, y - h - .22, 0], [Q, y - h - .22, 0], [Q, y - h, out], [c + r, y - h, out], st);
    for (let j = 0; j < M; j++) { const a = Math.PI * (1 - j / M), b = Math.PI * (1 - (j + 1) / M), A = [c + r * Math.cos(a), y - h + r * Math.sin(a)], B = [c + r * Math.cos(b), y - h + r * Math.sin(b)]; q([...A, out], [...B, out], [B[0], y, out], [A[0], y, out]); k.quad([...A, 0], [...B, 0], [...B, out], [...A, out], plainBrick); } } k.quad([x0, y, out], [x1, y, out], [x1, y + .12, 0], [x0, y + .12, 0], plainBrick); };
  const fin = (x, y, z, h, st = iron, ball = goldD, r = .09) => { k.bar([x, y, z], [x, y + h, z], r, st, 4, r * .45); if (ball != null) k.ball(x, y + h * .55, z, r * 2.6, ball, 5); };
  // one window with its frame, on a wall that faces +z at z = 0
  const win = (x, y, w, h, o = {}) => { const e = o.e ?? .2, W = w / 2 + e, st = S(`ch-win-${[w, h, o.arch ?? 1, o.lit ?? 1, o.panes ?? 2, o.warm ?? .6, o.trim || ''].join('-')}`, { kind: 'facade', color: o.trim || BRT, trim: o.trim || BRT, frame: '#2f2721', bay: w + e * 2, floor: h + e * 2, base: 0, win: [w, h], sill: e, recess: .3, surround: e, band: 0, arch: o.arch ?? 1, lit: o.lit ?? 1, warm: o.warm ?? .6, panes: o.panes ?? 2 }); k.quad([x - W, y - e, .12], [x + W, y - e, .12], [x + W, y + h + e, .12], [x - W, y + h + e, .12], st, { uv: [0, 0, w + e * 2, h + e * 2] }); };
  // a wall with round openings on slim columns, in the plane z = 0, from x = 0 to n * s
  const arcade = (n, s, pier, y0, ys, y1, t, st, inner, col) => {
    const r = (s - pier) / 2, M = 9, sd = k.seed();
    for (let i = 0; i < n; i++) { const c = (i + .5) * s, q = (xa, ya, xb, yb, top) => k.quad([xa, ya, 0], [xb, yb, 0], [xb, top, 0], [xa, top, 0], st, { uv: [xa, Math.min(ya, yb), xb, top], seed: sd }); q(c - s / 2, ys, c - r, ys, y1); q(c + r, ys, c + s / 2, ys, y1);
      for (let j = 0; j < M; j++) { const a = Math.PI * (1 - j / M), b = Math.PI * (1 - (j + 1) / M), A = [c + r * Math.cos(a), ys + r * Math.sin(a)], B = [c + r * Math.cos(b), ys + r * Math.sin(b)]; q(A[0], A[1], B[0], B[1], y1); k.quad([...A, -t], [...B, -t], [...B, 0], [...A, 0], inner); k.quad([c + (r + .22) * Math.cos(a), ys + (r + .22) * Math.sin(a), .05], [c + (r + .22) * Math.cos(b), ys + (r + .22) * Math.sin(b), .05], [B[0] + .22 * Math.cos(b), B[1] + .22 * Math.sin(b), .05], [A[0], A[1], .05], stone); } }
    for (let i = 0; i <= n; i++) { const x = i * s, z = -t / 2; k.cyl(x, z, pier * .42, y0 + .45, ys - .4, 8, col, { r1: pier * .37, top: false }); k.box(x, y0, z, pier, .45, pier, col); k.box(x, ys - .42, z, pier * 1.05, .42, t, col); }
  };
  const slope = (a, b, c, d, st) => { const n = Kit.norm(a, b, c, d), sd = k.seed(), h = Math.hypot(d[1] - a[1], d[2] - a[2]), g = Math.sign(b[0] - a[0]), i = k.v(a, n, g * a[0], 0, st, sd, 0, 0); k.v(b, n, g * b[0], 0, st, sd, 1, 0); k.v(c, n, g * c[0], h, st, sd, 1, 1); k.v(d, n, g * d[0], h, st, sd, 0, 1); k.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  // roof with its ridge along x. hl, hr: how far the ridge stops short of the ends (0 = a gable)
  const ridge = (x0, x1, zf, zb, ye, yr, hl, hr, st, wall) => { const m = (zf + zb) / 2, L = [x0 + hl, yr, m], Q = [x1 - hr, yr, m], a = [x0, ye, zf], b = [x1, ye, zf], c = [x1, ye, zb], d = [x0, ye, zb]; slope(a, b, Q, L, st); slope(c, d, L, Q, st); k.tri(d, a, L, hl ? st : wall ?? st); k.tri(b, c, Q, hr ? st : wall ?? st); k.bar([L[0], yr + .08, m], [Q[0], yr + .08, m], .16, st, 4); };
  // an onion or spire from a profile, faceted like beaten copper
  const spire = (x, z, prof, n, st) => k.lathe(x, z, prof, n, st, { flat: true });
  const figure = (x, y, z, h, st) => { k.lathe(x, z, [[.26 * h, y], [.2 * h, y + .3 * h], [.13 * h, y + .55 * h], [.17 * h, y + .74 * h], [.05 * h, y + .84 * h]], 7, st); k.ball(x, y + .92 * h, z, .085 * h, st, 6); k.bar([x + .16 * h, y + .72 * h, z], [x + .24 * h, y + 1.02 * h, z + .05 * h], .035 * h, st, 4); };
  const leaf = S('ch-gold-leaf', { kind: 'glow', color: '#c08a30', rough: .26, metal: 1, light: '#ffc45a', power: 3.2, snow: .1 });
  const crown = (x, y, z, r, st) => { // an open crown: a hoop, eight tall leaves with a ball on each, small ones between
    k.lathe(x, z, [[r * .74, y], [r * .80, y + r * .10], [r * .78, y + r * .34], [r * .86, y + r * .46]], 16, st);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, big = i % 2 === 0, w = (big ? .15 : .09), H = r * (big ? 1.32 : .84), o = r * (big ? 1.13 : .98), p = (t, q, h) => [x + Math.sin(a + t) * q, y + h, z + Math.cos(a + t) * q], m = (H + r * .46) / 2; const lf = big ? leaf : st; k.quad(p(-w * .8, r * .84, r * .42), p(w * .8, r * .84, r * .42), p(w * 1.25, r * 1.0, m), p(-w * 1.25, r * 1.0, m), lf); k.tri(p(-w * 1.25, r * 1.0, m), p(w * 1.25, r * 1.0, m), p(0, o, H), lf); if (big) k.ball(...p(0, o, H + r * .08), r * .15, st, 5); }
  };

  // ================= the City Hall =================
  k.at(TX, 0, TZ, TURN, () => {
    // ---------- the great tower ----------
    k.chunk('ch-tower');
    const HW = (y) => 8.35 - (y - G) * .0128, TOP = 69.4, sd = k.seed();
    const light = (y) => .215 - .075 * step(8, 55, y) + .05 * step(55, 70, y); // warm light on the brick, a little more under the eaves
    // courses of brick, each a shade apart; only the corners count as edges in the drawn plan
    for (let y = G; y < TOP - .01; y += 1.66) { const y1 = Math.min(TOP, y + 1.66), a = HW(y), b = HW(y1), t = .955 + .09 * R(), st = blind((y + y1) / 2, light(y), { id: 't', bay: 8.35, color: ST.lin(BR).map((v) => v * t) }); for (let f = 0; f < 4; f++) k.at(0, 0, 0, f * Math.PI / 2, () => { const n = [0, .013, 1], q = (sd + f * 7000) % 65536, u = f * 40, i = k.v([-a, y, a], n, u - a, y, st, q, 0, .5); k.v([a, y, a], n, u + a, y, st, q, 1, .5); k.v([b, y1, b], n, u + b, y1, st, q, 1, .5); k.v([-b, y1, b], n, u - b, y1, st, q, 0, .5); k.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }); }
    k.prism(Kit.rect(0, 0, 17.8, 17.8), G, G + 1.5, graniteD); k.cornice(Kit.rect(0, 0, 16.7, 16.7), G + 2.2, .5, .35, granite);
    // the four faces: paired lancets under the eaves, blind niches, slits
    for (let f = 0; f < 4; f++) { const at = (y, fn) => k.at(Math.sin(f * Math.PI / 2) * HW(y), 0, Math.cos(f * Math.PI / 2) * HW(y), f * Math.PI / 2, fn);
      at(64.4, () => { win(-1.15, 62.9, .85, 3, { warm: .26 }); win(1.15, 62.9, .85, 3, { warm: .26 }); }); at(56.6, () => { win(0, 55.7, 1.1, 2, { lit: 0, panes: 0 }); });
      if (f < 2) { at(48, () => win(f ? 1.6 : -2.4, 47.5, .4, 1, { lit: 0, panes: 0, e: .1 })); at(40, () => win(f ? -1.9 : 2.6, 39.6, .4, 1, { lit: 0, panes: 0, e: .1 })); at(33, () => win(f ? 2.8 : -3.4, 32.6, .4, 1, { lit: 0, panes: 0, e: .1 })); at(26, () => win(f ? -4.4 : -4.8, 25.4, .4, 1, { lit: 0, panes: 0, e: .1 })); } }
    // brick ledges under the eaves
    for (const [y, o] of [[60.6, .16], [68.2, .22], [69.0, .42]]) k.cornice(Kit.rect(0, 0, HW(y) * 2, HW(y) * 2), y, .5, o, blind(y, .14, { id: 'c' }));
    for (let f = 0; f < 4; f++) k.at(Math.sin(f * Math.PI / 2) * HW(67.5), 0, Math.cos(f * Math.PI / 2) * HW(67.5), f * Math.PI / 2, () => { scallop(-7.55, 7.55, 13, 68, .75, .24, blind(68, .15, { id: 'c' })); for (const s of [-1, 1]) { const x = s * 4.6; k.box(x, 58.2, .08, 2.2, .22, .3, plainBrick); } });
    // south face: the oriel with its green spirelet and the long window under it
    k.at(0, 0, HW(16), 0, () => { win(0, 7.4, 1.15, 9.2, { arch: .6, warm: .19, panes: 2 }); k.lathe(0, .1, [[.05, 5.4], [.9, 6.6], [1.05, 7.0]], 8, stone, { flat: true }); for (const s of [-1, 1]) k.box(s * .95, 7, .25, .3, 10.4, .4, stone); const p = Kit.ring(0, .35, 1.55, 8, Math.PI / 8); k.prism(p, 17.4, 17.9, bronze); k.walls(Kit.ring(0, .35, 1.3, 8, Math.PI / 8), 17.9, 20.2, bronze); k.cornice(p, 20.6, .4, .3, copper); spire(0, .35, [[1.75, 20.5], [1.05, 22.2], [.75, 24.6], [.42, 27.2], [.06, 30.2]], 8, roofG); fin(0, 30, .35, 3.2); });
    // east face: the tall pair of windows with a stone gable, and the entrance porch
    k.at(HW(14), 0, 0, Math.PI / 2, () => { for (const s of [-1, 1]) win(s * 1.05, 7.8, 1.15, 12.2, { arch: .8, warm: .21, panes: 2 }); for (const s of [-1, 0, 1]) { k.box(s * 2.08, 7.2, .2, .34, 14.6 + (s ? 0 : 1.4), .45, stone); fin(s * 2.08, 21.6 + (s ? 0 : 1.6), .2, 2.2, stone, null, .13); } k.box(0, 7, .3, 4.8, .5, .7, stone); k.box(0, 20.9, .2, 4.4, .35, .5, stone);
      k.box(0, G, 1.6, 5.6, .35, 3.6, granite); for (const s of [-1, 1]) { k.cyl(s * 2.2, 2.9, .22, G + .3, 6.4, 8, stone, { top: false }); } k.box(0, 6.4, 1.5, 5.2, .45, 3.4, copperD); k.hip(0, 1.5, 5.2, 3.4, 6.85, 1.1, roofG, { over: .2 }); win(0, G + .3, 2.2, 2.9, { arch: .7, warm: .28, panes: 1 }); for (const s of [-1, 1]) figure(s * 2.2, 6.9, 2.9, 1.3, goldD); });
    // ---------- eaves, skirt and corner rods ----------
    k.chunk('ch-lantern');
    const E = 8.9, sk = [[E, 69.9], [7.5, 70.9], [6.1, 72.2], [5.2, 73.9]]; { const sq = Kit.rect(0, 0, HW(69) * 2 + .5, HW(69) * 2 + .5); sq.forEach((p, i) => { const q = sq[(i + 1) % 4], g = Kit.rect(0, 0, E * 2, E * 2), a = g[i], b = g[(i + 1) % 4]; k.quad([p[0], 69.2, p[1]], [q[0], 69.2, q[1]], [b[0], 69.7, b[1]], [a[0], 69.7, a[1]], blind(69, .2, { id: 'e' })); k.quad([a[0], 69.7, a[1]], [b[0], 69.7, b[1]], [b[0], 69.95, b[1]], [a[0], 69.95, a[1]], copperD); }); }
    // the skirt goes from the square of the tower to the round of the lantern
    { const N = 32, pt = (i, j) => { const a = i / N * TAU, [r, y] = sk[j], m = j / (sk.length - 1), c = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), q = r * ((1 - m) / c + m); return [Math.sin(a) * q, y, Math.cos(a) * q]; }; for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) k.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), roof); }
    for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { k.box(i * 8.2, 69.9, j * 8.2, .55, 1.3, .55, copperD); k.bar([i * 8.2, 71.2, j * 8.2], [i * 8.2, 77.6, j * 8.2], .15, copperD, 5, .06); k.ball(i * 8.2, 74.2, j * 8.2, .22, goldD, 6); k.ball(i * 8.2, 77.7, j * 8.2, .24, gold, 6); }
    // ---------- first tier: a low open gallery ----------
    k.lathe(0, 0, [[5.2, 73.6], [5.9, 74.2], [6.15, 74.7], [5.9, 74.95]], 32, copperD); k.lathe(0, 0, [[5.9, 74.95], [4.3, 75]], 32, roof); tube(0, 0, 4.25, 74.9, 77.2, 24, lan(76, .05));
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; tube(Math.sin(a) * 5.45, Math.cos(a) * 5.45, .17, 74.95, 76.9, 6, lan(76, .1)); }
    k.lathe(0, 0, [[5.2, 76.9], [5.75, 77], [5.95, 77.5]], 32, copperD); k.lathe(0, 0, [[5.95, 77.5], [5.95, 77.75], [3.0, 77.95]], 32, copper);
    for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; k.bar([Math.sin(a) * 5.75, 77.7, Math.cos(a) * 5.75], [Math.sin(a) * 5.75, 78.5, Math.cos(a) * 5.75], .07, copper, 4); } k.path(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [Math.sin(a) * 5.75, 78.55, Math.cos(a) * 5.75]; }), .09, copper, 4, true);
    for (let i = 0; i < 4; i++) { const a = (i + .5) * Math.PI / 2; k.at(Math.sin(a) * 6.5, 0, Math.cos(a) * 6.5, a, () => { k.box(0, 71.5, 0, 1.1, 3.9, 1.1, copperD); figure(0, 75.4, 0, 3.1, goldD); }); } // the four figures
    // ---------- second tier: tall piers with columns, open to the sky, a bell inside ----------
    k.cyl(0, 0, 2.6, 77.8, 78.3, 20, copper, { top: S('ch-lamp-floor', { kind: 'glow', color: '#8fa79b', light: '#e2ffee', power: 4.5, snow: 0 }) });
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; k.at(Math.sin(a) * 3.35, 0, Math.cos(a) * 3.35, a, () => {
      for (let j = 0; j < 8; j++) { const y0 = 78 + j * 1.175, y1 = y0 + 1.175, t = .92 - j * .062, gl = S('ch-inner' + j, { kind: 'glow', color: '#4f7768', light: j < 3 ? '#d0ffe8' : '#9dffd0', power: 2.9 * .72 ** j + .3, snow: 0 }); const w = .56, d = .55, st = lan((y0 + y1) / 2, t); k.wall(-w, d, w, d, y0, y1, st, { uv: [0, y0, 1, y1] }); k.quad([w, y0, d], [w, y0, -d], [w, y1, -d], [w, y1, d], gl); k.quad([-w, y0, -d], [-w, y0, d], [-w, y1, d], [-w, y1, -d], gl); k.quad([w, y0, -d], [-w, y0, -d], [-w, y1, -d], [w, y1, -d], gl);
        for (const s of [-1, 1]) tube(s * .4, .84, .24, y0, y1, 7, lan((y0 + y1) / 2, t * 1.1)); }
      k.box(0, 77.9, .5, 1.35, .5, 1.5, copper); k.box(0, 87.1, .45, 1.4, .5, 1.5, copper); }); }
    { const ring = Kit.ring(0, 0, 4.25, 8, 0), inn = Kit.ring(0, 0, 3.0, 8, 0); k.walls(ring, 87.4, 88.9, lan(88, .5), { uv: [0, 9, 3, 10] }); inn.forEach((p, i) => { const q = inn[(i + 1) % 8]; k.quad([q[0], 86.2, q[1]], [p[0], 86.2, p[1]], [p[0], 88.9, p[1]], [q[0], 88.9, q[1]], glowG); const a = ring[i], b = ring[(i + 1) % 8]; k.quad([p[0], 87.4, p[1]], [q[0], 87.4, q[1]], [b[0], 87.4, b[1]], [a[0], 87.4, a[1]], glowG); }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.at(Math.sin(a) * 3.7, 0, Math.cos(a) * 3.7, a, () => { for (const s of [1, -1]) { let q = null; for (let j = 0; j <= 5; j++) { const t = j / 5 * Math.PI / 2, p = [s * 1.02 * Math.cos(t), 86.4 + 1.02 * Math.sin(t), 0]; if (q) { const c = [s * 1.02, 87.45, 0]; s > 0 ? k.tri(q, c, p, lan(87, .55)) : k.tri(c, q, p, lan(87, .55)); } q = p; } } }); }
    k.lathe(0, 0, [[1.0, 83.6], [.9, 83.9], [.62, 84.8], [.5, 85.5], [.1, 85.8]], 12, bronze); k.bar([0, 85.7, 0], [0, 88, 0], .12, bronze, 4); k.bar([0, 83.2, 0], [0, 84, 0], .16, goldD, 5); k.path([[-3, 86, 0], [3, 86, 0]], .12, copperD, 4);
    k.lathe(0, 0, [[4.25, 88.6], [4.6, 88.95], [4.75, 89.2]], 32, lan(89, .4)); k.lathe(0, 0, [[4.75, 89.2], [5.8, 89.45]], 32, lan(89, .32)); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; k.at(Math.sin(a) * 5.05, 0, Math.cos(a) * 5.05, a, () => k.box(0, 89.0, 0, .3, .34, .9, copper)); } k.lathe(0, 0, [[5.8, 89.45], [6.05, 89.6], [6, 89.95]], 32, copper); k.lathe(0, 0, [[5.95, 89.95], [4.4, 90.25], [2.2, 90.5]], 32, roofG);
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; k.at(Math.sin(a) * 5.5, 0, Math.cos(a) * 5.5, a, () => k.tri([-.28, 89.95, 0], [.28, 89.95, 0], [0, 90.7, 0], copper)); }
    // ---------- the gilded cupola ----------
    { const pr = [[2.35, 90.4, 4.4], [2.28, 90.7, 3.8], [2.05, 91.1, 3.1], [1.72, 91.6, 2.5], [1.4, 92.1, 2], [1.1, 92.7, 1.6], [.88, 93.3, 1.35], [.8, 93.8, 1.7], [.9, 94.2, 2.6], [1.2, 94.65, 3.6], [1.6, 95.15, 4.4], [1.95, 95.65, 4], [2.12, 96, 1.7], [2.14, 96.5, 1.3], [1.98, 96.75, 0]]; for (let j = 0; j < pr.length - 1; j++) k.lathe(0, 0, [[pr[j][0], pr[j][1]], [pr[j + 1][0], pr[j + 1][1]]], 24, S('ch-gold' + j, { kind: 'glow', color: '#b57c22', rough: .3, metal: 1, light: pr[j][2] > 3 ? '#ffcf78' : '#ffb84a', power: pr[j][2], snow: .1 })); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.path([[2.3, 90.55], [1.74, 91.6], [1.12, 92.7], [.84, 93.6]].map(([q, y]) => [Math.sin(a) * q, y, Math.cos(a) * q]), .05, goldD, 3); } }
    k.lathe(0, 0, [[1.98, 96.75], [1.25, 97.7], [.7, 98.6], [.36, 99.6]], 16, copperD); k.ball(0, 100.1, 0, .62, goldB, 10); k.lathe(0, 0, [[.2, 100.6], [.14, 101.1]], 6, copperD); k.ball(0, 101.35, 0, .33, gold, 8); k.bar([0, 101.5, 0], [0, 103.9, 0], .1, copperD, 5, .08);
    for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, x = Math.sin(a) * 4.5, z = Math.cos(a) * 4.5; k.lathe(x, z, [[.75, 90.1], [.68, 90.6], [.42, 91.2], [.26, 91.9], [.36, 92.3], [.2, 92.7], [.04, 93.5]], 8, goldB); }
    k.light(0, 80, 0, { color: '#c9ffe2', power: 1.5, reach: .4, glow: 7 }); k.light(0, 95.4, 0, { color: '#ffe0a0', power: 1.1, reach: .4, glow: 4.5 });
    k.at(0, 0, 0, Math.PI / 2 * 0, () => { k.at(Math.sin(0) * 0, 0, HW(41) + .3, 0, () => k.light(1.2, 41, 0, { color: '#ffd9a0', power: .8, reach: .4, glow: 1.3 })); });

    // ---------- the south wing: arcade, tall windows, two rows of small arches ----------
    k.chunk('ch-south');
    const X0 = -71.2, N = 17, sp = (-8.3 - X0) / N, Zf = 7.6, Zb = -9.2, EV = 23.4;
    k.at(X0, 0, Zf, 0, () => arcade(N, sp, .8, G, 6.9, 9.6, 1.0, blind(8, .22, { id: 'a', bay: sp }), S('ch-soffit', { kind: 'glow', color: '#a8674a', light: '#ff9a48', power: .9 }), granite));
    k.wall(X0, 2.4, -8.3, 2.4, G, 9, S('ch-arcade-in', { kind: 'facade', color: '#b98f62', trim: '#8d6a48', frame: '#2f2721', tex: 'stucco', bay: sp, base: 9, floor: 3, ground: 1, win: [1.3, 2.2], arch: 1, sill: .1, surround: .2, band: 0, lit: .5, warm: .25, light: '#ffb052', power: 1.5 }));
    k.quad([X0, 8.9, 2.4], [-8.3, 8.9, 2.4], [-8.3, 8.9, Zf - 1], [X0, 8.9, Zf - 1], S('ch-arcade-top', { kind: 'glow', color: '#b98f62', light: '#ff9d45', power: 1.3 }), { n: [0, -1, 0] }); deck(X0, 2.4, -8.3, Zf + .5, G + .04, pave); k.quad([X0 + .06, G, Zf - .4], [X0 + .06, G, 2.4], [X0 + .06, 8.9, 2.4], [X0 + .06, 8.9, Zf - .4], S('ch-arcade-end', { kind: 'facade', color: '#b98f62', tex: 'stucco', base: 40, ground: 0, band: 0, light: '#ffb052', power: 1.1 }), { uv: [0, 3, 5, 9] });
    const tall = S('ch-tall', { ...brick, bay: (-8.3 - X0) / 10, floor: 8.4, base: 0, win: [1.25, 5.3], sill: 1.3, recess: .38, surround: .2, trim: '#a06a4c', arch: .45, lit: .92, warm: .16, panes: 2, power: up(13, .15) }), small = S('ch-small', { ...brick, bay: 1.8, floor: 2.7, base: 0, win: [.86, 1.4], sill: .55, recess: .28, surround: .08, arch: 1, lit: .8, warm: .19, panes: 1, power: up(20.7, .145) });
    k.wall(X0, Zf, -8.3, Zf, 9.6, 18, tall); k.wall(X0, Zf, -8.3, Zf, 18, EV, small); const run = [[X0, Zf], [-8.3, Zf]];
    for (const [y, o] of [[9.7, .14], [18.05, .12]]) { k.quad([X0, y - .3, Zf + .02], [-8.3, y - .3, Zf + .02], [-8.3, y, Zf + o], [X0, y, Zf + o], blind(y, .16, { id: 'l' })); k.quad([X0, y, Zf + o], [-8.3, y, Zf + o], [-8.3, y + .06, Zf], [X0, y + .06, Zf], plainBrick); }
    // small stone gables over the tall windows
    for (let i = 0; i < 10; i++) { const x = X0 + (i + .5) * (-8.3 - X0) / 10; k.tri([x - 1.05, 16.35, Zf + .12], [x + 1.05, 16.35, Zf + .12], [x, 17.5, Zf + .12], blind(17, .2, { id: 'g' })); }
    for (let i = 1; i < 10; i++) { const x = X0 + i * (-8.3 - X0) / 10; k.quad([x - .5, 13.2, Zf + .1], [x + .5, 13.2, Zf + .1], [x + .5, 14.5, Zf + .1], [x - .5, 14.5, Zf + .1], graniteD); k.tri([x - .5, 13.2, Zf + .1], [x, 12.5, Zf + .1], [x + .5, 13.2, Zf + .1], graniteD); }
    const eaves = (x0, x1, y, zf) => { k.quad([x0, y - .5, zf], [x1, y - .5, zf], [x1, y - .05, zf + .75], [x0, y - .05, zf + .75], blind(y, .15, { id: 'e' })); k.quad([x0, y - .05, zf + .75], [x1, y - .05, zf + .75], [x1, y + .2, zf + .8], [x0, y + .2, zf + .8], copperD); };
    k.at(0, 0, Zf, 0, () => scallop(X0, -8.3, 64, EV - .36, .22, .2, blind(23, .14, { id: 'f' }))); eaves(X0, -8.3, EV, Zf); ridge(X0, -7.9, Zf + .8, Zb - .8, EV + .18, 32, 0, 0, roof, plainBrick);
    const RZ = (Zf + Zb) / 2, RY = (z) => EV + .18 + (32 - EV - .18) * (Zf + .8 - z) / (Zf + .8 - RZ);
    for (let i = 0; i < 9; i++) { const x = X0 + 5 + i * 6.7, z = 5.4, y = RY(z); k.at(x, 0, z, 0, () => { k.tri([-.55, y, .4], [.55, y, .4], [0, y + 1.15, .4], copperD); k.quad([.55, y, .4], [.3, y + .9, -1], [0, y + 1.15, -1], [0, y + 1.15, .4], roof); k.quad([-.3, y + .9, -1], [-.55, y, .4], [0, y + 1.15, .4], [0, y + 1.15, -1], roof); }); }
    for (let i = 0; i < 6; i++) { const x = X0 + 6 + i * 10.4; k.box(x, 31.9, RZ, .5, .7, .5, copperD); fin(x, 32.5, RZ, 2.1 + (i % 2) * .5, iron, goldD, .1); }
    // the slim spire on the ridge
    k.at(-34, 0, RZ, 0, () => { k.prism(Kit.ring(0, 0, 1.35, 8, Math.PI / 8), 30.5, 33.6, roofG); k.cornice(Kit.ring(0, 0, 1.35, 8, Math.PI / 8), 33.9, .35, .3, copper); spire(0, 0, [[1.6, 33.8], [.95, 34.9], [.62, 36.6], [.3, 39.6], [.08, 43]], 8, roofG); fin(0, 42.8, 0, 3.4, iron, gold, .08); k.ball(0, 46.2, 0, .32, gold, 6); });
    k.wall(-8.3, Zb, X0, Zb, G, EV, S('ch-court', { ...brick, bay: 4.4, floor: 4.4, base: 5.6, win: [1.2, 2.6], lit: .4, warm: .5, arch: .4, surround: .1, power: .1 }));

    // ---------- the west pavilion and its ornate turret ----------
    k.chunk('ch-west');
    const pv = Kit.rect(-75.8, 2.6, 9.4, 12.6), pw = S('ch-pav', { ...brick, bay: 4.7, floor: 6.7, base: 0, win: [1.05, 3.6], sill: 1.6, arch: .5, lit: .6, warm: .19, panes: 2, surround: .14, power: up(10, .10) });
    k.walls(pv, G, 23.1, pw); k.walls(pv, 23.1, 25.4, S('ch-pav-top', { ...brick, bay: 1.9, floor: 2.3, base: 0, win: [.95, 1.35], sill: .5, arch: 1, lit: 1, warm: .25, surround: .1, panes: 0, power: up(24, .13) })); k.cornice(pv, 25.7, .5, .55, copperD);
    k.at(-75.8, 0, 2.6, 0, () => { // copper bell roof, open lantern, onion, long vane
      const sq = [[5.5, 25.6], [4.6, 26.4], [3.3, 27.4], [2.7, 28.8]], M = 24, pt = (i, j) => { const a = i / M * TAU, [r, y] = sq[j], m = j / 3, c = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), q = r * ((1 - m) / c + m), w = 1 + (1 - m) * .12 * Math.abs(Math.cos(a)); return [Math.sin(a) * q, y, Math.cos(a) * q * w]; }; for (let j = 0; j < 3; j++) for (let i = 0; i < M; i++) k.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), j ? lan(27, .6) : roofG);
      for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { k.lathe(i * 4.3, j * 5.4, [[.5, 25.7], [.38, 26.7], [.55, 27], [.1, 28.2]], 6, copper); fin(i * 4.3, 28, j * 5.4, 1.5, iron, goldD, .06); }
      k.cyl(0, 0, 2.75, 28.7, 29.3, 16, copper); for (let j = 0; j < 4; j++) k.cyl(0, 0, .95, 29.3 + j * 1.22, 30.52 + j * 1.22, 8, S('ch-inner' + (j + 1), {}), { top: false });
      for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, x = Math.sin(a) * 2.05, z = Math.cos(a) * 2.05; tube(x, z, .26, 29.3, 34, 7, lan(31, .6)); k.bar([Math.sin(a) * 2.6, 29.3, Math.cos(a) * 2.6], [Math.sin(a) * 2.6, 31.4, Math.cos(a) * 2.6], .1, copper, 4, .04); }
      k.lathe(0, 0, [[2.1, 33.8], [2.6, 34.2], [2.6, 34.5], [1.7, 34.8]], 16, copper); tube(0, 0, 1.35, 34.7, 36.1, 10, lan(35, .5)); k.lathe(0, 0, [[1.4, 36], [1.75, 36.3], [1.95, 37], [1.75, 37.9], [1.1, 38.7], [.45, 39.4], [.22, 40.4]], 14, copperD);
      k.ball(0, 40.7, 0, .4, gold, 7); k.bar([0, 41, 0], [0, 48.6, 0], .1, iron, 5, .05); k.ball(0, 44, 0, .2, goldD, 5); k.tri([0, 46.9, 0], [1.5, 47.5, .1], [0, 48, 0], gold); k.tri([1.5, 47.5, .1], [0, 46.9, 0], [0, 48, 0], gold); k.ball(0, 48.7, 0, .24, gold, 6);
      k.light(0, 31.6, 0, { color: '#c4ffe4', power: 1, reach: .4, glow: 4 }); k.light(0, 27, 6.2, { color: '#b8ffde', power: .7, reach: .4, glow: 2.4 }); });

    // ---------- the lower west wing ----------
    const lw = Kit.rect(-93, 0, 25, 14.6), LW = S('ch-office', { ...brick, color: '#593729', bay: 3.1, floor: 3.75, base: 4.6, win: [1.3, 2.0], sill: .95, arch: 0, lit: .74, warm: .17, panes: 1, frame: '#8a7d68', surround: .06, ground: 2, power: .12 });
    k.walls(lw, G, 22.6, LW); k.cornice(lw, 22.8, .45, .5, copperD); ridge(-106.1, -80, 7.9, -7.9, 22.8, 28.4, 7, 0, roof, plainBrick); for (const x of [-99, -90, -83]) k.box(x, 26, -1.6, 1.4, 4.2, .9, plainBrick); fin(-99, 28.3, 0, 2.4);

    // ---------- the east wing ----------
    k.chunk('ch-east');
    const XE = 6.8, Z1 = -8.2, Z2 = -58, n8 = 8, eb = (Z1 - Z2) / n8;
    k.wall(XE, Z1, XE, Z2, G, 9.2, S('ch-east-low', { ...brick, bay: eb, floor: 6.2, base: 0, win: [.75, 1.5], sill: 2.4, arch: .6, lit: .35, warm: .17, surround: .1, panes: 1, power: up(5, .21) }));
    k.wall(XE, Z1, XE, Z2, 9.2, 19, S('ch-east-tall', { ...brick, bay: eb, floor: 9.8, base: 0, win: [1.0, 6.6], sill: 1, recess: .42, arch: .5, trim: '#a06a4c', lit: .85, warm: .16, surround: .16, panes: 2, power: up(13.5, .15) }));
    k.wall(XE, Z1, XE, Z2, 19, EV, S('ch-east-top', { ...brick, bay: eb / 4, floor: 4.4, base: 0, win: [.72, 1.5], sill: 1.7, arch: 1, lit: .12, warm: .25, surround: .08, panes: 0, power: up(21, .15) }));
    for (let i = 0; i <= n8; i++) { const z = Z1 - i * eb, w = .55; if (i && i < n8) { k.quad([XE + .32, G, z + w], [XE + .32, G, z - w], [XE + .32, 20.1, z - w], [XE + .32, 20.1, z + w], blind(12, .17, { id: 'p', bay: 60 }), { uv: [0, G, 1.1, 20] }); for (const s of [1, -1]) s > 0 ? k.quad([XE, G, z + w], [XE + .32, G, z + w], [XE + .32, 20.1, z + w], [XE, 20.1, z + w], plainBrick) : k.quad([XE + .32, G, z - w], [XE, G, z - w], [XE, 20.1, z - w], [XE + .32, 20.1, z - w], plainBrick); k.quad([XE + .32, 20.1, z + w], [XE + .32, 20.1, z - w], [XE, 20.4, z - w], [XE, 20.4, z + w], plainBrick); } }
    k.at(XE, 0, 0, Math.PI / 2, () => { eaves(-Z1, -Z2, EV, 0); scallop(-Z1, -Z2, 48, EV - .45, .5, .2, blind(23, .15, { id: 'f' })); for (let i = 0; i < n8; i++) scallop(-Z1 + i * eb + (i ? .55 : 0), -Z1 + (i + 1) * eb - (i < 7 ? .55 : 0), 3, 20.1, .9, .3, blind(20, .16, { id: 'f' })); k.quad([-Z1, G, .4], [-Z2, G, .4], [-Z2, G + 1.1, .4], [-Z1, G + 1.1, .4], graniteD); k.quad([-Z1, G + 1.1, .4], [-Z2, G + 1.1, .4], [-Z2, G + 1.25, 0], [-Z1, G + 1.25, 0], granite); ridge(-Z1 - .4, -Z2 + .7, .8, -17.2, EV + .18, 32, 0, 8.5, roof, plainBrick);
      for (let i = 0; i < 7; i++) { const x = -Z1 + 5 + i * 6, z = -2.1, y = EV + .18 + (32 - EV - .18) * (.8 - z) / 9; k.box(x, y - .4, z + .2, .8, 1.3, 1.1, copperD); k.tri([x - .55, y + .9, z + .8], [x + .55, y + .9, z + .8], [x, y + 1.6, z + .3], roof); } for (let i = 0; i < 4; i++) fin(-Z1 + 6 + i * 11, 32, -8.2, 2.2); });
    // ---------- the corner turret at the north end ----------
    k.at(4.2, 0, -61.2, 0, () => { const p = Kit.rect(0, 0, 6.4, 6.4); k.walls(p, G, 15, S('ch-ct1', { ...brick, bay: 6.4, floor: 6, base: 0, win: [.8, 2.4], sill: 2, arch: .6, lit: .5, warm: .17, surround: .12, power: up(8, .15) })); k.walls(p, 15, 25.6, S('ch-ct2', { ...brick, bay: 3.2, floor: 5.3, base: 0, win: [.7, 1.3], sill: 2.4, arch: 1, lit: .7, warm: .20, surround: .1, panes: 0, power: up(20, .14) })); k.cornice(p, 25.8, .4, .28, blind(26, .16, { id: 'k' }));
      const q = Kit.rect(0, 0, 5.8, 5.8); k.walls(q, 25.6, 33.2, S('ch-ct3', { ...brick, bay: 5.8, floor: 7.6, base: 0, win: [1.7, 5.0], sill: 1.2, recess: .5, arch: 1, lit: 1, warm: .17, surround: .24, trim: '#a06a4c', panes: 0, power: up(29, .16) })); k.cornice(q, 33.6, .5, .8, copperD); k.cap_(Kit.rect(0, 0, 7.2, 7.2), 33.6, roofG);
      spire(0, 0, [[3.3, 33.6], [2.5, 34.6], [1.75, 35.2], [1.7, 36.6], [2.15, 36.9], [1.9, 37.4], [1.2, 38.2], [.95, 39.8], [1.15, 40.1], [.6, 41], [.22, 43.4], [.07, 45]], 8, roofG); fin(0, 44.8, 0, 3.6, iron, gold, .08); for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) k.lathe(i * 3.1, j * 3.1, [[.3, 33.6], [.2, 34.4], [.03, 35.3]], 5, goldD); });

    // ---------- behind: the hall roofs and the court, seen from above only ----------
    k.chunk('ch-back', { refl: false });
    const plain = S('ch-back-wall', { ...brick, bay: 4, floor: 4.6, base: 5, win: [1.2, 2.4], lit: .45, warm: .5, surround: .08 });
    k.walls(Kit.rect(-57, -53.2, 125, 12.6), G, 20, plain); ridge(-120.3, -6, -46.3, -60.2, 20.1, 27.5, 6, 0, roof, plain); k.walls(Kit.rect(-112.5, -26, 14, 42), G, 19.5, plain); k.at(-112.5, 0, -26, Math.PI / 2, () => ridge(-21.6, 21.6, 7.7, -7.7, 19.6, 26.4, 7, 0, roof, plain));
    k.walls(Kit.rect(-70, -28, 36, 38), G, 24, plain); k.hip(-70, -28, 36, 38, 24, 6.5, roof, { over: .6 }); for (let i = 0; i < 5; i++) k.box(-82 + i * 6, 28, -28, 3.4, 2.4, 8, plainBrick, roof); deck(-52, -47, -9, Zb, G + .03, gravel); deck(-105.5, -47, -88, -7.3, G + .03, gravel);
    k.wall(-9.2, -47, -9.2, Zb, G, EV, plain);

    // ================= terrace, garden and quay =================
    k.chunk('ch-terrace');
    const T0 = -118, T1 = 22, TS = 29, QS = 37, QE = 30, TN = -74;
    k.walls([[T0, TS], [T1, TS], [T1, TN], [T0, TN]], -2.5, G, granite); deck(T0, TN, T1, TS, G, gravel);
    // the lower quay round it
    const QY = 1.55; k.wall(T0 - 6, QS, QE, QS, -2.8, QY, granite); k.wall(QE, QS, QE, TN - 8, -2.8, QY, granite); deck(T0 - 6, TS, QE, QS, QY, pave); deck(T1, TN - 8, QE, TS, QY, pave); k.wall(T0 - 6, TS - 40, T0 - 6, QS, -2.8, QY, granite); deck(T0 - 6, TS - 40, T0, TS, QY, pave); k.wall(QE, TN - 8, T0, TN - 8, -2.8, QY, granite); deck(T0, TN - 8, T1, TN, QY, pave);
    for (const [a, b] of [[T0 - 6, -62], [-16, QE]]) { k.wall(a, QS + .12, b, QS + .12, QY - .1, QY + .22, stone); deck(a, QS - .5, b, QS + .12, QY + .22, stone); } k.wall(QE + .12, QS, QE + .12, TN - 8, QY - .1, QY + .22, stone); deck(QE - .5, TN - 8, QE + .12, QS, QY + .22, stone);
    // broad granite steps: terrace to quay, and quay into the water
    const tread = S('ch-tread', { color: '#6f695f', rough: .85, snow: .45 });
    const stairs = (x0, x1, z, y0, y1, n, run) => { const d = (y0 - y1) / n; for (let i = 0; i < n; i++) { const y = y0 - d * (i + 1), za = z + run * i, zb = z + run * (i + 1); k.quad([x0, y, za], [x1, y, za], [x1, y + d, za], [x0, y + d, za], tread, { ao: [.8, .8, 1, 1] }); deck(x0, za, x1, zb, y, tread); k.quad([x1, y1 - 2.4, zb], [x1, y1 - 2.4, za], [x1, y, za], [x1, y, zb], granite); k.quad([x0, y1 - 2.4, za], [x0, y1 - 2.4, zb], [x0, y, zb], [x0, y, za], granite); } };
    stairs(-62, -16, QS, QY, -.65, 11, .42); stairs(-48, -30, TS, G, QY, 7, .4); k.at(T1, 0, -30, Math.PI / 2, () => stairs(-5, 5, 0, G, QY, 7, .4));
    for (const [a, b] of [[T0, -49], [-29, -6], [2, T1]]) { k.box((a + b) / 2, G, TS - .35, b - a, .75, .6, granite); k.box((a + b) / 2, G + .75, TS - .35, b - a + .1, .16, .78, stone); } for (const [a, b] of [[TS, -24.5], [-35.5, TN]]) { k.box(T1 - .35, G, (a + b) / 2, .6, .75, a - b, granite); k.box(T1 - .35, G + .75, (a + b) / 2, .78, .16, a - b, stone); }
    for (const x of [-49, -29]) { k.box(x, G, TS - .35, 1.6, 1.5, 1.6, granite); figure(x, G + 1.5, TS - .35, 2.1, bronze); }
    for (const x of [-63, -15]) { k.box(x, QY, QS - .9, 1.3, 1.1, 1.3, granite); k.ball(x, QY + 1.55, QS - .9, .55, stone, 8); }
    // lawns, paths and clipped hedges
    const beds = [[-66, -52], [-46.5, -31.5], [-26, -12]]; for (const [a, b] of beds) { deck(a, 13, b, 25.4, G + .06, lawn); k.path([[a, G + .08, 13], [b, G + .08, 13], [b, G + .08, 25.4], [a, G + .08, 25.4]], .11, stone, 4, true); } deck(-112, 13, -72, 25.4, G + .06, lawn); deck(10.6, -56, 20, -35, G + .06, lawn); deck(10.6, -25, 20, -6, G + .06, lawn); deck(10.6, 2, 20, 25, G + .06, lawn);
    k.lathe(-39, 19, [[3.2, G], [3.2, G + .55], [2.8, G + .6]], 20, granite); k.lathe(-39, 19, [[2.8, G + .45], [.4, G + .46]], 20, S('ch-pool', { color: '#22343a', rough: .2 })); k.lathe(-39, 19, [[.5, G + .4], [.25, G + 1.3], [.9, G + 1.7], [.9, G + 1.8]], 10, stone); figure(-39, G + 1.7, 19, 1.4, bronze);
    for (const [x, z, w, d] of [[15.4, 26.4, 9, 1.1], [20.4, 12, 1, 24], [20.4, -15, 1, 17], [20.4, -46, 1, 20], [-91, 26.6, 40, 1], [11.2, -31, .9, 6]]) k.box(x, G, z, w, 1.05, d, hedge);
    // ---------- the Engelbrekt column ----------
    k.at(-3.5, 0, 24.4, 0, () => { k.box(0, G, 0, 4.6, .4, 4.6, granite); k.box(0, G + .4, 0, 3.4, .4, 3.4, granite); k.box(0, G + .8, 0, 2.2, 2, 2.2, graniteD); k.cornice(Kit.rect(0, 0, 2.2, 2.2), G + 2.95, .3, .2, granite); k.lathe(0, 0, [[.95, G + 2.9], [.8, G + 3.3], [.78, G + 8], [.66, 19.6]], 12, S('ch-column', { color: '#4e4742', rough: .7 })); k.lathe(0, 0, [[.66, 19.5], [.8, 19.9], [1.15, 20.6]], 8, copperD, { flat: true }); k.box(0, 20.6, 0, 2.1, .4, 2.1, copperD); figure(0, 21, 0, 3, bronze); k.bar([.75, 21.4, .1], [.75, 25, .1], .05, bronze, 4); });
    // ---------- flagpoles ----------
    k.chunk('ch-flags', { twoSided: true });
    const blue = S('ch-blue', { color: '#2c5b94', rough: .8, snow: 0 }), yel = S('ch-yellow', { color: '#d3aa35', rough: .8, snow: 0 });
    const flag = (x, z, h, g = QY) => { k.bar([x, g, z], [x, g + h, z], .1, S('ch-pole', { color: '#d0ccc2', rough: .5 }), 6, .05); k.ball(x, g + h + .12, z, .15, goldD, 5); const W = 3.8, H = 2.35, P = (u, v, o) => [x + .08 + u * W * .96, g + h - .3 - H * (1 - v) - u * .32, z + Math.sin(u * 5.2) * .28 * u + o]; const q = (u0, u1, v0, v1, st) => { for (let i = 0; i < 4; i++) { const a = u0 + (u1 - u0) * i / 4, b = u0 + (u1 - u0) * (i + 1) / 4; k.quad(P(a, v0, 0), P(b, v0, 0), P(b, v1, 0), P(a, v1, 0), st, { seed: 1 }); } }; q(0, .32, 0, .4, blue); q(0, .32, .6, 1, blue); q(.45, 1, 0, .4, blue); q(.45, 1, .6, 1, blue); q(.32, .45, 0, 1, yel); q(0, .32, .4, .6, yel); q(.45, 1, .4, .6, yel); };
    flag(-70, 32.5, 13); flag(-88, 32.5, 13); flag(26, -44, 13);
    // ---------- lamps, trees, small things ----------
    k.chunk('ch-lamps');
    for (const x of [-108, -90, -66, -50.5, -27.5]) k.lamp(x, G, 27.2, { h: 3.8 }); for (const [x, z] of [[8, 26], [19, 26.5], [18.6, -8], [18.6, -24], [18.6, -37], [18.6, -58]]) k.lamp(x, G, z, { h: 3.8 });
    for (const [x, z] of [[-60, 11], [-40, 11], [-20, 11], [10.8, -14], [10.8, -28], [10.8, -44]]) k.light(x, G + .4, z, { color: '#ffa552', power: .7, reach: 7, glow: .5 });
    for (const [x, z, h] of [[-124, 6, 24], [-129, 1, 27], [-126, -7, 25], [-133, -5, 28], [-131, -14, 26], [-138, -11, 24], [-122, -14, 23]]) k.tree('poplar', x, QY, z, h);
    for (const [x, z, h] of [[-109, 20, 9], [-99, 19, 10], [-86, 20, 9]]) k.tree('linden', x, G, z, h); for (const [x, z, h] of [[14, -70, 13], [6, -71, 15], [-6, -70, 14], [17, -80, 12], [15, -48, 7], [15, -18, 6]]) k.tree('linden', x, G - .4, z, h);
    for (let i = 0; i < 16; i++) { const e = i > 8; k.tree('bush', e ? 12 + R() * 7 : 12 + R() * 7, G, e ? -10 - R() * 44 : 3 + R() * 21, 1 + R() * 1.1); }
    k.chunk('ch-tiny', { near: 260, refl: false });
    for (const x of [-105, -92, -80]) { k.box(x, G + .42, 27.6, 2, .08, .5, stone); for (const s of [-.8, .8]) k.box(x + s, G, 27.6, .1, .42, .45, iron); } for (let i = 0; i < 12; i++) { const x = -112 + i * 12.6; if (x > -63 && x < -14) continue; k.cyl(x, QS - 1.1, .2, QY, QY + .55, 7, iron, { r1: .26 }); }
    for (let i = 0; i < 16; i++) { const low = i > 7, x = low ? -112 + R() * 138 : -66 + R() * 58, z = low ? 31 + R() * 4 : 9.4 + R() * 2.6, h = 1.62 + R() * .22, st = S('ch-coat' + i % 5, { color: ['#2a2d35', '#5a3a30', '#3d4a3f', '#6b6250', '#23222a'][i % 5], rough: .9, snow: .2 }); if (low && x > -50 && x < -28) continue; const y = low ? QY : G + .04; k.lathe(x, z, [[.17, y], [.2, y + .5 * h], [.24, y + .78 * h], [.08, y + .87 * h]], 6, st); k.ball(x, y + .93 * h, z, .12, S('ch-skin', { color: '#a98468' }), 5); }
  });
  // ---------- the Three Crowns, turned to the water ----------
  k.chunk('ch-crowns', { twoSided: true });
  k.at(TX, 0, TZ, -.36, () => { k.path([[-3.1, 105.3, -.7], [0, 104.1, 0], [3.1, 105.3, -.7]], .09, gold, 4); k.bar([0, 103.6, 0], [0, 104.2, .9], .09, gold, 4); crown(0, 103.95, .75, 1.3, gold); crown(-3.15, 105.2, -.7, 1.3, gold); crown(3.15, 105.2, -.7, 1.3, gold); });

  // ================= Norr Malarstrand =================
  // The line of the quay, walking away from the viewer. Land is on the right hand.
  const Q = [[-34, -70], [-44, -100], [-68, -155], [-116, -265], [-163, -380], [-206, -495], [-244, -610], [-306, -720], [-420, -800]], line = [];
  for (let i = 0; i < Q.length - 1; i++) { const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(Q.length - 1, i + 2)]; for (let j = 0; j < 6; j++) { const t = j / 6, f = (n) => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); line.push([f(0), f(1)]); } } line.push(Q[Q.length - 1]);
  let acc = 0; const len = line.map((p, i) => i ? acc += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0);
  const spot = (s, o) => { let i = 1; while (i < len.length - 1 && len[i] < s) i++; const a = line[i - 1], b = line[i], t = (s - len[i - 1]) / (len[i] - len[i - 1]), dx = (b[0] - a[0]) / (len[i] - len[i - 1]), dz = (b[1] - a[1]) / (len[i] - len[i - 1]); return [a[0] + (b[0] - a[0]) * t - dz * o, a[1] + (b[1] - a[1]) * t + dx * o, Math.atan2(dz, -dx)]; }; // x, z, turn of a house that faces the water
  const strip = (s0, s1, o0, o1, y0, y1, st, stepL = 24) => { for (let s = s0; s < s1 - .1; s += stepL) { const e = Math.min(s1, s + stepL), a = spot(s, o0), b = spot(e, o0), c = spot(e, o1), d = spot(s, o1); o0 === o1 ? k.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], st) : flat([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], st); } };
  const END = 800, Y = 1.7; k.chunk('ch-shore1'); const shore = (a, b) => { strip(a, b, 0, 0, -2.8, Y + .12, granite); strip(a, b, 0, 1, Y + .12, Y + .12, stone); strip(a, b, 1, 9, Y, Y, pave); strip(a, b, 9, 20, Y - .1, Y - .1, road); strip(a, b, 20, 27, Y, Y, pave); strip(a, b, 27, 340, Y, Y, S('ch-yard', { color: '#6d6a63', rough: .95, tex: 'stucco' })); };
  shore(18, 300); k.chunk('ch-shore2'); shore(300, END);
  // plaster, brick and stone of about 1900 to 1930; every house its own colour
  const HC = [['#a47d4f', '#b9ab8e', 'stucco'], ['#6f4535', '#a8957a', 'brick'], ['#aa9f86', '#bfb8a7', 'stucco'], ['#8f6248', '#b3a285', 'stucco'], ['#79766e', '#a8a397', 'blocks'], ['#b0a692', '#918672', 'stucco'], ['#634135', '#9a876f', 'brick'], ['#9d8b64', '#bab09a', 'stucco'], ['#846e5b', '#b0a48f', 'stucco'], ['#8f8c7f', '#bdb8ac', 'stucco']];
  const hs = HC.map(([c, t, tex], i) => S('ch-house' + i, { kind: 'facade', color: c, trim: t, tex, bay: 2.7 + (i % 4) * .18, floor: 3.35 + (i % 3) * .1, base: 4.3, win: [1.15 + (i % 3) * .1, 1.75], sill: .9, panes: 1 + i % 2, arch: i % 5 === 1 ? .5 : 0, pediment: i % 4 === 0 ? 1 : 0, surround: .13, ground: i % 3 === 0 ? 2 : i % 3 === 1 ? 3 : 1, lit: .42, warm: .19, frame: i % 2 ? '#d8d2c4' : '#5a4634', light: '#ffb468', power: .22 }));
  const rf = [S('ch-hroof0', { kind: 'metal', color: '#33373a', rough: .55 }), S('ch-hroof1', { kind: 'tile', color: '#6b4334', rough: .85 }), S('ch-hroof2', { kind: 'metal', color: '#465c53', rough: .6, metal: .6 }), S('ch-hroof3', { kind: 'metal', color: '#4a4039', rough: .6 })], cor = S('ch-hcornice', { color: '#a69a84', rough: .8 }), chim = S('ch-chimney', { color: '#5e4236', tex: 'brick', rough: .9 });
  ['#3a3d42', '#7d8083', '#5c2a26', '#2d3e52', '#a09d96', '#26282a'].forEach((c, i) => S('ch-car' + i, { color: c, rough: .3, metal: .3 }));
  const PART = [0, 125, 235, 345, 470]; let s = 78, i = 0, part = -1;
  while (s < 560) {
    const p = PART.findIndex((v, j) => s - 78 >= v && (j === PART.length - 1 || s - 78 < PART[j + 1])); if (p !== part) { part = p; k.chunk('ch-row' + p); }
    const w = 17 + R() * 10, d = 13.5, st = hs[(i * 3 + (i >> 2)) % 10], fl = 4 + Math.floor(R() * 2.4), [x, z, turn] = spot(s + w / 2, 27 + d / 2 + (i % 3) * .3), q = ST.styleOf(st), H = q.base + fl * q.floor, kind = ['mansard', 'gable', 'mansard', 'hip'][(i * 7 + 1) % 4], rs = rf[[0, 1, 3, 0, 2, 0, 1][i % 7]];
    k.house({ x, z, y: Y - .1, w, d, turn, floors: fl, style: st, roof: kind, roofStyle: rs, cornice: cor, chimney: chim, chimneys: 1 + (i * 3 % 5 > 1 ? 1 : 0), dormers: kind === 'mansard' ? undefined : 3, trimStyle: st });
    k.at(x, Y - .1, z, turn, () => { const v = (i * 5) % 6;
      if (v === 0 || v === 3) { const g = 6.4, y1 = H + 3.6; k.wall(-g / 2, d / 2 + .5, g / 2, d / 2 + .5, 4.4, y1, st); k.quad([g / 2, 4.4, d / 2 + .5], [g / 2, 4.4, 0], [g / 2, y1, 0], [g / 2, y1, d / 2 + .5], st); k.quad([-g / 2, 4.4, 0], [-g / 2, 4.4, d / 2 + .5], [-g / 2, y1, d / 2 + .5], [-g / 2, y1, 0], st); k.at(0, 0, d / 4 + .25, Math.PI / 2, () => k.gable(0, 0, d / 2 + .5, g, y1, 3.6, rs, { over: .25, wall: st })); }
      if (v === 1 || v === 4) { const cx = (v === 1 ? -1 : 1) * (w / 2 - 2.2); k.walls(Kit.ring(cx, d / 2 - .4, 2.6, 8, Math.PI / 8), 4.4, H + 2.4, st); k.cornice(Kit.ring(cx, d / 2 - .4, 2.6, 8, Math.PI / 8), H + 2.6, .4, .35, cor); spire(cx, d / 2 - .4, v === 1 ? [[3, H + 2.6], [2.2, H + 4.6], [1.0, H + 6], [.7, H + 7.6], [.06, H + 10.4]] : [[2.9, H + 2.5], [2.9, H + 4], [1.6, H + 5.6], [.05, H + 6.6]], 8, rs); fin(cx, H + (v === 1 ? 10.2 : 6.4), d / 2 - .4, 1.8, iron, null, .07); }
      if (v === 2) for (const bx of [-w * .26, w * .26]) { k.box(bx, 7.6, d / 2 + .6, 2.9, H - 11, 1.2, st, rs); } });
    s += w + (i % 4 === 3 ? 11 : .02); i++;
  }
  // ---------- the houses behind, plain volumes that fill the sky line and the view from above ----------
  k.chunk('ch-behind', { refl: false });
  const plainHouse = (x, z, w, d, h, turn, st, r, rh) => k.at(x, Y, z, turn, () => { k.walls(Kit.rect(0, 0, w, d), 0, h, st); k.hip(0, 0, w, d, h, rh, r, { over: .5 }); k.box(w * .2, h + rh * .4, 0, 1.6, rh * .6 + 1.6, .9, chim); if (w > 16) k.box(-w * .22, h + rh * .4, 0, 1.8, rh * .6 + 1.3, .9, chim); });
  for (let r = 0; r < 4; r++) for (let t = 96 + r * 9; t < 640; t += 25 + R() * 12) { if (R() < .1) continue; const w = 19 + R() * 8, [x, z, turn] = spot(t, 64 + r * 33 + R() * 5); if (x > -22 && z > -200 && r > 2) continue; plainHouse(x, z, w, 13, 19 + R() * 6 + r * 1.6, turn, hs[Math.floor(R() * 10)], rf[Math.floor(R() * 4)], 4 + R() * 2.4); }
  { const [x, z, turn] = spot(330, 112); k.at(x, Y, z, turn, () => { k.walls(Kit.rect(0, 0, 8, 8), 0, 34, hs[5]); k.cornice(Kit.rect(0, 0, 8, 8), 34.4, .6, .5, cor); spire(0, 0, [[4.6, 34.4], [3.4, 37], [2.2, 38.4], [2, 41], [2.5, 41.4], [1.2, 44], [.4, 50], [.06, 54]], 8, rf[2]); fin(0, 53.8, 0, 3); }); }
  // blocks north of the City Hall
  for (const [x, z, w, d, h] of [[20, -128, 30, 14, 20], [62, -112, 26, 14, 19], [98, -104, 24, 14, 21], [30, -166, 28, 14, 23], [70, -158, 32, 15, 24], [108, -148, 22, 14, 22], [48, -205, 34, 15, 25], [95, -200, 30, 15, 26], [10, -215, 26, 15, 24]]) plainHouse(x, z, w, d, h, -.42, hs[Math.floor(R() * 10)], rf[Math.floor(R() * 4)], 4.6);
  // the city goes on to the north, low and plain, only seen from the air
  k.chunk('ch-city', { refl: false, shadow: false }); { const far2 = S('ch-far-ground', { color: '#5a5852', rough: .95 }); k.cap_([[-140, -400], [900, -400], [1100, -1700], [-900, -1700], [-640, -1180]], 1.4, far2); const hill = S('ch-far-hill', { kind: 'leaf', color: '#3f4c33' }); k.terrain(-900, -2300, 1500, -1500, 24, 6, (x, z) => { const v = (z + 1900) / 400; return -2 + (1 - v * v) * (34 + 16 * Math.sin(x * .0061 + 1) + 9 * Math.sin(x * .017)); }, hill, { skip: -9 });
    for (let a = 0; a < 21; a++) for (let b = 0; b < 13; b++) { if (R() < .14) continue; const x = -560 + a * 62 + (R() - .5) * 12 - b * 5, z = -300 - b * 62 + (R() - .5) * 10; const sx = -140 + (z + 400) * .62; if (x < sx + (z > -650 ? 200 : 130) || Math.abs(x - 560) < 30 && Math.abs(z + 330) < 30) continue; if (x > -40 && x < 160 && z > -250) continue; plainHouse(x, z, 34 + R() * 16, 14 + R() * 4, 17 + R() * 9, R() < .5 ? -.42 : 1.15, hs[Math.floor(R() * 10)], rf[Math.floor(R() * 4)], 4 + R() * 2); } }
  // ---------- modern slabs further off ----------
  k.chunk('ch-modern');
  const slab = S('ch-slab', { kind: 'facade', color: '#6d625a', trim: '#8a8078', bay: 3.2, floor: 3.1, base: 3.4, win: [2.3, 1.5], sill: .9, panes: 1, surround: .04, band: .06, lit: .45, warm: .24, frame: '#8a8680' }), tow = S('ch-office-tower', { kind: 'glass', color: '#8c9296', trim: '#9aa0a2', bay: 2.4, floor: 3.6, base: 4, win: [2.1, 2.4], sill: .6, surround: .04, band: .05, lit: .7, warm: .6, frame: '#4d5356' }), tar = S('ch-tar', { color: '#44474a', rough: .9 });
  k.at(-272, Y, -742, -.2, () => { k.prism(Kit.rect(0, 0, 88, 16), 0, 27, slab, tar); k.prism(Kit.rect(2, -2, 14, 14), 27, 42, slab, tar); k.box(2, 42, -2, 6, 3, 6, tar); fin(2, 45, -2, 9); }); k.at(-196, Y, -772, -.2, () => { k.prism(Kit.rect(0, 0, 50, 22), 0, 21, tow, tar); k.prism(Kit.rect(8, -3, 26, 16), 21, 47, tow, tar); k.box(8, 47, -3, 12, 3, 8, tar); }); k.at(-130, Y, -720, -.3, () => { k.prism(Kit.rect(0, 0, 40, 15), 0, 30, slab, tar); });
  // ---------- Vasterbron: two flat steel arches ----------
  k.chunk('ch-vbron');
  const steel = S('ch-steel', { color: '#77807d', rough: .6, metal: .2 });
  k.at(-352, 0, -742, .24, () => { const Dk = (x) => 27 + 5.5 * (1 - ((x + 210) / 260) ** 2), span = (a, b, h) => { const N = 16, pt = (t, z) => { const x = a + (b - a) * t; return [x, 2.5 + h * (1 - (2 * t - 1) ** 2), z]; }; for (const z of [-7, 7]) { for (let i = 0; i < N; i++) k.bar(pt(i / N, z), pt((i + 1) / N, z), 1.5, steel, 4); for (let i = 1; i < N; i++) { const p = pt(i / N, z), y = Dk(p[0]); if (y - p[1] > 2.2) k.bar(p, [p[0], y, z], .38, steel, 4); } } };
    span(-8, -176, 24.5); span(-190, -394, 28); for (const x of [0, -183, -402]) { k.box(x, -2.5, 0, 9, 14, 22, granite); k.box(x, 11.5, 0, 4, Dk(x) - 12, 18, granite); }
    for (let x = 60; x > -520; x -= 20) { const a = Dk(x), b = Dk(x - 20), q = (z, s) => s > 0 ? k.quad([x - 20, b - 1.6, z], [x, a - 1.6, z], [x, a + 1, z], [x - 20, b + 1, z], steel) : k.quad([x, a - 1.6, z], [x - 20, b - 1.6, z], [x - 20, b + 1, z], [x, a + 1, z], steel); q(12, 1); q(-12, -1); flat([x - 20, b, 12], [x, a, 12], [x, a, -12], [x - 20, b, -12], road); if (x > 0 || x < -410) k.box(x - 10, -2, 0, 2.4, b + 1, 16, granite); }
    for (let x = 0; x > -400; x -= 58) k.light(x, Dk(x) + 7, 11, { color: '#ffbf80', power: .8, reach: 3, glow: 1.6 }); });
  // the wooded south shore beyond the bridge
  k.chunk('ch-ridge'); k.terrain(-1180, -900, -560, -480, 22, 13, (x, z) => { const u = (x + 890) / 300, v = (z + 690) / 190, m = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v); return -3 + 40 * m ** .7 + (Math.sin(x * .031) + Math.sin(z * .043 + x * .017)) * 3.4 * Math.min(1, m * 5); }, S('ch-wood', { kind: 'leaf', color: '#3a4a2c' }), { skip: -1.5 });
  // ---------- trees, lamps and boats along the quay ----------
  k.chunk('ch-shore-lamps');
  for (let t = 60, n = 0; t < 640; t += 12.5 + R() * 3, n++) { const [x, z] = spot(t, n % 2 ? 7.4 : 21.8); k.tree('linden', x, Y, z, 9 + R() * 4.5); } for (const t of [345, 351, 230]) { const [x, z] = spot(t, 6); k.tree('poplar', x, Y, z, 19 + R() * 4); }
  for (let t = 66, n = 0; t < 640; t += 24 + n * .9, n++) { const [x, z] = spot(t, 4), [x2, z2] = spot(t + 11, 21); if (t < 260) k.lamp(x, Y, z); else k.light(x, Y + 5, z, { glow: 1.1 }); k.light(x2, Y + 6.4, z2, { color: n % 3 ? '#ffb86a' : '#ffd9a8', reach: 13, glow: 1.15, power: .65 }); }
  k.chunk('ch-cars', { near: 620, refl: false }); const win2 = S('ch-carglass', { color: '#1c2226', rough: .25 });
  for (let t = 82; t < 560; t += 5.6 + (R() < .2 ? 9 : 0) + R()) { const [x, z, turn] = spot(t, 18.6), c = S('ch-car' + Math.floor(R() * 6)); k.at(x, Y - .1, z, turn, () => { k.prism(Kit.rect(0, 0, 4.3, 1.75), .28, .86, c); k.pyramid(Kit.rect(-.1, 0, 2.7, 1.6), .86, .62, win2, { over: 0 }); k.prism(Kit.rect(-.15, 0, 1.6, 1.4), .9, 1.44, win2, c); }); }
  k.chunk('ch-boats');
  const hullW = S('ch-hull', { color: '#96948c', rough: .4 }), hullB = S('ch-hull-blue', { color: '#27384c', rough: .4 }), wood = S('ch-wooddeck', { color: '#8a6440', rough: .6, tex: 'boards' }), cab = S('ch-cabin', { kind: 'facade', color: '#8d8a81', trim: '#8d8a81', bay: 1.5, floor: 2.1, base: 0, win: [1.05, .85], sill: .8, surround: .03, band: 0, panes: 0, lit: .55, warm: .4 });
  const boat = (x, z, turn, L, B, hull) => k.at(x, 0, z, turn, () => { const n = 7, sec = []; for (let i = 0; i <= n; i++) { const u = i / n, X = (u - .5) * L, b = B / 2 * Math.min(1, (1 - u ** 3.2) * 1.05) * (u < .15 ? .86 + u : 1), h = 1.25 + .7 * u * u; sec.push([[X - (1 - u) * .2, -.4, -b * .55], [X, .45, -b * .95], [X, h, -b], [X, h, b], [X, .45, b * .95], [X - (1 - u) * .2, -.4, b * .55]].map(([a, y, c]) => [a, y, c])); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = sec[i][j], b = sec[i][j + 1], c = sec[i + 1][j + 1], d = sec[i + 1][j]; k.quad(a, b, c, d, j === 2 ? wood : hull); } k.quad(sec[0][5], sec[0][4], sec[0][1], sec[0][0], hull); k.quad(sec[0][4], sec[0][3], sec[0][2], sec[0][1], hull);
    k.prism(Kit.rect(-L * .08, 0, L * .46, B * .62), 1.3, L > 14 ? 3.3 : 2.75, cab, L > 14 ? hullW : wood); if (L > 14) k.prism(Kit.rect(L * .06, 0, L * .16, B * .5), 3.35, 5.1, cab, hullW); k.bar([-L * .1, 3.3, 0], [-L * .1, L > 14 ? 8.5 : 6.4, 0], .06, iron, 4); });
  for (let t = 74, n = 0; t < 600; n++) { const L = n % 9 === 4 ? 25 : 8 + R() * 7, [x, z, turn] = spot(t + L / 2, -3.6 - (L > 20 ? 1 : 0)); boat(x, z, turn + (n % 2 ? Math.PI : 0), L, L > 20 ? 5 : 2.9, n % 3 === 1 ? hullB : hullW); t += L + 4 + R() * (n % 5 === 4 ? 60 : 16); }

  // ================= the right side: strait, railway bridge, Tegelbacken =================
  k.chunk('ch-right-ground');
  const far = S('ch-far-ground', { color: '#66635d', rough: .95 }); // back plate north of the City Hall, its east edge is the strait
  { const p = [[-20, -88], [30, -60], [128, -26], [140, -60], [150, -150], [160, -420], [-60, -420]]; for (let i = 2; i < 5; i++) { const a = p[i], b = p[i + 1]; k.quad([a[0], -2.8, a[1]], [b[0], -2.8, b[1]], [b[0], 1.6, b[1]], [a[0], 1.6, a[1]], granite); } k.quad([30, -2.8, -60], [128, -2.8, -26], [128, 1.6, -26], [30, 1.6, -60], granite); k.cap_(p, 1.6, far); }
  k.wall(150, -128, 620, -96, -2.8, 2, granite); flat([150, 2, -128], [620, 2, -96], [620, 2, -420], [150, 2, -420], far); k.quad([150, 2.05, -128], [620, 2.05, -96], [620, 2.05, -110], [150, 2.05, -142], road);
  // the low railway bridge on stone piers
  k.chunk('ch-rail');
  const conc = S('ch-concrete', { color: '#8b867d', tex: 'blocks', rough: .9 }), LB = 470;
  k.at(112, 0, -46, -.13, () => { k.wall(0, 6, LB, 6, 4.4, 6.5, conc); k.wall(LB, -6, 0, -6, 4.4, 6.5, conc); k.quad([0, 6.5, 6], [LB, 6.5, 6], [LB, 6.5, 5.4], [0, 6.5, 5.4], stone); deck(0, -6, LB, 5.4, 5.9, far); k.quad([0, 4.4, -6], [LB, 4.4, -6], [LB, 4.4, 6], [0, 4.4, 6], conc); k.wall(-14, 6, 26, 6, -2.8, 6.45, conc);
    for (let x = 44; x < LB; x += 19) { const p = [[x - 1.3, 5.2], [x, 7.2], [x + 1.3, 5.2], [x + 1.3, -5.6], [x - 1.3, -5.6]]; k.prism(p, -2.8, 2.6, granite); k.prism(Kit.rect(x, 0, 2, 10), 2.6, 4.5, conc); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const X = (t) => x + s * (1 + t * 8.4), Yy = (t) => 2.7 + 1.75 * Math.sqrt(1 - (1 - t) ** 2), a = j / 4, b = (j + 1) / 4, u = [X(a), Yy(a), 5.9], v = [X(b), Yy(b), 5.9]; s > 0 ? k.quad(u, v, [v[0], 4.5, 5.9], [u[0], 4.5, 5.9], conc) : k.quad(v, u, [u[0], 4.5, 5.9], [v[0], 4.5, 5.9], conc); } }
    for (let x = 8, n = 0; x < LB; x += 32, n++) { k.bar([x, 5.9, -4.8], [x, 13.2, -4.8], .11, iron, 4); k.bar([x, 12.4, -4.8], [x, 12.8, 3.4], .07, iron, 4); k.bar([x, 11, -4.8], [x, 12.6, -1], .05, iron, 4); if (x < 260) k.light(x + 4, 7.4, 6.4, { color: n % 2 ? '#fff0d2' : '#ffbf7a', power: 1, reach: 12, glow: 1.3 }); } for (const z of [-1.6, 2.6]) k.path([[0, 11.6, z], [LB, 11.6, z]], .03, iron, 3);
    // a commuter train on its way north
    const tr = S('ch-train', { kind: 'facade', color: '#2f5f8c', trim: '#c9ced0', bay: 2.2, floor: 3.4, base: 0, win: [1.75, 1.15], sill: 1.35, surround: .05, band: 0, panes: 0, lit: 1, warm: .6, frame: '#1f2730', snow: .4 }), tt = S('ch-train-top', { color: '#8d9296', rough: .5, metal: .3 }); for (let c = 0; c < 4; c++) { const x = 58 + c * 25.4; k.prism(Kit.rect(x, 2.6, 24.8, 2.9), 6.2, 9.6, tr, tt); k.box(x, 9.6, 2.6, 20, .35, 1.8, tt); k.box(x, 5.9, 2.6, 22, .4, 2.2, iron); } });
  // blocks along the far bank
  k.chunk('ch-right-blocks');
  const hotel = S('ch-hotel', { kind: 'facade', color: '#8c7f6d', trim: '#a09380', tex: 'stucco', bay: 3, floor: 3.2, base: 4.6, win: [2.0, 1.75], sill: .8, panes: 1, surround: .06, band: .12, lit: .6, warm: .22, ground: 3, light: '#ffb566', power: .3, frame: '#54483c' });
  const T = Math.atan2(-32, 470) * -1; // the bank turns a little
  const bank = (x, o) => [x, -128 + (x - 150) * .068 - o];
  [[176, 40, 6, 'flat', hotel], [222, 44, 5, 'hip', 2], [268, 40, 7, 'flat', hotel], [313, 38, 5, 'mansard', 7], [358, 46, 6, 'flat', slab], [408, 44, 5, 'hip', 0], [462, 52, 7, 'flat', hotel]].forEach(([x, w, fl, rk, st], n) => { const [bx, bz] = bank(x, 26 + (n % 2) * 5); k.house({ x: bx, z: bz, y: 2, w, d: 18, turn: -T, floors: fl, style: typeof st === 'number' && st < 10 ? hs[st] : st, roof: rk, roofStyle: rk === 'flat' ? tar : rf[n % 4], cornice: cor, chimney: chim, chimneys: rk === 'flat' ? 0 : undefined }); if (rk === 'flat') k.at(bx, 2, bz, -T, () => { const H = ST.styleOf(st).base + fl * ST.styleOf(st).floor; k.box(-w * .15, H, 0, w * .4, 3, 8, hotel, tar); fin(w * .2, H, 0, 7); }); });
  for (let n = 0; n < 11; n++) { const [x, z] = bank(170 + n * 34 + R() * 10, 62 + R() * 18); plainHouse(x, z, 28 + R() * 8, 15, 22 + R() * 9, -T, hs[Math.floor(R() * 10)], rf[Math.floor(R() * 4)], 4); }
  k.at(560, 2, -330, 0, () => { k.walls(Kit.rect(0, 0, 11, 11), 0, 42, hs[1]); k.cornice(Kit.rect(0, 0, 11, 11), 42.4, .8, .6, cor); spire(0, 0, [[6.4, 42.3], [4.4, 46], [2.6, 56], [1.2, 70], [.08, 84]], 8, rf[2]); fin(0, 83.5, 0, 4); }); // Klara church far behind
  k.chunk('ch-right-lamps'); for (let n = 0; n < 9; n++) { const [x, z] = bank(164 + n * 31, 5); k.light(x, 7.4, z, { color: n % 3 === 1 ? '#fff0d4' : '#ffb868', reach: 12, glow: 1.3 }); } for (let n = 0; n < 11; n++) { const [x, z] = bank(158 + n * 26 + R() * 6, 14); k.tree('linden', x, 2, z, 9 + R() * 5); } for (const [x, z, h] of [[126, -44, 13], [131, -56, 15], [122, -58, 14], [136, -78, 12], [118, -74, 14]]) k.tree('linden', x, 1.6, z, h);
};
}
