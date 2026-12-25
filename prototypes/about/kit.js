// Stockholm study, part 1: the building kit.
// Everything in the city is generated here from numbers: no model files, no photos, no libraries.
//
// UNITS metres, y up, waterline at y = 0. A place looks at its viewer along +z: water and camera on +z, land on -z, x to the right.
// VERTEX 32 bytes: position f32x3 | normal i8x3 + ao | uv f32x2 | style u16 + seed u16 | edge xy, edge strength, sway u8x4
window.ST = window.ST || {};
{
const ST = window.ST;
const lin = (c) => { if (Array.isArray(c)) return c; const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); };
ST.lin = lin;

// ---------- styles: one row of a small float texture for each material ----------
const KIND = { plain: 0, facade: 1, metal: 2, leaf: 3, rock: 4, grass: 5, glow: 6, glass: 7, paving: 8, tile: 9 };
const TEX = { none: 0, stucco: 1, brick: 2, blocks: 3, boards: 4 };
const rows = [], names = new Map();
ST.styles = rows;
// Style options and defaults. Colours are '#rrggbb' (sRGB) or linear [r,g,b].
const BASE = {
  kind: 'plain',      // plain | facade | metal (standing-seam roof) | tile (clay roof) | leaf | rock | grass | glow (a lamp, lit after dark) | glass (curtain wall) | paving
  color: '#cccccc', trim: '#e8e0d0', rough: .8, metal: 0, tex: 'none', // tex: none | stucco | brick | blocks | boards
  // facade and glass: a grid of windows. Sizes in metres.
  bay: 3, floor: 3.4, base: 4, win: [1.15, 1.8], sill: .9, recess: .22, // base = height of the ground floor
  frame: '#e9e4d8', panes: 1,  // panes: 0 one sheet, 1 cross with a transom, 2 six small panes, 3 vertical bars
  arch: 0, surround: .14, pediment: 0, band: .1,  // arch 0..1 rounds the top; surround = trim width; band = string course height
  ground: 1,          // ground floor: 0 blind, 1 windows like above, 2 tall arched openings, 3 shop fronts with doors
  lit: .45, warm: 1,  // share of windows lit at night, strength of their light
  snow: 1,            // how much snow it takes (only on faces that look up)
  light: '#ffb566', power: 0, // glow colour and strength for kind 'glow'; for facade: power = warm uplight from street level at night
};
const style = (name, o = {}) => {
  if (names.has(name)) return names.get(name);
  const s = { ...BASE, ...o }, id = rows.length;
  rows.push([...lin(s.color), KIND[s.kind], ...lin(s.trim), s.rough, s.bay, s.floor, s.win[0], s.win[1], s.sill, s.recess, s.lit, s.warm, ...lin(s.frame), s.panes, s.arch, s.surround, s.pediment, s.band, s.base, s.ground, s.metal, s.snow, ...lin(s.light), s.power + TEX[s.tex] * 100]);
  rows[id].o = s; names.set(name, id); return id;
};
ST.style = style; ST.styleOf = (id) => rows[id].o; ST.names = names;

// ---------- a repeatable random ----------
ST.random = (seed) => { let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); f.pick = (l) => l[Math.floor(f() * l.length)]; return f; };

class Kit {
  constructor(seed = 1) {
    this.n = 0; this.cap = 1 << 14; this.buf = new ArrayBuffer(this.cap * 32); this.views(); this.idx = []; this.chunks = []; this.trees = []; this.lights = [];
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.stack = []; this.rnd = ST.random(seed); this.seedNo = seed * 977 % 65536; this.sway = 0; this.edge = 1; this.chunk('main');
  }
  views() { this.f = new Float32Array(this.buf); this.i8 = new Int8Array(this.buf); this.u16 = new Uint16Array(this.buf); this.u8 = new Uint8Array(this.buf); }
  // A chunk is culled and drawn as one. near: draw only when the camera is closer than this. refl:false keeps it out of the water mirror. shadow:false casts none.
  // group: a name the scene can animate or hide (see 'grow' in engine.js).
  chunk(name, o = {}) { const c = this.cur; if (c) c.count = this.idx.length - c.start; if (c && !c.count) this.chunks.pop(); this.cur = { name, start: this.idx.length, count: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], near: 1e9, refl: true, shadow: true, group: '', ...o }; this.chunks.push(this.cur); return this; }
  // ----- transforms: at(x,y,z,turn,fn,scale) runs fn in a moved, turned (radians, about y) and scaled frame -----
  at(x, y, z, turn, fn, s = 1) {
    const m = this.m, c = Math.cos(turn) * s, d = Math.sin(turn) * s, sx = Array.isArray(s) ? s : null;
    const r = sx ? [Math.cos(turn) * sx[0], 0, Math.sin(turn) * sx[2], x, 0, sx[1], 0, y, -Math.sin(turn) * sx[0], 0, Math.cos(turn) * sx[2], z] : [c, 0, d, x, 0, s, 0, y, -d, 0, c, z];
    this.stack.push(m); this.m = Kit.mul(m, r); fn(this); this.m = this.stack.pop(); return this;
  }
  // tilt(ax,ay,az,fn): turn about x, then z (radians), for masts, leaning trunks, rafters
  tilt(rx, rz, fn) { const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(rz), d = Math.sin(rz); this.stack.push(this.m); this.m = Kit.mul(this.m, [c, -d, 0, 0, a * d, a * c, -b, 0, b * d, b * c, a, 0]); fn(this); this.m = this.stack.pop(); return this; }
  static mul(a, b) { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; }
  pt(p) { const m = this.m; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]]; }
  // direction by the inverse transpose, so squashed frames still light correctly
  dir(n) { const m = this.m, [a, b, c, , d, e, f, , g, h, i] = m; const r = [(e * i - f * h) * n[0] + (f * g - d * i) * n[1] + (d * h - e * g) * n[2], (c * h - b * i) * n[0] + (a * i - c * g) * n[1] + (b * g - a * h) * n[2], (b * f - c * e) * n[0] + (c * d - a * f) * n[1] + (a * e - b * d) * n[2]]; const l = Math.hypot(...r) || 1; return [r[0] / l, r[1] / l, r[2] / l]; }
  // ----- raw vertices -----
  v(p, n, u, v, st, seed, ex, ey, ao = 1) {
    if (this.n === this.cap) { this.cap *= 2; const b = new ArrayBuffer(this.cap * 32); new Uint8Array(b).set(new Uint8Array(this.buf)); this.buf = b; this.views(); }
    const i = this.n++, q = this.pt(p), d = this.dir(n), f = i * 8, b = i * 32, c = this.cur;
    this.f[f] = q[0]; this.f[f + 1] = q[1]; this.f[f + 2] = q[2]; for (let k = 0; k < 3; k++) { this.i8[b + 12 + k] = Math.round(d[k] * 127); if (q[k] < c.lo[k]) c.lo[k] = q[k]; if (q[k] > c.hi[k]) c.hi[k] = q[k]; }
    this.i8[b + 15] = Math.round(ao * 127); this.f[f + 4] = u; this.f[f + 5] = v; this.u16[i * 16 + 12] = st; this.u16[i * 16 + 13] = seed; this.u8[b + 28] = ex * 255; this.u8[b + 29] = ey * 255; this.u8[b + 30] = this.edge * 255; this.u8[b + 31] = this.sway * 255;
    return i;
  }
  seed() { return this.seedNo = (this.seedNo * 25173 + 13849) % 65536; }
  // quad a,b,c,d counter-clockwise seen from outside. o: uv [u0,v0,u1,v1] (a=u0v0, c=u1v1), ao [4], n normal(s), seed
  quad(a, b, c, d, st, o = {}) {
    const n = o.n || Kit.norm(a, b, c, d), N = Array.isArray(n[0]) ? n : [n, n, n, n], s = o.seed ?? this.seed(), A = o.ao || [1, 1, 1, 1];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), [u0, v0, u1, v1] = o.uv || [0, 0, w, h];
    const i = this.v(a, N[0], u0, v0, st, s, 0, 0, A[0]); this.v(b, N[1], u1, v0, st, s, 1, 0, A[1]); this.v(c, N[2], u1, v1, st, s, 1, 1, A[2]); this.v(d, N[3], u0, v1, st, s, 0, 1, A[3]);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  tri(a, b, c, st, o = {}) {
    const n = o.n || Kit.norm(a, b, c, c), N = Array.isArray(n[0]) ? n : [n, n, n], s = o.seed ?? this.seed(), w = Math.hypot(b[0] - a[0], b[2] - a[2]), A = o.ao || [1, 1, 1], t = o.uv || [0, 0, w, 0, w / 2, Math.abs(c[1] - a[1])];
    const i = this.v(a, N[0], t[0], t[1], st, s, 0, 0, A[0]); this.v(b, N[1], t[2], t[3], st, s, 1, 0, A[1]); this.v(c, N[2], t[4], t[5], st, s, 0, 1, A[2]); this.idx.push(i, i + 1, i + 2); return this;
  }
  static norm(a, b, c, d) { let x = 0, y = 0, z = 0; const P = [a, b, c, d]; for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; x += (p[1] - q[1]) * (p[2] + q[2]); y += (p[2] - q[2]) * (p[0] + q[0]); z += (p[0] - q[0]) * (p[1] + q[1]); } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
  // ----- walls and volumes -----
  // A wall from (x0,z0) to (x1,z1); its outside is on the right hand when you walk from the first point to the second... seen from outside it runs left to right.
  // Windows are fitted so that whole bays and whole floors always fill the wall. o.blank: no windows on it (uses style o.blank or the same one).
  wall(x0, z0, x1, z1, y0, y1, st, o = {}) {
    const L = Math.hypot(x1 - x0, z1 - z0), H = y1 - y0, s = ST.styleOf(st); let U = L, V = H;
    if (s.kind === 'facade' || s.kind === 'glass') { U = Math.max(1, Math.round(L / s.bay)) * s.bay; V = s.base + Math.max(0, Math.round((H - s.base) / s.floor)) * s.floor; if (H < s.base * .8) V = H; }
    return this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], st, { uv: [0, 0, U, V], ...o });
  }
  // A closed footprint [[x,z],...] listed so that walls face outwards: for a rectangle front-left, front-right, back-right, back-left (front = +z).
  walls(poly, y0, y1, st, o) { const s = this.seed(); poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; this.wall(p[0], p[1], q[0], q[1], y0, y1, Array.isArray(st) ? st[i] : st, { seed: (s + i * 311) % 65536, ...o }); }); return this; }
  cap_(poly, y, st, down) { const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]), s = this.seed(), e = this.edge; this.edge = 0; const n = [0, down ? -1 : 1, 0]; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = [p[0], y, p[1]], b = [q[0], y, q[1]], m = [c[0], y, c[1]], uv = (t) => [t[0], t[2]]; down ? this.tri(b, a, m, st, { n, seed: s, uv: [...uv(b), ...uv(a), ...uv(m)] }) : this.tri(a, b, m, st, { n, seed: s, uv: [...uv(a), ...uv(b), ...uv(m)] }); }); this.edge = e; return this; }
  prism(poly, y0, y1, st, top = st, o) { this.walls(poly, y0, y1, st, o); if (top != null && top !== false) this.cap_(poly, y1, top); return this; }
  static rect(x, z, w, d) { return [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]]; }
  static ring(x, z, r, n, a0 = 0, rz = r) { return Array.from({ length: n }, (_, i) => { const a = a0 - i / n * Math.PI * 2 + Math.PI / 2; return [x + r * Math.cos(a), z + rz * Math.sin(a)]; }); }
  // box: centred on x,z and standing on y
  box(x, y, z, w, h, d, st, top) { const p = Kit.rect(x, z, w, d); this.prism(p, y, y + h, st, top ?? st); if (y > .5) this.cap_(p, y, st, true); return this; }
  // a moulding that runs round a footprint at height y: out = how far it stands proud, h = its height
  cornice(poly, y, h, out, st) { const g = Kit.grow(poly, out); poly.forEach((p, i) => { const j = (i + 1) % poly.length, a = g[i], b = g[j], q = poly[j]; this.quad([p[0], y - h, p[1]], [q[0], y - h, q[1]], [b[0], y - h * .35, b[1]], [a[0], y - h * .35, a[1]], st, { ao: [.55, .55, .8, .8] }); this.quad([a[0], y - h * .35, a[1]], [b[0], y - h * .35, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], st); this.quad([a[0], y, a[1]], [b[0], y, b[1]], [q[0], y, q[1]], [p[0], y, p[1]], st); }); return this; }
  static grow(poly, o) { const n = poly.length; return poly.map((p, i) => { const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], e = (p, q) => { const x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }, u = e(a, p), v = e(p, b), k = 1 + u[0] * v[0] + u[1] * v[1]; return [p[0] + (u[0] + v[0]) / Math.max(k, .3) * o, p[1] + (u[1] + v[1]) / Math.max(k, .3) * o]; }); }
  // ----- roofs over a rectangle centred on x,z (w along x, d along z), from height y -----
  // gable: ridge along x. hip: ridge along x, four slopes. mansard: steep lower part, flat upper part. pyramid. o.over = eaves overhang, o.wall = style of the gable triangle
  gable(x, z, w, d, y, h, st, o = {}) { const e = o.over ?? .4, W = w / 2 + (o.side ?? .1), D = d / 2, f = h / D, yo = y - e * f, a = [[x - W, yo, z + D + e], [x + W, yo, z + D + e], [x + W, y + h, z], [x - W, y + h, z], [x + W, yo, z - D - e], [x - W, yo, z - D - e]]; this.quad(a[0], a[1], a[2], a[3], st); this.quad(a[4], a[5], a[3], a[2], st); const g = o.wall ?? st, X = w / 2; this.tri([x + X, y, z + D], [x + X, y, z - D], [x + X, y + h, z], g); this.tri([x - X, y, z - D], [x - X, y, z + D], [x - X, y + h, z], g); return this; }
  hip(x, z, w, d, y, h, st, o = {}) { if (d > w) return this.at(x, 0, z, Math.PI / 2, () => this.hip(0, 0, d, w, y, h, st, o)); const e = o.over ?? .4, W = w / 2 + e, D = d / 2 + e, r = Math.max(0, W - D * (o.steep ?? 1)), A = [x - W, y, z + D], B = [x + W, y, z + D], C = [x + W, y, z - D], E = [x - W, y, z - D], R = [x + r, y + h, z], L = [x - r, y + h, z]; if (r > .01) { this.quad(A, B, R, L, st); this.quad(C, E, L, R, st); } else { this.tri(A, B, R, st); this.tri(C, E, R, st); } this.tri(B, C, R, st); this.tri(E, A, L, st); return this; }
  mansard(x, z, w, d, y, h, st, o = {}) { const e = o.over ?? .35, i = o.inset ?? h * .42, k = o.knee ?? .72, h1 = h * k, W = w / 2 + e, D = d / 2 + e, p = Kit.rect(x, z, W * 2, D * 2), q = Kit.rect(x, z, Math.max(.2, W * 2 - i * 2), Math.max(.2, D * 2 - i * 2)); p.forEach((a, j) => { const l = (j + 1) % 4, b = p[l]; this.quad([a[0], y, a[1]], [b[0], y, b[1]], [q[l][0], y + h1, q[l][1]], [q[j][0], y + h1, q[j][1]], st); }); return this.hip(x, z, W * 2 - i * 2, D * 2 - i * 2, y + h1, h - h1, o.top ?? st, { over: .0 }); }
  pyramid(poly, y, h, st, o = {}) { const p = Kit.grow(poly, o.over ?? 0), c = o.tip || p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; this.tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y + h, c[1]], st); }); return this; }
  // ----- round things -----
  // lathe: profile [[radius, y], ...] from bottom to top, turned about the vertical through x,z. o.flat keeps facets (copper spires), o.arc [from,to] radians for part of a turn, o.uv 'wall' gives window coordinates
  lathe(x, z, prof, seg, st, o = {}) {
    const [a0, a1] = o.arc || [0, Math.PI * 2], e = this.edge; this.edge = o.flat ? e : e * .0; const s = this.seed();
    let run = 0; for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], sl = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / sl, nr = (y1 - y0) / sl, per = (a1 - a0) * Math.max(r0, r1);
      for (let i = 0; i < seg; i++) { const t0 = a0 + (a1 - a0) * i / seg, t1 = a0 + (a1 - a0) * (i + 1) / seg, P = (r, t, y) => [x + r * Math.sin(t), y, z + r * Math.cos(t)], N = (t) => [nr * Math.sin(t), ny, nr * Math.cos(t)], q = [P(r0, t0, y0), P(r0, t1, y0), P(r1, t1, y1), P(r1, t0, y1)], uv = [per * i / seg, run, per * (i + 1) / seg, run + sl]; const op = { uv, seed: s }; if (!o.flat) op.n = [N(t0), N(t1), N(t1), N(t0)]; if (r1 < .001) this.tri(q[0], q[1], q[2], st, { n: op.n && op.n.slice(0, 3), seed: s, uv: [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3]] }); else this.quad(...q, st, op); } run += sl; }
    this.edge = e; return this;
  }
  cyl(x, z, r, y0, y1, seg, st, o = {}) { this.lathe(x, z, [[r, y0], [o.r1 ?? r, y1]], seg, st, o); if (o.top !== false) this.cap_(Kit.ring(x, z, o.r1 ?? r, seg), y1, o.top ?? st); return this; }
  dome(x, z, r, y, h, seg, st, o = {}) { const n = o.rings ?? 6; return this.lathe(x, z, Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [i === n ? 0 : r * Math.cos(a), y + h * Math.sin(a)]; }), seg, st, o); }
  ball(x, y, z, r, st, seg = 8) { const n = 5; return this.lathe(x, z, Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + i / n * Math.PI; return [Math.max(0, r * Math.cos(a)) * (i % n ? 1 : 0), y + r * Math.sin(a)]; }), seg, st); }
  // a bar between two points in space, square or round (sides), for lattice, masts, rails, rigging, branches. r1 = radius at the far end
  bar(a, b, r, st, sides = 4, r1 = r) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l), h = Math.abs(t[1]) > .95 ? [1, 0, 0] : [0, 1, 0], c = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let u = c(h, t); const k = Math.hypot(...u); u = u.map((v) => v / k); const w = c(t, u), s = this.seed(), P = (o, R, i) => { const g = (i + .5) / sides * Math.PI * 2, x = Math.cos(g) * R, y = Math.sin(g) * R; return [o[0] + u[0] * x + w[0] * y, o[1] + u[1] * x + w[1] * y, o[2] + u[2] * x + w[2] * y]; }; for (let i = 0; i < sides; i++) this.quad(P(a, r, i), P(a, r, i + 1), P(b, r1, i + 1), P(b, r1, i), st, { seed: s }); return this; }
  path(pts, r, st, sides = 4, close) { for (let i = 0; i < pts.length - (close ? 0 : 1); i++) this.bar(pts[i], pts[(i + 1) % pts.length], r, st, sides); return this; }
  // loft: hulls and shells. sections = array of rings (same number of points each, [x,y,z]); smooth normals. o.close joins each ring round
  loft(sec, st, o = {}) { const R = sec.length, C = sec[0].length, cl = o.close, g = (r, c) => sec[Math.min(R - 1, Math.max(0, r))][cl ? (c + C) % C : Math.min(C - 1, Math.max(0, c))], N = (r, c) => { const a = g(r, c + 1), b = g(r, c - 1), d = g(r + 1, c), e = g(r - 1, c), p = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], q = [d[0] - e[0], d[1] - e[1], d[2] - e[2]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1; return n.map((v) => v / l); }; const s = this.seed(), e = this.edge; if (!o.flat) this.edge = 0; for (let r = 0; r < R - 1; r++) for (let c = 0; c < (cl ? C : C - 1); c++) this.quad(g(r, c), g(r, c + 1), g(r + 1, c + 1), g(r + 1, c), st, { seed: s, ...(o.flat ? {} : { n: [N(r, c), N(r, c + 1), N(r + 1, c + 1), N(r + 1, c)] }) }); this.edge = e; return this; }
  // height field over a rectangle; h(x,z) -> y. Cells whose four corners are all below o.skip are left out. o.style(x,y,z,slope) may pick a style for each cell
  terrain(x0, z0, x1, z1, nx, nz, h, st, o = {}) { const e = this.edge, s = this.seed(), skip = o.skip ?? -1.5, dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, H = Array.from({ length: (nx + 1) * (nz + 1) }, (_, i) => h(x0 + (i % (nx + 1)) * dx, z0 + Math.floor(i / (nx + 1)) * dz)), g = (i, j) => H[Math.min(nz, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))], N = (i, j) => { const a = (g(i - 1, j) - g(i + 1, j)) / (2 * dx), b = (g(i, j - 1) - g(i, j + 1)) / (2 * dz), l = Math.hypot(a, 1, b); return [a / l, 1 / l, b / l]; }; this.edge = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = g(i, j + 1), b = g(i + 1, j + 1), c = g(i + 1, j), d = g(i, j); if (a < skip && b < skip && c < skip && d < skip) continue; const X = x0 + i * dx, Z = z0 + j * dz, S = o.style ? o.style(X + dx / 2, (a + b + c + d) / 4, Z + dz / 2, 1 - N(i, j)[1]) : st; if (S == null) continue; this.quad([X, a, Z + dz], [X + dx, b, Z + dz], [X + dx, c, Z], [X, d, Z], S, { seed: s, uv: [X, Z + dz, X + dx, Z], n: [N(i, j + 1), N(i + 1, j + 1), N(i + 1, j), N(i, j)] }); } this.edge = e; return this; }
  // ----- street furniture and instances -----
  // a street lamp that lights the ground and the walls near it after dark
  lamp(x, y, z, o = {}) { const h = o.h ?? 4.6, i = style('iron', { color: '#1d211f', rough: .5, metal: .6, snow: .2 }), g = style('lampglass', { kind: 'glow', color: '#f5e6c4', light: '#ffc27d', power: 26, snow: 0 }); this.bar([x, y, z], [x, y + h, z], .06, i, 5, .045); this.cyl(x, z, .16, y, y + .7, 6, i, { r1: .08, top: false }); this.lathe(x, z, [[.05, y + h], [.17, y + h + .12], [.21, y + h + .5], [.02, y + h + .56]], 6, g); this.lathe(x, z, [[.27, y + h + .5], [.03, y + h + .78]], 6, i); return this.light(x, y + h + .3, z, o); }
  // only the light: colour, power 0..2, reach in metres, size of the visible glow (0 = none)
  light(x, y, z, o = {}) { const p = this.pt([x, y, z]); this.lights.push({ x: p[0], y: p[1], z: p[2], c: lin(o.color || '#ffc27d'), p: o.power ?? 1, r: o.reach ?? 11, g: o.glow ?? 1 }); return this; }
  // a tree instance: type is a key of ST.trees ('linden','birch','pine','spruce','bush', ...), h its height in metres
  tree(type, x, y, z, h, o = {}) { const p = this.pt([x, y, z]); this.trees.push({ type, x: p[0], y: p[1], z: p[2], h, turn: o.turn ?? this.rnd() * 6.283, seed: o.seed ?? this.rnd(), lean: o.lean ?? 0 }); return this; }
  // ----- a whole house -----
  // Centred on x,z, front to +z. roof: 'mansard' | 'gable' | 'hip' | 'flat' | 'cross' (gable end to the street). floors above the ground floor.
  house(o) {
    const r = this.rnd, { x = 0, z = 0, w = 14, d = 12, y = 0, turn = 0, floors = 4, roof = 'mansard' } = o, st = o.style, s = ST.styleOf(st), rs = o.roofStyle ?? style('roof-dark', { kind: 'metal', color: '#2f3236', rough: .55 }), tr = o.trimStyle ?? st, H = o.h ?? s.base + floors * s.floor, trim = o.cornice ?? style('cornice', { color: '#d9cdb4', rough: .8 }), ch = o.chimney ?? style('chimney', { color: '#8c5a41', tex: 'brick' });
    return this.at(x, y, z, turn, () => {
      const p = Kit.rect(0, 0, w, d); this.walls(p, 0, H, st, o.sides ? {} : undefined); this.cornice(p, H + .05, .55, .42, trim); const rh = o.roofH ?? (roof === 'flat' ? .5 : roof === 'mansard' ? Math.min(6.2, d * .5) : d * .42);
      if (roof === 'mansard') { this.mansard(0, 0, w, d, H, rh, rs); const n = o.dormers ?? Math.max(1, Math.round(w / (s.bay * 1.0)) - 1); for (let i = 0; i < n; i++) this.dormer((i + .5) / n * (w - 2) - w / 2 + 1, H + .5, d / 2 + .05, 1.35, 1.9, 2.2, tr, rs); }
      else if (roof === 'gable') { this.gable(0, 0, w, d, H, rh, rs, { wall: o.gableStyle ?? tr }); const n = o.dormers ?? 0; for (let i = 0; i < n; i++) this.dormer((i + .5) / n * (w - 2) - w / 2 + 1, H + rh * .18, d / 2 * .84, 1.35, 1.7, 2.6, tr, rs); }
      else if (roof === 'cross') this.at(0, 0, 0, Math.PI / 2, () => this.gable(0, 0, d, w, H, o.roofH ?? w * .5, rs, { wall: o.gableStyle ?? tr, over: .15 }));
      else if (roof === 'hip') { this.hip(0, 0, w, d, H, rh, rs); const n = o.dormers ?? 0; for (let i = 0; i < n; i++) this.dormer((i + .5) / n * (w * .66) - w * .33, H + rh * .12, d / 2 * .9, 1.35, 1.7, 2.8, tr, rs); }
      else { this.cap_(p, H, rs); this.cornice(p, H + .6, .5, .2, trim); }
      const nc = o.chimneys ?? Math.round(w / 9 + r() * .8); for (let i = 0; i < nc; i++) { const cx = (i + .3 + r() * .4) / nc * (w - 2) - w / 2 + 1, cz = (r() - .5) * d * .3, cw = 1 + r() * .9; this.box(cx, H + rh * .55, cz, cw, rh * .45 + 1.5 + r(), .75, ch); this.box(cx, H + rh + 1.5 + .6, cz, cw + .16, .16, .92, rs); }
    });
  }
  // a dormer window standing on a roof: x, sill height y, front plane z, width, height, depth
  dormer(x, y, z, w, h, d, wall, roof) { const g = style('dormer-glass', { kind: 'facade', color: '#cfc4ae', bay: 1.4, floor: 2, base: 0, win: [.8, 1.25], sill: .35, surround: .06, band: 0, recess: .08, lit: .35 }), W = w / 2; this.wall(x - W, z, x + W, z, y, y + h, g); this.quad([x + W, y, z], [x + W, y, z - d], [x + W, y + h, z - d], [x + W, y + h, z], roof); this.quad([x - W, y, z - d], [x - W, y, z], [x - W, y + h, z], [x - W, y + h, z - d], roof); return this.at(x, 0, z - d / 2, Math.PI / 2, () => this.gable(0, 0, d, w, y + h, w * .3, roof, { over: .1, side: .12, wall })); }
  done() { this.chunk('end'); this.chunks.pop(); return { vertices: new Uint8Array(this.buf, 0, this.n * 32), indices: new Uint32Array(this.idx), chunks: this.chunks, trees: this.trees, lights: this.lights, tris: this.idx.length / 3 }; }
}
ST.Kit = Kit;
ST.models = ST.models || {}; // name -> (k) => builds a place around its own origin
ST.trees = ST.trees || {};   // type -> (k, lod) => a tree 1 m tall, foot at the origin; lod 0 near, 1 middle, 2 far
}
