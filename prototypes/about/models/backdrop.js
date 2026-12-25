// The far shore: pieces that close the bay between the landmarks. Made to be seen from 400 to 900 m, through haze.
// Every piece is centred on x = 0, stands on the shoreline z = 0 and goes back to -z. Move and turn it with k.at(...).
//   city(k, {width, depth, rise, seed, tall, boats})   cliff(k, {width, seed})   wood(k, {width, seed})
//   bridge(k, {length, height, kind})   harbour(k, {seed})   gronalund(k, {seed})
{
const ST = window.ST, B = ST.backdrop = {}, PI = Math.PI;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const S = (n, o) => ST.style('bd-' + n, o);
// far walls gather haze and bounce light, so the paint starts deeper and greyer than close up
const deep = (c, k = .72, g = .12) => { const v = ST.lin(c), m = (v[0] + v[1] + v[2]) / 3; return v.map((x) => mix(x, m, g) * k); };
// smooth value noise, 0..1
const noise = (seed) => { const h = (i, j) => { let a = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 144665) | 0; a = Math.imul(a ^ (a >>> 13), 1274126177); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; }; return (x, z = 0) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); }; };

// ---------- materials ----------
let M = null;
const mats = () => {
  if (M) return M;
  const plaster = (n, color, o = {}) => ({ f: S('w-' + n, { kind: 'facade', tex: 'stucco', frame: '#c9c3b6', bay: 2.9, floor: 3.35, base: 4.2, win: [1.25, 1.9], sill: .8, recess: .2, lit: .44, warm: .46, surround: .12, band: .1, ...o, color: deep(color), trim: deep(o.trim || '#cfc3a8', .8) }), s: S('s-' + n, { color: deep(color), tex: o.tex || 'stucco', rough: .9 }), o: { base: 4.2, floor: 3.35, ...o } });
  const m = {
    // stone town houses
    stone: [
      plaster('ochre', '#bb8c4c', { pediment: 1 }), plaster('straw', '#c9ad74', { bay: 2.7, floor: 3.5, ground: 2, base: 4.8 }), plaster('cream', '#cdbf9c', { trim: '#dcd3be', bay: 3.1 }),
      plaster('rose', '#b58168', { floor: 3.2, bay: 2.8 }), plaster('terra', '#a2603f', { trim: '#c9b48e', bay: 3 }), plaster('brick', '#7d4431', { tex: 'brick', trim: '#b8a88a', bay: 2.9, floor: 3.6, arch: .4, ground: 2, base: 4.8 }),
      plaster('white', '#cdc6b6', { trim: '#b9b1a0', bay: 2.7, floor: 3.2 }), plaster('grey', '#a19f94', { trim: '#c9c5b8', floor: 3.5 }), plaster('sand', '#b9a07c', { bay: 3.2, floor: 3.4, ground: 3, base: 4.6 }),
      plaster('sage', '#a3a486', { trim: '#cfc9b2', bay: 2.8 }), plaster('umber', '#94704f', { floor: 3.3, bay: 2.7 }), plaster('dark', '#5f3a2e', { tex: 'brick', trim: '#8d7a62', floor: 3.5, arch: .3 }),
    ],
    // plain flats of the thirties to the fifties, for the rows behind
    flats: [
      plaster('f1', '#c6bda6', { bay: 3.4, floor: 2.9, base: 3.2, win: [1.9, 1.35], panes: 3, surround: 0, band: 0 }), plaster('f2', '#b9a27a', { bay: 3.2, floor: 2.9, base: 3.2, win: [1.7, 1.35], panes: 3, surround: 0, band: 0 }),
      plaster('f3', '#b08c74', { bay: 3.3, floor: 2.9, base: 3.2, win: [1.6, 1.35], panes: 3, surround: .06, band: 0 }), plaster('f4', '#8c5a44', { tex: 'brick', bay: 3.4, floor: 2.9, base: 3.2, win: [1.9, 1.4], panes: 3, surround: 0, band: 0 }),
    ],
    // small wooden and plastered houses of the old Soder
    small: [
      plaster('falu', '#5e2a1d', { tex: 'boards', trim: '#d6cfc0', bay: 2.6, floor: 2.7, base: 3, win: [1, 1.35], surround: .15, band: 0 }), plaster('yel', '#c49a55', { bay: 2.7, floor: 2.9, base: 3.1, win: [1.05, 1.5], trim: '#d6cfc0' }),
      plaster('wht', '#cfc8b9', { bay: 2.6, floor: 2.8, base: 3.1, win: [1.05, 1.45] }), plaster('ros', '#b77d62', { bay: 2.7, floor: 2.9, base: 3.1, win: [1.05, 1.5] }), plaster('gul', '#b9a06a', { tex: 'boards', bay: 2.6, floor: 2.8, base: 3, win: [1, 1.4], trim: '#d6cfc0' }),
    ],
    black: S('r-black', { kind: 'metal', color: '#25282c', rough: .5 }), grey: S('r-grey', { kind: 'metal', color: '#3f4446', rough: .5 }), oxide: S('r-oxide', { kind: 'metal', color: '#46291f', rough: .6 }),
    tile: S('r-tile', { kind: 'tile', color: '#6b3727', rough: .85 }), tile2: S('r-tile2', { kind: 'tile', color: '#573026', rough: .85 }), green: S('r-green', { kind: 'metal', color: '#557a6a', rough: .6, metal: .6 }), patina: S('r-patina', { kind: 'metal', color: '#3a574d', rough: .6, metal: .6 }),
    dormer: S('dormer', { kind: 'facade', color: '#8d8473', frame: '#c2bbab', bay: 1.4, floor: 2, base: 0, win: [.86, 1.3], sill: .32, surround: .06, band: 0, recess: .06, lit: .35, warm: .46 }),
    corn: S('corn', { color: '#a89c84', rough: .85 }), chim: S('chim', { color: '#684737', tex: 'brick' }), chim2: S('chim2', { color: '#8f836f', tex: 'stucco' }), plinth: S('plinth', { color: '#77716a', tex: 'blocks' }),
    quay: S('quay', { color: '#6f6a62', tex: 'blocks', rough: .8, snow: .5 }), cope: S('cope', { color: '#827d75', rough: .8 }), pave: S('pave', { kind: 'paving', color: '#787269' }), road: S('road', { color: '#4b4c4d', rough: .9 }),
    grass: S('grass', { kind: 'grass', color: '#55673a', trim: '#6d6a44' }), ground: S('ground', { kind: 'grass', color: '#6d6857', trim: '#59653f' }), rock: S('rock', { kind: 'rock', color: '#6f6a63', trim: '#4d4c48', rough: .85 }), floor: S('floor', { kind: 'grass', color: '#2b3a22', trim: '#3b4429' }), cliff: S('cliff', { kind: 'rock', color: '#5a534d', trim: '#393633', rough: .85, snow: .6 }),
    pine: S('pine', { kind: 'leaf', color: '#2a4227', snow: .13 }), pine2: S('pine2', { kind: 'leaf', color: '#364d2c', snow: .2 }), broad: S('broad', { kind: 'leaf', color: '#4c652f', snow: .85 }), reed: S('reed', { kind: 'leaf', color: '#5f6138', snow: .2 }),
    iron: S('iron', { color: '#24292a', rough: .5, metal: .4, snow: .2 }), bulb: S('bulb', { kind: 'glow', color: '#d8ccb0', light: '#ffc27d', power: 30, snow: 0 }), white: S('white', { color: '#bdb8ad', rough: .5 }), timber: S('timber', { color: '#7d6f5a', tex: 'boards' }),
    gold: S('gold', { color: '#b08d3e', rough: .35, metal: .8, snow: 0 }), flood: S('flood', { kind: 'glow', color: '#b3a78e', light: '#ffd7a0', power: 1.1, snow: .6 }), red: S('red', { kind: 'glow', color: '#8c2f24', light: '#ff3a24', power: 34, snow: 0 }), concrete: S('concrete', { color: '#827e76', tex: 'stucco', rough: .9 }),
    slab: S('slab', { kind: 'facade', color: '#8c897f', tex: 'stucco', bay: 3.3, floor: 2.85, base: 3.4, win: [2.1, 1.4], sill: .8, panes: 0, surround: 0, band: .05, lit: .5, warm: .46 }), glass: S('glass', { kind: 'glass', color: '#7f878b', bay: 1.8, floor: 3.4, base: 4, win: [1.55, 2.4], sill: .6, panes: 0, surround: 0, band: 0, recess: .05, lit: .45 }),
    tb: S('tb', { kind: 'facade', color: '#653728', tex: 'brick', trim: '#8a7a60', bay: 4.4, floor: 9.5, base: 9.5, win: [1.3, 4.2], sill: 3.4, arch: 1, surround: .25, band: .2, panes: 3, lit: .6, warm: .3 }), tw: S('tw', { kind: 'facade', color: '#aca28d', tex: 'stucco', trim: '#8f846d', bay: 4.4, floor: 9.5, base: 9.5, win: [1.3, 4], sill: 3.6, arch: 1, surround: .3, band: .25, panes: 3, lit: .6, warm: .3, power: .5 }),
    nave: S('nave', { kind: 'facade', color: '#653728', tex: 'brick', trim: '#8a7a60', bay: 5, floor: 11, base: 11, win: [1.9, 6], sill: 2.4, arch: 1, surround: .25, band: .2, panes: 3, lit: .7, warm: .45 }), navew: S('navew', { kind: 'facade', color: '#aca28d', tex: 'stucco', trim: '#8f846d', bay: 5, floor: 11, base: 11, win: [1.9, 6], sill: 2.4, arch: 1, surround: .3, band: .25, panes: 3, lit: .7, warm: .45 }),
  };
  return M = m;
};

// ---------- small parts ----------
// a roof made by drawing a profile [[z,y],...] from the front eave to the back eave along x; ends = style of the gable walls
const roofOf = (k, x0, x1, p, st, ends, over = .12) => { const s = k.seed(); for (let i = 0; i < p.length - 1; i++) { const [z, y] = p[i], [w, v] = p[i + 1]; k.quad([x0 - over, y, z], [x1 + over, y, z], [x1 + over, v, w], [x0 - over, v, w], st, { seed: s }); } for (let i = 1; i < p.length - 1; i++) { const a = p[0], b = p[i], c = p[i + 1]; k.tri([x1, a[1], a[0]], [x1, c[1], c[0]], [x1, b[1], b[0]], ends); k.tri([x0, a[1], a[0]], [x0, b[1], b[0]], [x0, c[1], c[0]], ends); } };
// a chimney without the parts nobody sees
const chim = (k, x, y, z, w, h, d, st) => { const W = w / 2, D = d / 2, t = y + h; k.quad([x - W, y, z + D], [x + W, y, z + D], [x + W, t, z + D], [x - W, t, z + D], st); k.quad([x + W, y, z + D], [x + W, y, z - D], [x + W, t, z - D], [x + W, t, z + D], st); k.quad([x - W, y, z - D], [x - W, y, z + D], [x - W, t, z + D], [x - W, t, z - D], st); k.quad([x - W, t, z + D], [x + W, t, z + D], [x + W, t, z - D], [x - W, t, z - D], M.black); };
// a dormer: x, foot height, front plane; it runs back into the roof
const dorm = (k, x, y, z, w, h, d, roof, peak) => { const W = w / 2, t = y + h, q = peak ? w * .42 : 0; k.wall(x - W, z, x + W, z, y, t, M.dormer); k.tri([x + W, y, z], [x + W, t, z - d], [x + W, t, z], roof); k.tri([x - W, y, z], [x - W, t, z], [x - W, t, z - d], roof); if (peak) { k.tri([x - W, t, z], [x + W, t, z], [x, t + q, z], roof); k.quad([x, t + q, z + .15], [x + W + .1, t - .05, z + .15], [x + W + .1, t - .05, z - d], [x, t + q, z - d - .6], roof); k.quad([x - W - .1, t - .05, z + .15], [x, t + q, z + .15], [x, t + q, z - d - .6], [x - W - .1, t - .05, z - d], roof); } else k.quad([x - W - .1, t, z + .15], [x + W + .1, t, z + .15], [x + W + .1, t + .35, z - d - .4], [x - W - .1, t + .35, z - d - .4], roof); };
// a front moulding
const corn = (k, x0, x1, y, z, h, out, st) => { k.quad([x0, y - h, z], [x1, y - h, z], [x1, y - h * .4, z + out], [x0, y - h * .4, z + out], st, { ao: [.55, .55, .8, .8] }); k.quad([x0, y - h * .4, z + out], [x1, y - h * .4, z + out], [x1, y, z + out], [x0, y, z + out], st); };
// a lamp that reads from far away: thin post, small head, one light
const post = (k, x, y, z, o = {}) => { const h = o.h ?? 6; k.bar([x, y, z], [x, y + h, z], .09, M.iron, 3); k.box(x, y + h, z, .5, .45, .5, M.bulb); k.light(x, y + h + .2, z, { reach: 13, glow: 1.5, ...o }); };
// a point of light with no cost: a tiny lit pane turned to the water
const spark = (k, x, y, z, s = .45, st = M.bulb) => k.quad([x - s, y, z], [x, y - s, z], [x + s, y, z], [x, y + s, z], st);
// a round corner tower with a copper cap
const turret = (k, x, z, y0, y1, r, wall, roof, kind) => { k.walls(ST.Kit.ring(x, z, r, 8, PI / 8), y0, y1, wall); const p = kind === 0 ? [[r + .35, 0], [r * .55, 2.6], [r * .16, 5.4], [0, 8.6]] : kind === 1 ? [[r + .3, 0], [r + .1, 1.4], [r * .5, 3.4], [r * .42, 5.2], [r * .55, 5.6], [.12, 8], [0, 11]] : [[r + .35, 0], [0, 7]]; k.lathe(x, z, p.map(([a, b]) => [a, y1 + b]), 8, roof, { flat: true }); };

// A house: its front wall lies on z = 0 of the local frame, it goes back to -d. lod 0 full, 1 fewer extras, 2 walls and roof
const house = (k, r, o) => {
  const { w, d, m, floors, roof, rs, lod = 0, left, right } = o, W = w / 2, base = m.o.base, H = base + floors * m.o.floor, dn = o.down ?? 3, side = (f) => f ? m.f : m.s;
  k.wall(-W, 0, W, 0, 0, H, m.f); k.wall(W, 0, W, -d, 0, H, side(right)); k.wall(-W, -d, -W, 0, 0, H, side(left));
  if (dn > .3) { k.wall(-W, .05, W, .05, -dn, .5, M.plinth); if (right) k.wall(W + .05, 0, W + .05, -d, -dn, .5, M.plinth); if (left) k.wall(-W - .05, -d, -W - .05, 0, -dn, .5, M.plinth); }
  if (lod < 2) corn(k, -W, W, H + .05, 0, .6, .45, M.corn);
  const nd = Math.max(1, Math.round(w / (3.3 + r() * 1.6))), at = (i, n, e) => (i + .5) / n * (w - e) - W + e / 2; let top = H;
  if (roof === 'mansard') { const a = Math.min(4.4, d * .34), i = 1.5; top = H + a + 1.9; if (left && right) k.mansard(0, -d / 2, w, d, H, a + 1.9, rs, { inset: i + .2, knee: .7 }); else roofOf(k, -W, W, [[.45, H - .05], [-i, H + a], [-d / 2, top], [-d + i, H + a], [-d - .3, H]], rs, m.s); if (lod < 2) for (let j = 0; j < nd; j++) dorm(k, at(j, nd, 1.6), H + .7, -.35, 1.5, 2, 1.6, rs, r() < .35); }
  else if (roof === 'gable') { const h = d * (o.pitch ?? .4); top = H + h; roofOf(k, -W, W, [[.5, H - .3], [-d / 2, top], [-d - .4, H - .3]], rs, m.s); if (lod < 2) for (let j = 0; j < nd; j++) if (r() < .85) dorm(k, at(j, nd, 1.6), H + h * .22, -d * .11 - .15, 1.5, 1.7, 2.1, rs, true); }
  else if (roof === 'hip') { top = H + d * .36; k.hip(0, -d / 2, w, d, H, d * .36, rs, { over: .5 }); if (lod < 1) for (let j = 0; j < nd; j++) dorm(k, at(j, nd, 6), H + .8, -1.4, 1.5, 1.6, 2.2, rs, true); }
  else if (roof === 'sateri') { // the old Swedish double roof with a low wall between its two parts
    const h = d * .2, i = d * .26, q = [w - i * 2, d - i * 2], c = ST.Kit.rect(0, -d / 2, w + .9, d + .9), e = ST.Kit.rect(0, -d / 2, q[0], q[1]); c.forEach((a, j) => { const l = (j + 1) % 4, b = c[l]; k.quad([a[0], H, a[1]], [b[0], H, b[1]], [e[l][0], H + h, e[l][1]], [e[j][0], H + h, e[j][1]], rs); }); k.walls(e, H + h, H + h + 1.3, M.corn); k.hip(0, -d / 2, q[0], q[1], H + h + 1.3, q[1] * .42, rs, { over: .4 }); top = H + h + 1.3 + q[1] * .42;
    if (lod < 1) for (let j = 0; j < nd - 1; j++) dorm(k, at(j, nd - 1, 6), H + .5, -.9, 1.4, 1.5, 2.2, rs, true); }
  else if (roof === 'front') { // gable end to the water
    const h = w * .52; top = H + h; k.at(0, 0, -d / 2, PI / 2, () => roofOf(k, -d / 2, d / 2, [[W + .3, H - .2], [W * .62, H + h * .55], [0, top], [-W * .62, H + h * .55], [-W - .3, H - .2]], rs, m.s)); dorm(k, 0, H + .6, .06, 1.7, 2.1, .3, m.s); }
  else { top = H + .5; k.quad([-W, H, 0], [W, H, 0], [W, H, -d], [-W, H, -d], M.road); corn(k, -W, W, H + .7, 0, .7, .15, m.s); if (lod < 2) k.box(r.range(-W * .4, W * .4), H, -d * .55, 3.2, 2.4, 3, m.s, M.black); }
  if (o.pavilion && w > 14) { const pw = 4.6 + r() * 1.6, x = o.pavilion === 2 ? -W + pw / 2 + .6 : 0; k.wall(x - pw / 2, .35, x + pw / 2, .35, 0, H + 3.4, m.f); k.wall(x + pw / 2, .35, x + pw / 2, -3, H - .5, H + 3.4, m.s); k.wall(x - pw / 2, -3, x - pw / 2, .35, H - .5, H + 3.4, m.s); k.at(x, 0, -2.4, PI / 2, () => roofOf(k, -2.7, 2.7, [[pw / 2 + .3, H + 3.3], [pw * .3, H + 5.4], [0, H + 6.6], [-pw * .3, H + 5.4], [-pw / 2 - .3, H + 3.3]], rs, m.s, .3)); }
  if (o.chimneys) for (let i = 0; i < o.chimneys; i++) { const cx = (i + .2 + r() * .6) / o.chimneys * (w - 2) - W + 1, h = 2 + r() * 1.4; chim(k, cx, top - 1.6, -d * .5 + (r() - .5) * 3, 1.1 + r() * 1.3, h + (roof === 'flat' ? .3 : 1.2), .9, r() < .55 ? M.chim : M.chim2); }
  return top;
};
// a church: tower at x = 0, nave to the right. kind 'brick' has a needle, 'white' a lantern
const church = (k, r, o = {}) => {
  const br = (o.kind || 'brick') === 'brick', t = br ? M.tb : M.tw, n = br ? M.nave : M.navew, H = o.h || 38, s = 4.4, sg = o.flip ? -1 : 1, L = 32, c = sg * (s + L / 2 - .5), K = ST.Kit, sq = K.rect(0, -s, s * 2, s * 2);
  k.walls(sq, -4, H, t); for (const y of [H * .5, H]) k.cornice(sq, y, .8, .5, M.corn);
  k.walls(K.rect(c, -s - 1.5, L, 15), -4, 11, n); k.at(c, 0, -s + 6.4 - 1.5 + .5, 0, () => roofOf(k, -L / 2, L / 2, [[1, 10.8], [-7.4, 20], [-16, 10.8]], M[br ? 'patina' : 'black'], br ? M.stone[5].s : M.stone[6].s)); k.lathe(c + sg * L / 2, -s - 1.5, [[6, -4], [6, 9], [6.4, 9.2], [0, 15]], 6, br ? M.stone[5].s : M.stone[6].s, { flat: true });
  if (br) { for (const [x, z] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) k.at(x * (s - .8), 0, -s - (z ? 1 : -1) * (s - .8), 0, () => { k.walls(K.rect(0, 0, 1.5, 1.5), H, H + 2.6, M.stone[5].s); k.pyramid(K.rect(0, 0, 1.7, 1.7), H + 2.6, 4.2, M.green); }); k.lathe(0, -s, [[s * .98, H], [s * .74, H + 4], [s * .42, H + 14], [.16, H + 34], [0, H + 38]], 8, M.green, { flat: true }); }
  else { k.lathe(0, -s, [[s * 1.12, H], [s * 1.02, H + 1.6], [s * .68, H + 5], [s * .52, H + 6]], 8, M.patina, { flat: true }); k.lathe(0, -s, [[s * .46, H + 6], [s * .46, H + 11]], 8, M.flood, { flat: true }); k.lathe(0, -s, [[s * .62, H + 11], [s * .56, H + 12.4], [s * .22, H + 15], [.5, H + 17], [.12, H + 25], [0, H + 26]], 8, M.patina, { flat: true }); }
};
// a small white steamer or a dark barge at the quay
const boat = (k, r, L, col = M.white) => {
  const b = L * .095, ring = (e, y, sh) => [[-L / 2 * e, b * e * .8], [-L * .3, b * e], [L * .24, b * e], [L * .4 * e, b * .5 * e], [L * .5 * e, 0], [L * .4 * e, -b * .5 * e], [L * .24, -b * e], [-L * .3, -b * e], [-L / 2 * e, -b * e * .8]].map(([x, z]) => [x, y + sh * Math.max(0, x / L) ** 2 * 4, z]), rows = [ring(.88, -.6, 0), ring(.92, .35, 0), ring(1, 2.1, 1.4)];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const l = (i + 1) % 9; k.quad(rows[j][i], rows[j][l], rows[j + 1][l], rows[j + 1][i], j ? col : M.iron); } k.cap_(rows[2].map((p) => [p[0] * .98, p[2] * .96]), 2.1, M.timber);
  const cab = M.cabin ||= S('cabin', { kind: 'facade', color: '#bdb8ad', bay: 1.7, floor: 2.4, base: 2.4, win: [1, 1], sill: .7, surround: 0, band: 0, recess: .04, panes: 0, lit: .6 }); k.prism(ST.Kit.rect(-L * .07, 0, L * .6, b * 1.6), 2.1, 4.5, cab, M.white); k.prism(ST.Kit.rect(-L * .02, 0, L * .4, b * 1.35), 4.5, 6.7, cab, M.white); k.prism(ST.Kit.rect(L * .13, 0, L * .09, b * 1.2), 6.7, 8.8, cab, M.white);
  k.cyl(-L * .06, 0, .85, 6.7, 10.6, 6, r() < .5 ? M.gold : M.iron); k.bar([L * .3, 2, 0], [L * .29, 12.5, 0], .13, M.timber, 3); k.bar([-L * .36, 2, 0], [-L * .37, 10, 0], .11, M.timber, 3);
};
// quay: wall, coping, paving and road along x0..x1, zb deep
const quay = (k, x0, x1, zb, o = {}) => { const y = 1.8, n = Math.ceil((x1 - x0) / 60); for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n); k.quad([a, -3, 0], [b, -3, 0], [b, y - .35, 0], [a, y - .35, 0], M.quay); k.quad([a, y - .35, .15], [b, y - .35, .15], [b, y, .15], [a, y, .15], M.cope); k.quad([a, y, .15], [b, y, .15], [b, y, -6], [a, y, -6], M.pave); k.quad([a, y - .06, -6], [b, y - .06, -6], [b, y - .06, zb], [a, y - .06, zb], o.top ?? M.road); } k.quad([x1, -3, 0], [x1, -3, zb], [x1, y, zb], [x1, y, 0], M.quay); k.quad([x0, -3, zb], [x0, -3, 0], [x0, y, 0], [x0, y, zb], M.quay); };
// a far tree made of loose clumps, so its edge is ragged; draw it in a twoSided chunk. kind 0 spruce, 1 pine, 2 broad crown
const crown = (k, r, x, y, z, h, kind) => {
  const e = k.edge; k.edge = 0; const T = (a, b, c, n, st, ao = 1) => k.tri(a, b, c, st, { n, ao: [ao, ao, ao] });
  if (kind === 0) { const st = r() < .6 ? M.pine : M.pine2, t0 = r() * 6; for (let j = 0; j < 4; j++) { const y1 = y + h * [.42, .62, .82, 1][j], y0 = y + h * [.08, .28, .5, .7][j], R = h * [.2, .165, .115, .06][j]; for (let i = 0; i < 4; i++) { const a = t0 + j * .8 + i * PI / 2, c = a + 1.75, u = [Math.sin(a), Math.cos(a)], v = [Math.sin(c), Math.cos(c)], q = .85 + r() * .4, m = a + .87; T([x + u[0] * R * q, y0 + r() * h * .04, z + u[1] * R * q], [x + v[0] * R * q, y0, z + v[1] * R * q], [x, y1, z], [Math.sin(m) * .93, .3 + r() * .15, Math.cos(m) * .93], st, .7 + .1 * j); } } }
  else { const st = kind === 1 ? (r() < .5 ? M.pine : M.pine2) : M.broad, n = kind === 1 ? 13 : 16, lo = kind === 1 ? .48 : .14, W = h * (kind === 1 ? .2 : .3), mid = (1 + lo) / 2, H = (1 - lo) / 2; for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + .5) / n, a = i * 2.4 + r() * .8, c = Math.sqrt(1 - u * u), g = .72 + r() * .4, p = [x + Math.sin(a) * c * W * g, y + h * (mid + u * H * .84), z + Math.cos(a) * c * W * g], q = W * (.5 + r() * .3), t = r() * 6, nn = [Math.sin(a) * c * .9, u * .9 + .25, Math.cos(a) * c * .9], w = (f, l) => [p[0] + Math.cos(f) * q * l * (.35 + .65 * Math.abs(Math.cos(a))), p[1] + Math.sin(f) * q * .8 * l, p[2] - Math.cos(f) * q * l * Math.sin(a) * .9]; T(w(t, 1.1), w(t + 2.1, 1), w(t + 4.2, 1), nn, st, .74 + .26 * u); }
    if (kind === 1) k.bar([x, y, z], [x, y + h * .6, z], h * .014, M.timber, 3); }
  k.edge = e;
};
// each piece runs on its own random numbers, so it looks the same wherever it is called
const piece = (fn) => (k, o = {}) => { mats(); const keep = k.rnd, r = ST.random((o.seed ?? 1) * 7919 + 13); k.rnd = r; fn(k, o, r); k.rnd = keep; k.chunk('main'); return k; };

// ---------- a slope of town houses ----------
B.city = piece((k, o, r) => {
  const { width: W = 400, depth: D = 190, rise = 26, seed = 1 } = o, tall = o.tall === true ? 2 : o.tall ?? 1, n2 = noise(seed), Y = 1.8, z0 = -17;
  const hill = (x, z) => { const t = cl((-z - 34) / Math.max(40, D - 40)); return Y + rise * t * (1.55 - .55 * t) * (.45 + .55 * ss(0, W * .24, W / 2 - Math.abs(x))) * (.66 + .68 * n2(x / 105 + 9, z / 160)); };
  const parts = Math.max(1, Math.round(W / 125)), px = (i) => -W / 2 + W * i / parts, pick = (l) => l[Math.floor(r() * l.length)];
  // where the tall things stand: [x, row, kind]
  const RS = 25, rows = Math.max(1, Math.floor((D + z0 - 4) / RS)), special = []; const spot = (kind, row) => { for (let i = 0; i < 12; i++) { const x = (r() - .5) * W * .72; if (special.every((q) => Math.abs(q[0] - x) > 70)) { special.push([x, Math.min(rows - 1, row), kind]); return; } } };
  if (tall >= 1) spot(seed % 2 ? 'brick' : 'white', 2); if (tall >= 2) spot('slab', rows - 1); if (tall >= 3) spot(seed % 2 ? 'white' : 'brick', 3);
  // plan all houses first, then build them part by part, so that each part can be culled
  const jobs = []; let last = null;
  for (let q = 0; q < rows; q++) {
    let x = -W / 2 + (q ? r() * 14 - 4 : 2); const zr = z0 - q * RS;
    while (x < W / 2 - 14) {
      const len = Math.min(W / 2 - x, 44 + r() * 46), turn = q ? (r() - .5) * .16 : 0, zz = zr + (q ? (n2(x / 60, q * 3.7) - .5) * 13 : 0), cx = x + len / 2, hs = []; let u = 0;
      while (u < len - 8) { let w = 11 + r() * r() * 17 + r() * 3; if (len - u - w < 9) w = len - u; if (w > 34) w = w / 2; hs.push([u + w / 2 - len / 2, w]); u += w; }
      const f0 = q === 0 ? 4 + (r() * 1.7 | 0) : 3 + (r() * 2.4 | 0), modern = q > 1 && r() < .3;
      hs.forEach(([lx, w], i) => jobs.push({ q, x: cx + lx, lx, cx, zz, turn, w, first: i === 0, end: i === hs.length - 1, f0, modern })); x += len + 8 + r() * 7;
    }
  }
  for (let p = 0; p < parts; p++) {
    const a = px(p), b = px(p + 1); k.chunk('bd-city' + p); const nq = Math.max(4, Math.round((b - a) / 15));
    quay(k, a, b, -34); k.terrain(p ? a : a - 12, -D - 45, p < parts - 1 ? b : b + 12, -33, nq, 14, (x, z) => Math.abs(x) > W / 2 + 6 ? -3 : z > -34.5 ? Y - .1 : hill(x, z) - (z < -D ? (-D - z) * .35 : 0), M.ground, { style: (x, y, z, s) => s > .1 ? M.rock : z < -D + 10 ? M.grass : M.ground });
    for (const h of jobs) if (h.x >= a && h.x < b) {
      if (special.some((s) => h.q === s[1] && Math.abs(h.x - s[0]) < h.w / 2 + (s[2] === 'slab' ? 16 : 26))) continue;
      let m = h.modern ? pick(M.flats) : pick(M.stone); if (m === last) m = pick(M.stone); last = m; const lod = h.q < 2 ? 0 : h.q < 5 ? 1 : 2;
      const y = h.q ? hill(h.x, h.zz) - .3 : Y, d = h.q ? 12 + r() * 2 : 13 + r() * 1.5, alone = h.first || h.end;
      const roof = h.modern ? (r() < .5 ? 'flat' : 'gable') : (() => { const t = r(); return t < .40 ? 'mansard' : t < .72 ? 'gable' : t < .80 && h.w < 15 ? 'front' : t < .9 && h.w > 15 ? 'sateri' : 'hip'; })();
      const t = r(), rs = roof === 'flat' ? M.black : t < .42 ? M.black : t < .56 ? M.grey : t < .7 ? M.oxide : t < .86 ? M.tile : t < .95 ? M.tile2 : M.green, fl = cl(h.f0 + Math.round((r() - .5) * 2.6), 2, 6);
      const opt = { w: h.w, d, m, floors: fl, roof, rs, lod, left: h.first, right: h.end, down: h.q ? 5 : 0, pavilion: lod < 1 && r() < .34 ? 1 + (r() * 2 | 0) : 0, chimneys: 1 + Math.round(h.w / 8 * r() + .2) };
      k.at(h.cx, 0, h.zz, h.turn, () => k.at(h.lx, y, 0, 0, () => { house(k, r, opt); if (lod < 2 && alone && r() < (h.q ? .22 : .32)) { const H = m.o.base + fl * m.o.floor; turret(k, (h.first ? -1 : 1) * (h.w / 2 - 1.6), -1.2, h.q ? 0 : .02, H + 2.2 + r() * 2.5, 2.7, m.f, r() < .5 ? M.green : M.black, r() * 3 | 0); } if (lod < 1 && !h.modern && r() < .14) { const H = m.o.base + fl * m.o.floor + d * .5; k.lathe(0, -d / 2, [[1.5, H - 3], [1.5, H + 1.2], [1.9, H + 1.3], [1.5, H + 2.4], [.5, H + 3.6], [.12, H + 8], [0, H + 9]], 6, M.green, { flat: true }); } }));
    }
    for (const [x, q, kind] of special) if (x >= a && x < b) { const z = z0 - q * RS - 4, y = hill(x, z - 5) - .5; k.at(x, y, z, kind === 'slab' ? .25 : (r() - .5) * .3, () => {
      if (kind !== 'slab') return church(k, r, { kind, flip: x > 0, h: 32 + r() * 8 });
      for (const [dx, n] of [[-13, 12 + (r() * 3 | 0)], [12, 9 + (r() * 3 | 0)]]) { const H = 3.4 + n * 2.85, c = ST.Kit.rect(dx, -8, 20, 13); k.prism(c, 0, H, M.slab, M.road); k.walls(c, -5, .2, M.plinth); k.box(dx - 3, H, -8, 7, 3, 6, M.concrete, M.black); k.bar([dx + 3, H, -8], [dx + 3, H + 7, -8], .12, M.iron, 3); } }); }
    // the front: trees and lamps on the quay, lamps and trees up the streets
    const nl = Math.max(1, Math.round((b - a) / 29)); for (let i = 0; i < nl; i++) post(k, mix(a, b, (i + .5) / nl), Y, -3.2, { power: 1.1 });
    const nt = Math.round((b - a) / 13); for (let i = 0; i < nt; i++) { const x = mix(a, b, (i + .5) / nt); if (n2(x / 45, 77) > .42) k.tree('linden', x, Y, -9.5, 7.5 + r() * 3); }
    for (let i = 0; i < (b - a) / 7; i++) { const x = mix(a, b, r()), q = 1 + Math.floor(r() * (rows - 1)), z = z0 - q * RS + 4 + r() * 6; if (rows > 1) k.tree(r() < .65 ? 'linden' : r() < .5 ? 'birch' : 'poplar', x, hill(x, z) - .4, z, 9 + r() * 6); }
    for (let i = 0; i < (b - a) / 7; i++) { const x = mix(a, b, r()), q = Math.floor(r() * rows), z = z0 - q * RS + 2; spark(k, x, hill(x, z) + 5 + r() * 2, z, .34); }
    k.chunk('bd-crest' + p, { twoSided: true, shadow: false }); const nc = Math.round((b - a) / 5); for (let i = 0; i < nc; i++) { const x = mix(a, b, (i + r()) / nc), z = -D - 2 - r() * 30, h = 11 + r() * 8; crown(k, r, x, hill(x, z) - 3, z, h, r() < .4 ? 1 : 2); }
  }
  if (o.boats !== false) { k.chunk('bd-boats'); const n = Math.max(1, Math.round(W / 130)); for (let i = 0; i < n; i++) { const L = 24 + r() * 14; k.at(-W / 2 + W * (i + .25 + r() * .5) / n, 0, 4.4, r() < .5 ? 0 : PI, () => boat(k, r, L)); } }
});

// ---------- Sodermalm: a granite cliff with houses on its edge ----------
B.cliff = piece((k, o, r) => {
  const { width: W = 350, seed = 1 } = o, n2 = noise(seed + 40), Y = 1.8, zc = -24, V = 13;
  const top = (x) => Y + (25 + 11 * n2(x / 95 + 3)) * (.45 + .55 * ss(-4, 46, W / 2 - Math.abs(x)));
  // the rock: buttresses and gullies, two ledges, slanting joints
  const face = (x, v) => { const y = Y - .6 + (top(x) - Y + .6) * v, q = x + 7 * n2(x / 19, y / 9), big = 1 - Math.abs(n2(x / 34 + 11, v * .55) * 2 - 1), u = v + .16 * (n2(x / 27, 31) - .5); return [x + (v > 0 && v < 1 ? 1.6 * (n2(x / 3, y / 3 + 70) - .5) : 0), y + (v > 0 && v < 1 ? 1.3 * (n2(x / 3 + 40, y / 3) - .5) : 0), zc - 4.5 * v - 13 * big * big - 4.5 * ss(.33, .42, u) - 4.5 * ss(.66, .74, u) - 6 * n2(q / 10, y / 15) - 2.6 * n2(q / 4.2, y / 6 + 9)]; };
  const edge = (x) => face(x, 1)[2], land = (x, z) => { const d = edge(x) - z; return top(x) + 7 * ss(4, 90, d) * (.6 + .8 * n2(x / 80, z / 80)); };
  const parts = Math.max(1, Math.round(W / 120)), pick = (l) => l[Math.floor(r() * l.length)], dome = [W * .16, -104]; let last = null; const fresh = (l) => { let m = pick(l); while (m === last) m = pick(l); return last = m; };
  for (let p = 0; p < parts; p++) {
    const a = -W / 2 + W * p / parts, b = -W / 2 + W * (p + 1) / parts; k.chunk('bd-cliff' + p); quay(k, a, b, zc - 28);
    const nc = Math.round((b - a) / 2.7), e = k.edge; k.edge = 0; const col = (i) => { const x = mix(a, b, i / nc); return x; };
    for (let i = 0; i < nc; i++) for (let j = 0; j < V; j++) { const q = [face(col(i), j / V), face(col(i + 1), j / V), face(col(i + 1), (j + 1) / V), face(col(i), (j + 1) / V)]; k.quad(...q, M.cliff, { ao: q.map((c, l) => cl(1.02 - .024 * (zc - 4 - 13 * c[1] / 34 - c[2])) * (.72 + .28 * (j + (l > 1)) / V)) }); }
    // the ground on top starts on the edge itself
    const nz = 7, gz = (x, j) => mix(edge(x), -185, (j / nz) ** 1.5), G = (x, j) => { const z = gz(x, j); return [x, j ? land(x, z) - (j === nz ? 14 : 0) : top(x), z]; }; for (let i = 0; i < nc; i += 3) for (let j = 0; j < nz; j++) { const x0 = col(i), x1 = col(Math.min(nc, i + 3)); if (j) k.quad(G(x0, j), G(x1, j), G(x1, j + 1), G(x0, j + 1), M.grass); else for (let l = i; l < Math.min(nc, i + 3); l++) { const f = (x) => { const t = (x - x0) / (x1 - x0), u = G(x0, 1), v = G(x1, 1); return [x, mix(u[1], v[1], t), mix(u[2], v[2], t)]; }; k.quad(G(col(l), 0), G(col(l + 1), 0), f(col(l + 1)), f(col(l)), M.rock); } }
    // the two ends of the hill, from the rock back along the slope
    for (const g of [-1, 1]) if (p === (g < 0 ? 0 : parts - 1)) { const x = g * W / 2, foot = [x, -3, edge(x)], S3 = (u, v, w, st) => g > 0 ? k.tri(u, v, w, st) : k.tri(v, u, w, st); S3([x, -3, face(x, 0)[2]], foot, face(x, 0), M.cliff); for (let j = 0; j < V; j++) S3(face(x, j / V), foot, face(x, (j + 1) / V), M.cliff); for (let j = 0; j < nz; j++) { const u = G(x, j), v = G(x, j + 1), q = [[x, -3, u[2]], [x, -3, v[2]], v, u]; k.quad(...(g > 0 ? q : [q[1], q[0], q[3], q[2]]), M.cliff); } }
    k.edge = e;
    // rows on top: small old houses on the edge, stone houses behind
    for (let q = 0; q < 4; q++) { let x = a + r() * 5; while (x < b - 5) {
      const w = q ? 13 + r() * 12 : 9 + r() * 9; if (x + w > b + 2) break; const cx = x + w / 2, z = q ? edge(cx) - 24 - (q - 1) * 27 + (r() - .5) * 8 : Math.min(edge(cx - w / 2), edge(cx), edge(cx + w / 2)) - 2 - r() * 5, gap = r() < (q ? .28 : .5) ? 3 + r() * 11 : 0; x += w + gap; if (Math.abs(cx) > W / 2 - 16 || Math.abs(cx - dome[0]) < w / 2 + 25 && z - 13 < dome[1] + 24 && z > dome[1] - 24) continue;
      const m = fresh(q ? (q > 1 && r() < .3 ? M.flats : M.stone) : M.small), t = r(), roof = q ? (t < .4 ? 'mansard' : t < .8 ? 'gable' : 'hip') : t < .5 ? 'gable' : t < .75 ? 'mansard' : 'hip', y = Math.min(land(cx - w / 2, z), land(cx + w / 2, z), land(cx, z)) - .2;
      k.at(cx, y, z, (r() - .5) * .12, () => house(k, r, { w, d: q ? 13 : 9, m, floors: q ? 2 + (r() * 3.4 | 0) : r() * 2.7 | 0, roof, rs: pick(q ? [M.black, M.grey, M.tile, M.oxide] : [M.tile, M.tile, M.tile2, M.black]), lod: q > 2 ? 2 : q ? 1 : 0, left: true, right: true, down: 5, chimneys: q > 2 ? 0 : 1 + (r() * 2 | 0) }));
      if (r() < .5) spark(k, cx + w / 2 + 1, y + 4, z + 1, .4); } }
    // green on the ledges, at the foot and along the edge
    k.chunk('bd-ledge' + p, { twoSided: true }); for (let i = 0; i < (b - a) / 2.1; i++) { const x = mix(a, b, r()), l = i % 5, v = l < 2 ? .42 : l < 4 ? .745 : 0, f = face(x, v), h = 2.5 + r() * 4.5; if (n2(x / 17, l * 9) < .42 || Math.abs(x) > W / 2 - 4) continue; crown(k, r, x, f[1] - h * .25, f[2] + (v ? .4 : 1.6), h, 2); }
    // the road under the cliff
    const nl = Math.round((b - a) / 30); for (let i = 0; i < nl; i++) post(k, mix(a, b, (i + .5) / nl), Y, -3.2);
    for (let i = 0; i < (b - a) / 11; i++) { const x = mix(a, b, r()), v = r() < .6 ? 1 : 0, f = face(x, v); k.tree(r() < .5 ? 'birch' : 'linden', x, (v < .9 ? Y : f[1]) - .3, v < .9 ? zc + 2 + r() * 3 : f[2] - 1.5, 7 + r() * 5); }
    for (let i = 0; i < (b - a) / 16; i++) { const x = mix(a, b, r()), z = edge(x) - 16 - r() * 90; k.tree('linden', x, land(x, z) - .4, z, 10 + r() * 6); }
  }
  // a masonry wall with vaults at the foot, and the long shed of the boat terminal
  k.chunk('bd-foot'); { const m = S('vault', { kind: 'facade', color: '#6c655c', tex: 'blocks', bay: 5.2, floor: 5, base: 7.6, ground: 2, trim: '#857d71', surround: .25, band: .2, lit: .7, warm: .4 }), x0 = -W * .13, x1 = W * .13; k.walls([[x0, zc + 5], [x1, zc + 5], [x1, zc - 22], [x0, zc - 22]], Y - .2, Y + 7.6, m); k.quad([x0, Y + 7.6, zc + 5], [x1, Y + 7.6, zc + 5], [x1, Y + 7.6, zc - 22], [x0, Y + 7.6, zc - 22], M.grass); k.cornice([[x0, zc + 5], [x1, zc + 5], [x1, zc - 22], [x0, zc - 22]], Y + 8.3, .8, .3, M.cope); for (let i = 0; i < 6; i++) k.tree(i % 2 ? 'birch' : 'linden', mix(x0, x1, (i + .5) / 6), Y + 7.4, zc + 1, 6 + r() * 3);
    k.at(-W * .4 + 6, Y, -7, 0, () => house(k, r, { w: 46, d: 10, m: M.stone[8], floors: 1, roof: 'hip', rs: M.black, lod: 1, left: 1, right: 1, down: 0, chimneys: 2, pavilion: 1 })); k.at(W * .1, 0, 4.6, 0, () => boat(k, r, 52)); }
  // wooden stairs up the rock
  k.chunk('bd-stairs', { twoSided: true }); for (const [x0, dir] of [[-W * .27, 1], [W * .3, -1]]) { const n = 5, run = 13; let x = x0, y = Y, z = zc + 1.5; for (let i = 0; i < n; i++) { const s = (i % 2 ? -1 : 1) * dir, x1 = x + s * run, y1 = mix(Y, top(x0), (i + 1) / n), z1 = Math.max(face(x, (i + 1) / n)[2], face(x1, (i + 1) / n)[2]) + 1.4, w = 1.9;
    k.quad([x, y - .2, z + w], [x1, y1 - .2, z + w], [x1, y1 + .25, z + w], [x, y + .25, z + w], M.timber); k.quad([x, y, z + w], [x1, y1, z + w], [x1, y1, z], [x, y, z], M.timber); k.bar([x, y + 1.15, z + w], [x1, y1 + 1.15, z + w], .07, M.white, 3); for (let j = 0; j <= 4; j++) { const t = j / 4, X = mix(x, x1, t), yy = mix(y, y1, t); k.bar([X, yy, z + w], [X, yy + 1.15, z + w], .06, M.white, 3); } k.bar([x1, Y, z + w], [x1, y1, z + w], .16, M.timber, 4); k.bar([mix(x, x1, .5), Y, z + w], [mix(x, x1, .5), mix(y, y1, .5), z + w], .13, M.timber, 4);
    k.quad([x1 - 1.4, y1, z + w + .1], [x1 + 1.4, y1, z + w + .1], [x1 + 1.4, y1, z1 - 1.5], [x1 - 1.4, y1, z1 - 1.5], M.timber); k.quad([x1 - 1.4, y1 - .35, z + w + .1], [x1 + 1.4, y1 - .35, z + w + .1], [x1 + 1.4, y1, z + w + .1], [x1 - 1.4, y1, z + w + .1], M.timber); if (i < n - 1) spark(k, x1, y1 + 3, z + w, .3); x = x1; y = y1; z = Math.min(z, z1); } }
  // the church of Katarina: a cross of four arms, a drum, a wide dome and a lantern
  k.chunk('bd-katarina'); const [cx, cz] = dome; k.at(cx, land(cx, cz) + 5, cz, .12, () => {
    const K = ST.Kit, w = S('kat', { kind: 'facade', color: '#a08250', tex: 'stucco', trim: '#b5a98f', bay: 5, floor: 13, base: 13, win: [2, 6.6], sill: 3.2, arch: 1, surround: .35, band: .3, panes: 3, lit: .7, warm: .45, power: .8 }), wd = S('katd', { kind: 'facade', color: '#a68c5c', tex: 'stucco', trim: '#b9ae97', bay: 4.4, floor: 9, base: 9, win: [1.7, 5], sill: 2.2, arch: 1, surround: .3, band: .3, panes: 3, lit: .9, warm: .55, power: .5 }), ws = S('kats', { color: '#a08250', tex: 'stucco' });
    k.walls(K.rect(0, 0, 17, 40), -10, 13, w); k.walls(K.rect(0, 0, 40, 17), -10, 13, w); k.cornice(K.rect(0, 0, 17, 40), 13, .9, .6, M.corn); k.cornice(K.rect(0, 0, 40, 17), 13, .9, .6, M.corn);
    k.gable(0, 0, 40, 17, 13, 7, M.black, { wall: ws, over: .5 }); k.at(0, 0, 0, PI / 2, () => k.gable(0, 0, 40, 17, 13, 7, M.black, { wall: ws, over: .5 }));
    for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) k.at(x * 10.5, 0, z * 10.5, 0, () => { k.walls(K.rect(0, 0, 5, 5), -10, 17, ws); k.cornice(K.rect(0, 0, 5, 5), 17, .6, .35, M.corn); k.lathe(0, 0, [[3.3, 17], [3, 18.4], [1.5, 20.4], [1.1, 22], [1.3, 22.3], [0, 26]], 6, M.patina, { flat: true }); });
    const g = K.ring(0, 0, 9.6, 12, PI / 12); k.walls(g, 14, 27, wd); k.cornice(g, 27.2, 1, .8, M.corn); k.lathe(0, 0, [[10.2, 27.2], [10.1, 29], [9.4, 32], [7.8, 35.2], [5.4, 37.8], [3, 39.2], [2.9, 39.6]], 16, M.patina); k.walls(K.ring(0, 0, 2.3, 8), 39.4, 44.6, M.flood); k.lathe(0, 0, [[2.9, 44.6], [2.7, 45.8], [1.3, 47.6], [.5, 49], [.35, 52]], 8, M.patina); k.ball(0, 52.6, 0, .9, M.gold, 6); k.bar([0, 53, 0], [0, 57, 0], .16, M.gold, 4); k.bar([-1, 55.4, 0], [1, 55.4, 0], .16, M.gold, 4); });
});

// ---------- a natural shore ----------
B.wood = piece((k, o, r) => {
  const { width: W = 350, seed = 1 } = o, n2 = noise(seed + 90), D = 125, shore = (x) => -3 - 15 * n2(x / 48 + 7) - 5 * n2(x / 15), fall = (x) => ss(-8, 34, W / 2 - Math.abs(x));
  const land = (x, z) => { const d = shore(x) - z; return d < 0 ? -.2 + d * .5 : mix(-1.6, 1, .35 + .65 * fall(x)) * ss(0, 5, d) * (.9 + 1.6 * n2(x / 13, z / 11)) + 17 * fall(x) * ss(5, 105, d) * (.45 + .95 * n2(x / 85 + 2, z / 120)); };
  // clearings with cottages: x, z, turn
  const cot = []; for (let i = 0; i < Math.max(2, Math.round(W / 85)); i++) { const n = Math.max(2, Math.round(W / 85)), x = -W / 2 + W * (i + .3 + r() * .4) / n; cot.push([x, shore(x) - 13 - r() * 9, (r() - .5) * .9]); }
  const clear = (x, z) => cot.every(([a, b]) => Math.abs(x - a) > 9 || z < b - 8);
  const parts = Math.max(1, Math.round(W / 130)); let left = 150;
  for (let p = 0; p < parts; p++) {
    const a = -W / 2 + W * p / parts, b = a + W / parts, w = b - a; k.chunk('bd-wood' + p); k.terrain(a, -D, b, 4, Math.round(w / 7), 13, land, M.floor, { skip: -.9, style: (x, y, z, s) => { const d = shore(x) - z; return d < 6 + 8 * n2(x / 21, 5) || s > .16 ? M.rock : d < 22 ? M.grass : M.floor; } });
    // the mass of the wood: simple crowns, tallest on the ridge
    k.chunk('bd-crowns' + p, { twoSided: true }); const n = Math.round(w * 1.02); for (let i = 0; i < n; i++) { const x = mix(a, b, r()), d = 12 + r() ** 1.3 * 92, z = shore(x) - d; if (!clear(x, z) || fall(x) < .06) continue; const grove = n2(x / 30, z / 30 + 20), kind = grove > .7 && d < 60 ? 2 : grove > .38 ? (r() < .7 ? 1 : 0) : (r() < .8 ? 0 : 1); crown(k, r, x, land(x, z) - .5, z, (kind === 2 ? 9 : 12) + r() * 7, kind); }
    for (let i = 0; i < Math.min(W, 370) * .43 * w / W && left > 0; i++) { const x = mix(a, b, r()), z = shore(x) - 6 - r() * r() * 34; if (!clear(x, z)) continue; left--; const grove = n2(x / 30, z / 30 + 20), t = grove > .5 ? 'birch' : r() < .75 ? 'pine' : 'spruce'; k.tree(t, x, land(x, z) - .3, z, t === 'birch' ? 8 + r() * 6 : 10 + r() * 8); }
    // reeds in the quiet corners
    k.chunk('bd-reed' + p, { twoSided: true, shadow: false }); const e = k.edge; k.edge = 0; for (let i = 0; i < w * 1.9; i++) { const x = mix(a, b, r()); if (n2(x / 26, 60) < .56) continue; const z = shore(x) + 1 + r() * 4, h = 1.1 + r() * .9, s = .16 + r() * .22; k.tri([x - s, -.3, z], [x + s, -.3, z], [x + (r() - .5) * .8, h, z], M.reed, { n: [0, .5, .87] }); } k.edge = e;
  }
  k.chunk('bd-cottages'); cot.forEach(([x, z, t], i) => {
    const y = land(x, z - 3) - .1; k.at(x, y, z, t, () => { house(k, r, { w: 9 + r() * 3, d: 7, m: M.small[i % 4 === 2 ? 4 : 0], floors: i % 3 ? 0 : 1, roof: 'gable', pitch: .5, rs: i % 2 ? M.black : M.tile, lod: 2, left: 1, right: 1, down: 2.5, chimneys: 1 }); k.box(0, 0, 1.2, 4, .4, 2.6, M.timber); spark(k, 1.6, 2.4, .3, .3); });
    // a jetty, a red boathouse on some, a flag pole
    const s = shore(x), L = 12 + r() * 10, jx = x + 6 + r() * 5, jz = shore(jx); k.box(jx, .75, jz + L / 2 - 4, 1.9, .3, L, M.timber); k.box(jx, .75, jz + L - 5, 6, .3, 2, M.timber); for (let j = 0; j < 4; j++) for (const q of [-.8, .8]) k.bar([jx + q, -2, jz + j / 3 * (L - 6)], [jx + q, 1.1, jz + j / 3 * (L - 6)], .13, M.timber, 3);
    if (i % 2 === 0) k.at(x - 10, .5, shore(x - 10) + 1.5, 0, () => { k.walls(ST.Kit.rect(0, -3, 5.4, 7), -2.5, 3, M.small[0].s); k.at(0, 0, -3, PI / 2, () => roofOf(k, -3.7, 3.7, [[3.1, 2.7], [0, 5.2], [-3.1, 2.7]], M.tile2, M.small[0].s, .3)); });
    k.bar([x - 7, land(x - 7, z + 3), z + 3], [x - 7, land(x - 7, z + 3) + 9, z + 3], .09, M.white, 4, .05); if (i % 2) k.light(x + 1.6, y + 2.6, z + 1.2, { power: .7, reach: 8, glow: 1 });
  });
});

// ---------- bridges, along x, centred on 0 ----------
B.bridge = piece((k, o, r) => {
  const kind = o.kind || 'arch', L = o.length || (kind === 'arch' ? 440 : 180), H = o.height || (kind === 'arch' ? 27 : 6.5), w = kind === 'arch' ? 9 : 7;
  if (kind === 'arch') {
    const steel = S('steel', { color: '#6d7873', rough: .55, metal: .2 }), side = S('deck', { color: '#827d74', rough: .8 }), pier = S('pier', { color: '#746e65', tex: 'stucco' }), up = (x) => H - 7 * (2 * x / L) ** 2; // deck height
    // two arches side by side, the right one wider, piers between them, then a viaduct on both sides
    const A = L * .33, C = L * .39, x0 = -(A + C) / 2, xm = x0 + A, x1 = xm + C; k.chunk('bd-bridge-deck'); const n = 28; for (let i = 0; i < n; i++) { const a = mix(-L / 2, L / 2, i / n), b = mix(-L / 2, L / 2, (i + 1) / n), y = up(a), v = up(b); for (const s of [1, -1]) { const f = (h, g, e = 0) => { const q = [[a, y + h, s * (w + e)], [b, v + h, s * (w + e)], [b, v + g, s * (w + e)], [a, y + g, s * (w + e)]]; k.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), h > .2 ? steel : side); }; f(-1.5, .1); f(1, 1.25, .05); } k.quad([a, y, w], [b, v, w], [b, v, -w], [a, y, -w], M.road); k.quad([a, y - 1.5, -w], [b, v - 1.5, -w], [b, v - 1.5, w], [a, y - 1.5, w], side); }
    for (const [a, b] of [[x0, xm], [xm, x1]]) { k.chunk('bd-bridge-arch' + (a === x0 ? 1 : 2)); const c = (a + b) / 2, h = (b - a) / 2, N = 20, y = (x, d = 0) => 3.2 + (up(c) - 2.6 - 3.2) * (1 - ((x - c) / h) ** 2) - d, thick = (x) => 1.1 + 1.1 * Math.abs((x - c) / h); for (const z of [w - 2, 2 - w]) { for (let i = 0; i < N; i++) { const p = mix(a, b, i / N), q = mix(a, b, (i + 1) / N), T = thick(p), U = thick(q), e = .7, P = (x, d, s) => [x, y(x, d), z + s * e]; k.quad(P(p, T, 1), P(q, U, 1), P(q, 0, 1), P(p, 0, 1), steel); k.quad(P(q, U, -1), P(p, T, -1), P(p, 0, -1), P(q, 0, -1), steel); k.quad(P(p, 0, 1), P(q, 0, 1), P(q, 0, -1), P(p, 0, -1), steel); k.quad(P(p, T, -1), P(q, U, -1), P(q, U, 1), P(p, T, 1), steel); }
      const nc = Math.round((b - a) / 9); for (let i = 1; i < nc; i++) { const x = mix(a, b, i / nc); if (up(x) - 1.5 - y(x) > .8) k.bar([x, y(x) - .3, z], [x, up(x) - 1.4, z], .32, steel, 4); } } }
    k.chunk('bd-bridge-piers'); for (const x of [x0, xm, x1]) { k.prism(ST.Kit.rect(x, 0, 7, w * 2 + 3), -6, 4.4, pier, M.cope); for (const z of [w - 2, 2 - w]) k.prism(ST.Kit.rect(x, z, 2.6, 2.4), 4.4, up(x) - 1.4, pier, false); }
    for (const [a, b] of [[-L / 2, x0], [x1, L / 2]]) { const m = Math.max(1, Math.round((b - a) / 17)); for (let i = 0; i <= m; i++) { const x = mix(a, b, i / m); if (Math.abs(x - x0) < 2 || Math.abs(x - x1) < 2) continue; for (const z of [w - 2, 2 - w]) k.prism(ST.Kit.rect(x, z, 1.5, 1.7), -6, up(x) - 1.4, pier, false); } }
    const m = Math.round(L / 34); for (let i = 0; i < m; i++) { const x = mix(-L / 2, L / 2, (i + .5) / m); k.bar([x, up(x), w - .6], [x, up(x) + 8, w - .6], .1, M.iron, 3); k.bar([x, up(x) + 8, w - .6], [x, up(x) + 8.6, w - 2.8], .09, M.iron, 3); k.box(x, up(x) + 8.1, w - 2.8, .9, .35, .6, M.bulb); k.light(x, up(x) + 8.2, w - 2.4, { color: '#ffd09a', power: .9, reach: 13, glow: 1.6 }); }
  } else {
    const st = S('arch', { color: '#736c62', tex: 'blocks', rough: .85 }), dark = S('soffit', { color: '#4e4943', tex: 'blocks', rough: .9 }), n = Math.max(2, Math.round(L / 24)), s = L / n, pw = 3.6, up = (x) => H * (1 - .18 * (2 * x / L) ** 2), N = 10; k.chunk('bd-bridge-low');
    for (let i = 0; i < n; i++) { const c = -L / 2 + (i + .5) * s, h = s / 2 - pw / 2, ar = Math.min(H - 1.7, h * .62), y = (x) => .3 + ar * Math.sqrt(Math.max(0, 1 - (x / h) ** 2)), X = Array.from({ length: N + 1 }, (_, j) => -h * Math.cos(j / N * PI));
      for (let j = 0; j < N; j++) { const a = X[j], b = X[j + 1], P = (x, v, z) => [c + x, v, z]; k.quad(P(a, y(a), w), P(b, y(b), w), P(b, up(c + b), w), P(a, up(c + a), w), st, { uv: [a, y(a), b, up(c + b)] }); k.quad(P(b, y(b), -w), P(a, y(a), -w), P(a, up(c + a), -w), P(b, up(c + b), -w), st); k.quad(P(a, y(a), -w), P(b, y(b), -w), P(b, y(b), w), P(a, y(a), w), dark); }
      for (const q of [-1, 1]) { const a = c + (q < 0 ? -s / 2 : h), b = a + pw / 2; k.quad([a, -3, w], [b, -3, w], [b, up(b), w], [a, up(a), w], st); k.quad([b, -3, -w], [a, -3, -w], [a, up(a), -w], [b, up(b), -w], st); } k.quad([c - h, -3, w], [c - h, -3, -w], [c - h, .4, -w], [c - h, .4, w], dark); k.quad([c + h, -3, -w], [c + h, -3, w], [c + h, .4, w], [c + h, .4, -w], dark);
      if (i) for (const q of [1, -1]) k.prism([[c - s / 2 - pw / 2, q * w], [c - s / 2, q * w + 2.4], [c - s / 2 + pw / 2, q * w]].slice()[q > 0 ? 'slice' : 'reverse'](), -3, 1.6, st, M.cope); }
    const m = n * 2; for (let i = 0; i < m; i++) { const a = mix(-L / 2, L / 2, i / m), b = mix(-L / 2, L / 2, (i + 1) / m), y = up(a), v = up(b); k.quad([a, y, w], [b, v, w], [b, v, -w], [a, y, -w], M.road); for (const [z, e] of [[w, 1], [-w, -1]]) { const f = (h, g, q) => { const t = [[a, y + h, z + e * q], [b, v + h, z + e * q], [b, v + g, z + e * q], [a, y + g, z + e * q]]; k.quad(...(e > 0 ? t : [t[1], t[0], t[3], t[2]]), M.cope); }; f(-.3, .1, .35); f(.1, 1.15, 0); const t = [[a, y + .1, z + e * .35], [b, v + .1, z + e * .35], [b, v + .1, z], [a, y + .1, z]]; k.quad(...(e > 0 ? t : [t[1], t[0], t[3], t[2]]), M.cope); } }
    for (let i = 0; i <= n; i += 1) { const x = -L / 2 + i * s; if (i && i < n && (n < 9 || i % 2)) post(k, x, up(x), w - .3, { h: 5 }); }
  }
});

// ---------- the working harbour ----------
B.harbour = piece((k, o, r) => {
  const W = o.width || 300, Y = 1.8, n2 = noise((o.seed ?? 1) + 150), crane = S('crane', { color: '#46545a', rough: .6, metal: .3 }), craneR = S('craner', { color: '#6b3527', rough: .6, metal: .3 }), shed = S('shed', { kind: 'facade', color: '#613628', tex: 'brick', trim: '#85745d', bay: 4.6, floor: 4, base: 4.6, win: [2.2, 1.7], sill: 1.5, panes: 2, surround: 0, ground: 1, band: .1, lit: .25 }), tin = S('tin', { color: '#85837a' }), tank = S('tank', { color: '#a09b90', rough: .6 });
  k.chunk('bd-harbour'); quay(k, -W / 2, W / 2, -40); k.terrain(-W / 2, -215, W / 2, -39, 20, 11, (x, z) => (z > -45 ? Y - .1 : Y + 9 * ss(-70, -140, z) * n2(x / 60, z / 60)), M.ground);
  // low sheds, brick or tin, with a monitor roof or a row of gables
  let x = -W / 2 + 8; for (let i = 0; x < W / 2 - 30; i++) { const w = 34 + r() * 30, d = 22, h = 7 + r() * 5.5, b = r() < .55, z = -20 - r() * 12, c = x + w / 2; x += w + 10 + r() * 12; if (c + w / 2 > W / 2) break; k.at(c, Y, z, 0, () => { k.walls(ST.Kit.rect(0, -d / 2, w, d), -1, h, b ? shed : tin); if (i % 3 === 1) { const n = Math.round(w / 11), s = w / n; for (let j = 0; j < n; j++) k.at(-w / 2 + (j + .5) * s, 0, -d / 2, PI / 2, () => roofOf(k, -d / 2, d / 2, [[s / 2, h], [0, h + 3.6], [-s / 2, h]], M.black, b ? M.stone[5].s : tin)); } else { roofOf(k, -w / 2, w / 2, [[.5, h - .1], [-d / 2, h + 3.4], [-d - .5, h - .1]], i % 2 ? M.oxide : M.grey, b ? M.stone[5].s : tin); k.box(0, h + 2, -d / 2, w * .7, 2.8, 4.5, S('monitor', { kind: 'facade', color: '#4b4f50', bay: 2.2, floor: 2.8, base: 2.8, win: [1.7, 1.2], sill: .7, surround: 0, band: 0, panes: 0, lit: .5 }), M.black); } }); }
  // tanks and a silo row
  for (let i = 0; i < 3; i++) k.cyl(-W * .4 + i * 19, -74 - i * 3, 8, 0, 14 + i, 12, tank); for (let i = 0; i < 5; i++) k.cyl(W * .16 + i * 8.4, -66, 4.3, 0, 33, 8, M.concrete); k.box(W * .16 + 16.8, 33, -66, 43, 6, 7.5, tin, M.black); k.box(W * .16 - 7, 0, -66, 7, 44, 8, M.slab, M.black);
  // power station with its stacks
  k.box(-W * .06, 0, -92, 58, 24, 30, shed, M.black); k.box(-W * .06 + 8, 24, -92, 30, 9, 20, tin, M.black); for (const [a, h, q] of [[-W * .06 - 18, 88, 3.6], [-W * .06 - 4, 104, 3.9], [-W * .06 + 40, 72, 3]]) { k.cyl(a, -98, q, 0, h * .84, 12, M.concrete, { r1: q * .72, top: false }); k.cyl(a, -98, q * .72, h * .84, h, 12, M.iron, { r1: q * .66 }); for (const s of [.62, .98]) { spark(k, a, h * s, -98 + q + .3, .7, M.red); } k.light(a, h, -98, { color: '#ff3a24', power: .9, reach: 5, glow: 2.4 }); }
  // cranes: a four-legged portal, a cabin, a leaning lattice jib
  const jib = (P, Q, a, b, st, n) => { const c = [P, Q], at = (t, sx, sy) => { const w = mix(a, b, t); return [mix(P[0], Q[0], t) + sy * w * .6, mix(P[1], Q[1], t) + sy * w * .75, mix(P[2], Q[2], t) + sx * w]; }, ks = [[-1, 0], [1, 0], [0, 1]]; for (const q of ks) k.bar(at(0, ...q), at(1, ...q), .17, st, 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) k.bar(at(i / n, ...ks[j]), at((i + 1) / n, ...ks[(j + 1) % 3]), .1, st, 3); };
  const lu = (x, z, t, st, g) => { k.chunk('bd-crane' + Math.round(x)); k.at(x, Y, z, 0, () => { for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { k.bar([a * 5, 0, b * 5], [a * 2.4, 13, b * 2.4], .5, st, 4, .4); k.bar([a * 5, .4, b * 5], [-b * 3.4, 8, a * 3.4], .16, st, 3); } k.box(0, 13, 0, 6.4, 1.2, 6.4, st); k.at(0, 14.2, 0, t, () => { k.box(-2, 0, 0, 9, 4, 5, st, M.black); k.box(3.6, 1, 1.4, 2.4, 2.6, 2, M.cabin2 ||= S('cab', { kind: 'glass', color: '#8b8f8d', bay: 1.2, floor: 2.6, base: 2.6, win: [.95, 1.7], sill: .5, lit: .8, surround: 0, band: 0 }), M.black); const P = [2, 4, 0], T = [-3, 15, 0], Q = [2 + 27 * Math.cos(g), 4 + 30 * Math.sin(g), 0]; for (const s of [-1.6, 1.6]) { k.bar([1, 4, s], T, .2, st, 3); k.bar([-5.5, 4, s], T, .2, st, 3); } jib(P, Q, 1.3, .3, st, 9); k.bar(T, Q, .08, M.iron, 3); k.bar(T, [mix(P[0], Q[0], .55), mix(P[1], Q[1], .55), 0], .08, M.iron, 3); k.bar(Q, [Q[0], 3, 0], .05, M.iron, 3); k.light(Q[0], Q[1] + .4, 0, { color: '#ffd7a8', power: .5, reach: 6, glow: 1.3 }); }); }); };
  lu(-W * .36, -7.5, .5, crane, .95); lu(-W * .25, -7.5, 2.5, crane, .75); lu(W * .07, -7.5, .2, craneR, 1.05); lu(W * .4, -7.5, 2.8, crane, .85);
  // two bridge cranes for containers
  k.chunk('bd-gantry'); for (const x of [W * .2, W * .29]) k.at(x, Y, -9, 0, () => { for (const z of [6, -9]) for (const a of [-6, 6]) { k.bar([a, 0, z], [a, 31, z], .5, craneR, 4); } for (const z of [6, -9]) { k.bar([-6, 12, z], [6, 12, z], .4, craneR, 4); k.bar([-6, 31, z], [6, 31, z], .5, craneR, 4); } for (const a of [-6, 6]) { k.bar([a, 12, 6], [a, 12, -9], .35, craneR, 4); k.bar([a, 0, -9], [a, 12, 6], .22, craneR, 3); k.bar([a, 31, 6], [a, 46, 1], .35, craneR, 4); k.bar([a, 31, -9], [a, 46, 1], .35, craneR, 4); } for (const a of [-1.6, 1.6]) { k.bar([a, 30, -22], [a, 30, 8], .55, craneR, 4); k.bar([a, 30, 8], [a, 46, 33], .5, craneR, 4); k.bar([a, 46, 1], [a, 41, 25], .1, M.iron, 3); k.bar([a, 46, 1], [a, 30.5, -20], .1, M.iron, 3); } k.bar([-6, 46, 1], [6, 46, 1], .35, craneR, 4); k.box(0, 25.5, -3, 4, 4, 5, tin, M.black); spark(k, 0, 46.8, 1.6, .6, M.red); });
  // containers in stacks
  k.chunk('bd-boxes'); const high = [0, 1, 2, 3, 4], cs = ['#5f2f23', '#3d525d', '#85827a', '#48563f', '#77602f'].map((c, i) => S('box' + i, { color: c })); high.forEach((_, c) => { const n = 1 + (r() * 3.6 | 0), a = W * (.13 + .24 * c / 4); for (let i = 0; i < n; i++) for (const z of [-14, -17]) k.box(a + r() * .8, Y + i * 2.6, z, 12.2, 2.6, 2.5, cs[r() * 5 | 0]); });
  k.at(-W * .16, 0, 6, 0, () => boat(k, r, 46, S('hull', { color: '#3a4650', rough: .5 }))); const nl = Math.round(W / 36); for (let i = 0; i < nl; i++) post(k, -W / 2 + W * (i + .5) / nl, Y, -3.4, { h: 10, color: '#ffe0b8' });
  for (let i = 0; i < 26; i++) k.tree(r() < .5 ? 'birch' : 'pine', (r() - .5) * W, Y + 1, -112 - r() * 25, 10 + r() * 6);
  // stores behind, and a wood to close the view
  for (let i = 0; i < 5; i++) { const c = -W * .46 + 14 + i * W * .235; if (Math.abs(c + W * .06) < 50) continue; k.at(c, Y + 1, -92 - r() * 12, (r() - .5) * .2, () => house(k, r, { w: 22 + r() * 12, d: 15, m: i % 2 ? M.stone[5] : M.flats[i % 4], floors: 3 + (r() * 2 | 0), roof: i % 2 ? 'gable' : 'flat', rs: M.grey, lod: 1, left: 1, right: 1, down: 4, chimneys: 1 })); }
  k.chunk('bd-hcrest', { twoSided: true, shadow: false }); for (let i = 0; i < W / 4; i++) { const x = (i + r()) * 4 - W / 2, z = -122 - r() * 24; crown(k, r, x, Y + 9 * ss(-70, -140, z) * n2(x / 60, z / 60) - 1.5, z, 10 + r() * 7, r() < .45 ? 0 : 2); }
  // the television tower, far behind: a slim square shaft, a wide head, a mast
  k.chunk('bd-kaknas'); k.at(o.towerX ?? W * .36, 0, -330, .5, () => { k.cur.twoSided = true; const K = ST.Kit, c = M.concrete, g = S('kak', { kind: 'glass', color: '#6d6a63', bay: 1.6, floor: 3.4, base: 3.4, win: [1.3, 2], sill: .7, surround: 0, band: 0, lit: .75 }); k.dome(0, 0, 150, -6, 24, 16, M.floor, { rings: 3 }); for (let i = 0; i < 60; i++) { const a = r() * 6.28, q = 15 + r() * 110; crown(k, r, Math.sin(a) * q, 24 * Math.sqrt(1 - (q / 150) ** 2) - 7, Math.cos(a) * q, 11 + r() * 7, r() < .5 ? 0 : 2); }
    k.prism(K.rect(0, 0, 8.6, 5), 14, 128, c, false); k.prism(K.rect(0, 0, 5, 8.6), 14, 128, c, false); k.prism(K.rect(0, 0, 13.5, 13.5), 124, 134, g, c); k.cap_(K.rect(0, 0, 13.5, 13.5), 124, c, true); for (let i = 0; i < 4; i++) k.box(0, 134 + i * 4.2, 0, i % 2 ? 9 : 11.5, 3.2, i % 2 ? 9 : 11.5, i % 2 ? c : g, c); k.box(0, 114, 0, 11, 3, 11, c); k.cyl(0, 0, 1.1, 150, 166, 6, M.white, { r1: .8 }); k.cyl(0, 0, .6, 166, 182, 5, craneR, { r1: .3 }); k.light(0, 182, 0, { color: '#ff3a24', power: 1, reach: 5, glow: 2.6 }); k.light(0, 151, 7, { color: '#ff3a24', power: .8, reach: 5, glow: 2 }); });
});

// ---------- Grona Lund, the amusement park on Djurgarden ----------
B.gronalund = piece((k, o, r) => {
  const W = 250, Y = 1.8, n2 = noise((o.seed ?? 1) + 210), wood = S('coaster', { color: '#8d7857', rough: .85, snow: .5 }), rail = S('rail', { color: '#6e2c20', rough: .6 }), pale = S('pale', { color: '#aea99f', rough: .5 }), glow = (n, c, p = 26) => S('gl-' + n, { kind: 'glow', color: '#c9c0b0', light: c, power: p, snow: 0 }), soft = (n, c) => glow(n, c, 7), G = { pinkSoft: soft('pinks', '#ff4f98'), blueSoft: soft('blues', '#4f95ff'), warm: glow('warm', '#ffb45e', 34), pink: glow('pink', '#ff3f8f'), blue: glow('blue', '#3f8bff', 30), green: glow('green', '#45ff9a', 18), red: glow('red', '#ff3a24', 30), gold: glow('gold', '#ffd070', 34) };
  k.chunk('bd-lund'); quay(k, -W / 2, W / 2, -34); const land = (x, z) => z > -36 ? Y - .1 : Y + 15 * ss(-50, -130, z) * (.4 + .8 * n2(x / 70, z / 70)) * ss(0, 40, W / 2 + 14 - Math.abs(x)); k.terrain(-W / 2, -140, W / 2, -33, 20, 8, land, M.grass, { style: (x, y, z) => z > -62 ? M.pave : M.grass });
  k.chunk('bd-lwood', { twoSided: true }); for (let i = 0; i < 125; i++) { const x = (r() - .5) * (W - 6), z = -78 - r() * 48; crown(k, r, x, land(x, z) - .6, z, 10 + r() * 8, r() < .7 ? 2 : 1); }
  // the wooden coaster: a closed track on a forest of posts
  // heights: a lift hill, then hills that get lower; far side and near side give two crossing layers
  const cx = -58, cz = -41, N = 104, hills = [8, 36, 6, 28, 8, 22, 7, 31, 6, 19, 9, 25, 6, 17], track = (t) => { const a = t * PI * 2 + 2.6, w = 1 + .2 * Math.cos(a * 2), u = t * hills.length, i = Math.floor(u), f = u - i, g = (1 - Math.cos(f * PI)) / 2; return [cx + 50 * Math.cos(a) * w, Y + mix(hills[i % hills.length], hills[(i + 1) % hills.length], g), cz + 20 * Math.sin(a) * w]; }, P = Array.from({ length: N }, (_, i) => track(i / N));
  k.chunk('bd-twister'); const dirs = P.map((p, i) => { const q = P[(i + 1) % N], o = P[(i + N - 1) % N], x = q[0] - o[0], z = q[2] - o[2], l = Math.hypot(x, z); return [-z / l, x / l]; }), out = (i, s) => { const j = (i + N) % N, p = P[j], d = dirs[j]; return [p[0] + d[0] * s, p[1], p[2] + d[1] * s]; };
  for (let i = 0; i < N; i++) { for (const s of [-1.1, 1.1]) k.bar(out(i, s), out(i + 1, s), .3, rail, 3); if (i % 2) { spark(k, P[i][0], P[i][1] + 1.2, P[i][2] + 1.6, .32, G.warm); continue; } const p = P[i], h = p[1] - Y, foot = (s) => { const q = out(i, s * (1.4 + h * .075)); return [q[0], Y - .2, q[2]]; }, L = [foot(-1), out(i, -1.4)], R = [foot(1), out(i, 1.4)], at = (A, y) => { const t = cl((y - Y) / h); return A[0].map((v, j) => mix(v, A[1][j], t)); };
    k.bar(L[0], L[1], .21, wood, 3); k.bar(R[0], R[1], .21, wood, 3); const nb = Math.max(1, Math.round(h / 4.6)); for (let j = 0; j < nb; j++) { const y = Y + h * j / nb, v = Y + h * (j + 1) / nb; k.bar(at(L, v), at(R, v), .13, wood, 3); k.bar(at(j % 2 ? L : R, y), at(j % 2 ? R : L, v), .12, wood, 3); }
    const q = P[(i + 2) % N], hq = q[1] - Y, m = Math.max(1, Math.round(Math.min(h, hq) / 5.2)), leg = (g) => { const e = out(i + 2, g * (1.4 + hq * .075)), A = [e[0], Y - .2, e[2]], B = out(i + 2, g * 1.4); return (y) => { const t = cl((y - Y) / hq); return A.map((v, j) => mix(v, B[j], t)); }; }, at2 = leg(1), at3 = leg(-1); for (let j = 1; j <= m; j++) { const y = Y + Math.min(h, hq) * j / m; k.bar(at(R, y), at2(y), .13, wood, 3); k.bar(at(L, y), at3(y), .13, wood, 3); if ((i / 2 + j) % 2) k.bar(at(R, y - Math.min(h, hq) / m), at2(y), .11, wood, 3); }
    spark(k, p[0], p[1] + 1.1, p[2] + 1.6, .3, G.warm); }
  // a train going over the top of the lift hill
  for (let i = 0; i < 5; i++) { const t = track((1.02 + i * .075) / hills.length); k.box(t[0], t[1] + .3, t[2], 2.3, 1.7, 2.3, i ? S('train', { color: '#3f5f73', rough: .4 }) : rail); }
  // free fall: a square lattice tower with a ring of seats and a crown
  const lattice = (x, z, h, a, st, step, rr) => { const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (const q of c) k.bar([x + q[0] * a, Y, z + q[1] * a], [x + q[0] * a, h, z + q[1] * a], rr, st, 3); const n = Math.round((h - Y) / step); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const y = mix(Y, h, i / n), v = mix(Y, h, (i + 1) / n), p = c[j], q = c[(j + 1) % 4], e = (i + j) % 2; k.bar([x + (e ? p : q)[0] * a, y, z + (e ? p : q)[1] * a], [x + (e ? q : p)[0] * a, v, z + (e ? q : p)[1] * a], rr * .55, st, 3); } };
  k.chunk('bd-freefall'); { const x = 22, z = -34, h = 92; lattice(x, z, h, 1.7, pale, 3.6, .3); k.lathe(x, z, [[2.6, h - 1], [4.6, h + .6], [4.6, h + 2], [2.2, h + 3.4]], 10, rail, { flat: true }); k.lathe(x, z, [[1.8, h + 3.4], [.3, h + 9], [.1, h + 15]], 6, pale); k.lathe(x, z, [[2.6, 56], [4.8, 56.4], [4.8, 58.6], [2.6, 59]], 12, rail, { flat: true }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.box(x + Math.sin(a) * 5, 55.6, z + Math.cos(a) * 5, .8, 1.6, .8, pale); } for (let y = 8; y < h; y += 4.2) { spark(k, x - 1.7, y, z + 2, .5, G.pink); spark(k, x + 1.7, y, z + 2, .5, G.pink); } for (let i = 0; i < 8; i++) spark(k, x - 4 + i * 8 / 7, h + 1.3, z + 4.8 - Math.abs(i - 3.5) * .3, .5, G.gold); k.quad([x - .35, 4, z + 1.95], [x + .35, 4, z + 1.95], [x + .35, h - 2, z + 1.95], [x - .35, h - 2, z + 1.95], G.pinkSoft); k.light(x, h + 15, z, { color: '#ff3a24', power: .9, reach: 5, glow: 2.2 }); k.light(x, 30, z + 3, { color: '#ff5fa0', power: .7, reach: 16, glow: 3 }); k.light(x, 62, z + 3, { color: '#ff5fa0', power: .5, reach: 12, glow: 3 }); }
  // the swing tower: a slim mast, a star of arms, seats thrown outwards
  k.chunk('bd-swing'); { const x = 78, z = -38, h = 118; lattice(x, z, h, 1.15, pale, 3.4, .26); k.lathe(x, z, [[1.2, h], [.25, h + 5], [.08, h + 12]], 6, pale); const y = 84; k.lathe(x, z, [[1.9, y], [2.6, y + 1], [2.6, y + 4], [1.6, y + 5]], 8, rail, { flat: true }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + .13, s = Math.sin(a), c = Math.cos(a), q = (R, v) => [x + s * R, v, z + c * R]; k.bar(q(2, y + 3), q(8.6, y + 2), .2, rail, 3, .12); k.bar(q(1.8, y + 5), q(8.4, y + 2.1), .07, M.iron, 3); k.bar(q(8.6, y + 2), q(15.5, y - 7.5), .06, M.iron, 3); k.box(...q(15.6, y - 9), .9, 1.6, .9, i % 2 ? rail : pale); spark(k, ...q(8.7, y + 2), .5, i % 2 ? G.blue : G.gold); } for (let v = 10; v < h; v += 5) spark(k, x, v, z + 1.6, .5, G.blue); k.quad([x - .3, 4, z + 1.4], [x + .3, 4, z + 1.4], [x + .3, h - 2, z + 1.4], [x - .3, h - 2, z + 1.4], G.blueSoft); k.light(x, h + 12, z, { color: '#ff3a24', power: .9, reach: 5, glow: 2.2 }); k.light(x, y + 2, z + 3, { color: '#5b9bff', power: .6, reach: 14, glow: 3.4 }); k.light(x, 34, z + 3, { color: '#5b9bff', power: .6, reach: 14, glow: 2.6 }); }
  // the waterfront: small show houses, tents, a carousel, a stage
  k.chunk('bd-booths'); let x = -W / 2 + 5; const cols = [M.small[1], M.small[0], M.small[2], M.small[3], M.stone[9], M.small[4]], lit = [G.gold, G.pink, G.warm, G.blue, G.green, G.red]; for (let i = 0; x < W / 2 - 12; i++) { const w = 10 + r() * 12, c = x + w / 2, z = -11 - r() * 4; x += w + 1.5 + r() * 6; if (c > W / 2 - 8) break; const m = cols[(i * 5 + (r() * 2 | 0)) % 6]; k.at(c, Y, z, 0, () => { const top = house(k, r, { w, d: 9, m, floors: c < 0 ? 0 : r() < .6 ? 1 : 0, roof: c < 0 ? (r() < .5 ? 'hip' : 'gable') : ['mansard', 'front', 'gable', 'hip'][r() * 4 | 0], rs: [M.green, M.black, M.tile, M.oxide][r() * 4 | 0], lod: 1, left: 1, right: 1, down: 0, chimneys: 0 }); if (c > 0 && r() < .3) turret(k, w / 2 - 1.5, -1, 0, top + 2, 1.9, m.f, M.green, r() * 3 | 0); const g = lit[i % 6], H = m.o.base; k.quad([-w / 2, H, .5], [w / 2, H, .5], [w / 2, H + .4, .5], [-w / 2, H + .4, .5], g); for (let j = 0; j <= 5; j++) spark(k, -w / 2 + w * j / 5, H + 3 + (j % 2) * .6, .55, .24, lit[(i + j) % 6]); }); if (i % 2) k.light(c, Y + 5, z + 3, { color: ['#ffc27d', '#ff7fb0', '#ffb060', '#7fb4ff', '#8fffc0', '#ff8a70'][i % 6], power: 1, reach: 11, glow: 1.6 }); }
  const tent = (x, z, R, h, a, b) => { for (let i = 0; i < 16; i++) k.lathe(x, z, [[R, Y + h * .45], [R * .42, Y + h * .72], [0, Y + h]], 1, i % 2 ? a : b, { arc: [i / 16 * PI * 2, (i + 1) / 16 * PI * 2], flat: true }); k.lathe(x, z, [[R * .96, Y], [R * .96, Y + h * .46]], 12, pale, { flat: true }); k.bar([x, Y + h, z], [x, Y + h + 4, z], .1, pale, 3); for (let i = -4; i <= 4; i++) spark(k, x + R * Math.sin(i * .33), Y + h * .45, z + R * Math.cos(i * .33) + .3, .3, G.gold); };
  tent(-117, -27, 6.5, 12, rail, pale); tent(10, -24, 8, 15, rail, pale); tent(50, -27, 10, 17, S('tentg', { color: '#4f7a68' }), pale); tent(106, -28, 7, 13, rail, pale);
  for (let i = 0; i < 8; i++) post(k, -W / 2 + W * (i + .5) / 8, Y, -3.2, { h: 5 });
  for (let i = 0; i < 34; i++) { const x = (r() - .5) * W, f = i < 12, z = f ? -8 : -56 - r() * 18; k.tree(f ? 'linden' : r() < .7 ? 'linden' : 'pine', x, f ? Y : land(x, z) - .3, z, f ? 6 + r() * 2 : 11 + r() * 6); }
});
}
