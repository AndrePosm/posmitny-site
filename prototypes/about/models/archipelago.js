// Stockholm study: the outer archipelago in the last light.
// Every island is a few whalebacks melted together, then bent, cracked and stepped by noise, the way the ice left them.
{
const ST = window.ST;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Where the wooden boat lies: x, z and the turn about y (as in k.at) that puts its long side, local x, along the rock. Deep water.
ST.archipelagoCove = [64, 67.5, -.10];

ST.models.archipelago = (k) => {
  const R = ST.random(41), S = ST.style;
  // ---------- noise: smooth slopes on a square lattice, about -.7 to .7 ----------
  const P = new Uint8Array(512), G = new Float32Array(512); for (let i = 0; i < 256; i++) { P[i] = i; const a = i / 256 * 6.2832; G[i * 2] = Math.cos(a); G[i * 2 + 1] = Math.sin(a); } for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; } P.copyWithin(256, 0, 256);
  const N = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, I = i & 255, J = j & 255, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), g = (p, q, x, y) => { const h = P[P[I + p & 255] + (J + q & 255)] * 2; return G[h] * x + G[h + 1] * y; }; const m = g(0, 0, a, b), n = g(1, 0, a - 1, b), o = g(0, 1, a, b - 1), r = g(1, 1, a - 1, b - 1); return (m + (n - m) * u) * (1 - v) + (o + (r - o) * u) * v; };
  const fbm = (x, y) => N(x, y) + .5 * N(x * 2.1 + 9, y * 2.1) + .25 * N(x * 4.3, y * 4.3 + 5);

  // ---------- styles ----------
  const rock = S('ar-rock', { kind: 'rock', color: '#82746b', trim: '#524e47', rough: .82, snow: .84 }), rockB = S('ar-rock-red', { kind: 'rock', color: '#8f7466', trim: '#5f554c', rough: .82, snow: .84 }), rockD = S('ar-rock-dark', { kind: 'rock', color: '#6f655f', trim: '#4a4842', rough: .85, snow: .5 }), rockFar = S('ar-rock-far', { kind: 'rock', color: '#7a6d66', trim: '#544e48', rough: .85, snow: .86 });
  const pale = S('ar-washed', { kind: 'grass', color: '#776c64', trim: '#796b62', rough: .75, snow: .72 }), pale2 = S('ar-washed-2', { kind: 'grass', color: '#857a70', trim: '#8f7c70', rough: .7, snow: .55 }), grass = S('ar-grass', { kind: 'grass', color: '#5b5c35', trim: '#7f7048' }), heather = S('ar-heather', { kind: 'grass', color: '#5a5438', trim: '#5e4c42' }), moss = S('ar-moss', { kind: 'grass', color: '#343f20', trim: '#4a4a28' });
  const juni = S('ar-juniper', { kind: 'leaf', color: '#3f5434' }), heath = S('ar-heath', { kind: 'leaf', color: '#5c5c38' }), ling = S('ar-ling', { kind: 'leaf', color: '#4c413f' }), under = S('ar-under', { kind: 'leaf', color: '#435530' });

  // ---------- the shape of one island ----------
  // blobs: [x, z, half length, half width, turn, height]; the right end of each is plucked: shorter and steeper
  const ICE = .30, ci = Math.cos(ICE), si = Math.sin(ICE), smax = (a, b, r) => { const h = Math.max(r - Math.abs(a - b), 0) / r; return Math.max(a, b) + h * h * r * .25; };
  const shape = (o) => {
    const B = o.blobs.map((b) => [...b.slice(0, 4), Math.cos(b[4]), Math.sin(b[4]), b[5]]), q = o.rough ?? 1, w = o.warp ?? 1, sh = o.shift || 0;
    // returns [height, height of the soil's bed, how deep the hollow is]
    return (x, z) => {
      const X = x + sh, Z = z - sh, x1 = x + w * (9 * N(X / 41, Z / 41 + 3) + 3.2 * N(X / 13 + 7, Z / 13)), z1 = z + w * (7 * N(X / 37 + 31, Z / 37) + 2.6 * N(X / 12, Z / 12 + 19));
      let h = -9; for (const b of B) { const dx = x1 - b[0], dz = z1 - b[1], u = (dx * b[4] + dz * b[5]), v = (-dx * b[5] + dz * b[4]) / b[3], U = u / (b[2] * (u > 0 ? .8 : 1.1)), d = Math.sqrt(U * U + v * v); h = smax(h, b[6] * (1 - Math.pow(d, u > 0 ? 2.9 : 2.1)), 2.4); }
      if (o.cove) { const [cx, cz, cr] = o.cove, d = Math.hypot(x - cx, (z - cz) * 1.25) / cr; h = Math.min(h, -4 + 7 * Math.max(0, d - .45) * 1.9); }
      if (h < -3.2) return [-3.6, -3.6, -1];
      const a = X * ci + Z * si, b = -X * si + Z * ci, on = cl((h + .6) / 3.4), big = Math.abs(N(a / 33, b / 13)), mid = Math.abs(N(a / 13 + 40, b / 5.5));
      const bed = h + q * on * (5.2 * (big - .2) + .9 * (mid - .2)); let y = bed + q * on * 1.1 * (mid - .15);
      if (q > .4) { // joints: two families of long cracks, and ledges where the ice tore blocks away
        const lineAt = (c, n, s) => { const t = c / s + .55 * n, i = Math.floor(t); return [Math.abs(t - i - .5) * s, i]; };
        const [t1, i1] = lineAt(a * .86 + b * .5, N(X / 24, Z / 24 + 60), 12), [t2, i2] = lineAt(-a * .42 + b * .9, N(X / 21 + 80, Z / 21), 15), p1 = ss(-.12, .2, N(X / 17, i1 * 3.7)), p2 = ss(-.15, .2, N(i2 * 5.1, Z / 19 + a / 40));
        y -= q * on * (.95 * p1 * Math.exp(-t1 * t1 * .5) + .8 * p2 * Math.exp(-t2 * t2 * .55));
        const L = q * ss(.02, .3, N(X / 29 + 11, Z / 23 + 70)) * .8 * on, s = 1.7, yy = (y + .35 * N(X / 9, Z / 9)) / s, f = Math.floor(yy); y += (((f + ss(.35, .95, yy - f)) * s) - y) * L;
        y += .16 * N(X / 2.6, Z / 2.6) * on;
      }
      if (y < .3) y -= (.3 - y) * 1.3; // dives steeply, so no thin film lies in the plane of the water
      return [y, bed, .24 - big + .25 * (.2 - mid)];
    };
  };

  // ---------- an island: rock, a pale washed band at the waterline, soil in the hollows ----------
  // The layers are separate skins that dive under each other, so their borders are smooth lines and not steps of the grid.
  const island = (o) => {
    const f = shape(o), [x0, z0, x1, z1] = o.box, c = o.cell, nx = Math.ceil((x1 - x0) / c), nz = Math.ceil((z1 - z0) / c), W = nx + 3, H = new Float32Array(W * (nz + 3)), D = H.slice(), M = H.slice(), C = H.slice();
    for (let j = 0; j < nz + 3; j++) for (let i = 0; i < W; i++) {
      const x = x0 + (i - 1) * c, z = z0 + (j - 1) * c, [y, bed, hollow] = f(x, z), n = j * W + i; H[n] = y;
      const soil = hollow * 3.4 + (o.soil ?? 0) + 1.2 * fbm(x / 21 + 5, z / 21) + .3 * N(x / 3, z / 3); M[n] = Math.min(soil, (y - 2.2 - .9 * N(x / 11, z / 11)) * .8) + (o.bias ? o.bias(x, z) : 0); D[n] = bed;
    }
    for (let j = 1; j < nz + 2; j++) for (let i = 1; i < W - 1; i++) { const n = j * W + i, g = Math.hypot(H[n + 1] - H[n - 1], H[n + W] - H[n - W]) / (2 * c); M[n] -= 2.2 * Math.max(0, g - .42); C[n] = ((H[n - 1] + H[n + 1] + H[n - W] + H[n + W]) / 4 - H[n]) / c; }
    for (let n = 0; n < M.length; n++) D[n] = M[n] < -.7 ? Math.min(D[n], H[n]) - .5 : D[n] + cl(M[n] * .55, -.8, .2);
    const at = (A, x, z) => { const u = cl((x - x0) / c + 1, 0, W - 1.001), v = cl((z - z0) / c + 1, 0, nz + 1.999), i = u | 0, j = v | 0, a = u - i, b = v - j, n = j * W + i; return (A[n] * (1 - a) + A[n + 1] * a) * (1 - b) + (A[n + W] * (1 - a) + A[n + W + 1] * a) * b; };
    const skin = (A, st, opt, a0, a1, b0, b1) => {
      const get = (x, z) => A[(Math.round((z - z0) / c) + 1) * W + Math.round((x - x0) / c) + 1], n0 = k.n; k.terrain(x0 + a0 * c, z0 + b0 * c, x0 + a1 * c, z0 + b1 * c, a1 - a0, b1 - b0, get, st, opt);
      for (let i = n0; i < k.n; i++) { // normals across the borders of the pieces, and shade in the cracks
        const X = k.f[i * 8], Z = k.f[i * 8 + 2], n = (Math.round((Z - z0) / c) + 1) * W + Math.round((X - x0) / c) + 1, l = A[n - 1], r = A[n + 1], u = A[n - W], d = A[n + W], gx = (l - r) / (2 * c), gz = (u - d) / (2 * c), q = 127 / Math.hypot(gx, 1, gz), s = i * 32 + 12;
        k.i8[s] = gx * q; k.i8[s + 1] = q; k.i8[s + 2] = gz * q; const e = ((l + r + u + d) / 4 - A[n]) / c; k.i8[s + 3] = 127 * cl(1 - e * 3.2, .35, 1);
      }
    };
    // a patch: the part of a skin where the mask is above zero, cut along a true line
    const patch = (A, masks, st, lift, a0, a1, b0, b1) => {
      const e = k.edge, sd = k.seed(); k.edge = 0; const V = (i, j) => { const n = (j + 1) * W + i + 1, gx = (A[n - 1] - A[n + 1]) / (2 * c), gz = (A[n - W] - A[n + W]) / (2 * c), q = 1 / Math.hypot(gx, 1, gz); return [x0 + i * c + gx * q * lift, A[n] + q * lift, z0 + j * c + gz * q * lift, gx * q, q, gz * q, ...masks.map((m) => m[n])]; };
      for (let j = b0; j < b1; j++) for (let i = a0; i < a1; i++) {
        const n = (j + 1) * W + i + 1; if (masks.some((m) => m[n] <= 0 && m[n + 1] <= 0 && m[n + W] <= 0 && m[n + W + 1] <= 0)) continue; const p = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];
        for (let g of [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]) { masks.forEach((_, m) => { const o = [], h = 6 + m; g.forEach((u, q) => { const v = g[(q + 1) % g.length]; if (u[h] > 0) o.push(u); if (u[h] > 0 !== v[h] > 0) { const f = u[h] / (u[h] - v[h]); o.push(u.map((w, r) => w + (v[r] - w) * f)); } }); g = o; }); if (g.length < 3) continue; const id = g.map((u) => k.v(u, [u[3], u[4], u[5]], u[0], u[2], st, sd, 0, 0)); for (let q = 2; q < id.length; q++) k.idx.push(id[0], id[q - 1], id[q]); }
      } k.edge = e;
    };
    const field = (fn) => { const Q = new Float32Array(H.length); for (let n = 0; n < Q.length; n++) Q[n] = fn(x0 + (n % W - 1) * c, z0 + (Math.floor(n / W) - 1) * c, n); return Q; };
    const over = (n) => D[n] > H[n] - .04, top = (x, z) => 2.3 * N(x / 19, z / 19 + 90) + 1.1 * N(x / 6.5, z / 6.5) + .7 * N(x / 2.6, z / 2.6);
    const crack = o.band && field((x, z, n) => H[n] < .3 ? -1 : C[n] * 2.4 - .26 + .25 * N(x / 6, z / 6)), w0 = o.band && field((x, z, n) => H[n] - .34 - .3 * N(x / 5, z / 5)), w1 = o.band && field((x, z, n) => 1.2 + top(x, z) - H[n]), w2 = o.band && field((x, z, n) => .45 + .5 * top(x, z) + 1.9 * N(x / 4.2 + 60, z / 4.2) - H[n]);
    const mossM = o.wood && field((x, z, n) => Math.min(M[n] + .1, o.wood(x, z) - .02)), lingM = o.soil != null && field((x, z, n) => Math.min(over(n) || over(n + 1) || over(n - 1) ? 1 : -1, N(x / 9 + 50, z / 9) + .3 * N(x / 2.7, z / 2.7) - .12, mossM ? .3 - mossM[n] : 1));
    const T = Math.max(12, Math.round((o.tile ?? 90) / c)), rk = o.rock ?? rock;
    for (let b = 0; b < nz; b += T) for (let a = 0; a < nx; a += T) {
      const a1 = Math.min(nx, a + T), b1 = Math.min(nz, b + T); if (!o.join) k.chunk('ar-' + o.name + a + '-' + b);
      const id = (x, z) => (Math.floor((z - z0) / c) + 1) * W + Math.floor((x - x0) / c) + 1, under = (n) => o.soil != null && D[n] > H[n] + .1; skin(H, rk, { skip: -.7, style: (x, y, z) => { const n = id(x, z); return under(n) && under(n + 1) && under(n + W) && under(n + W + 1) ? null : rk; } }, a, a1, b, b1); const box = [a, a1, b, b1];
      if (o.soil != null) { skin(D, grass, { skip: 0, style: (x, y, z) => { const n = id(x, z); return over(n) || over(n + 1) || over(n + W) || over(n + W + 1) ? grass : null; } }, ...box); if (o.band) patch(D, [lingM], heather, .02, ...box); if (mossM) patch(D, [mossM], moss, .035, ...box); }
      if (o.band) { patch(H, [crack], rockD, .012, ...box); patch(H, [w0, w1], pale, .02, ...box); patch(H, [w0, w2], pale2, .035, ...box); }
    }
    return { y: (x, z) => at(H, x, z), top: (x, z) => at(M, x, z) > 0 ? Math.max(at(H, x, z), at(D, x, z)) : at(H, x, z), soil: (x, z) => at(M, x, z), o };
  };

  // ---------- the main island ----------
  const woodA = (x, z) => ss(70, 118, x + z * -.5) * ss(56, 28, z) - .35 + .8 * N(x / 24 + 3, z / 20) + .4 * ss(30, 8, z) * ss(20, 60, x);
  const A = island({ name: 'main', cell: 1.15, box: [-72, -40, 176, 90], tile: 74, soil: -.3, bias: (x, z) => .62 * ss(64, 34, z + .2 * x) - .08, band: true, wood: woodA, cove: [66, 82, 15],
    blobs: [[16, 42, 54, 31, .06, 12.5], [55, 16, 56, 26, -.1, 10], [112, 30, 58, 38, .05, 11.5], [-14, -4, 44, 15, .22, 4.6], [-50, -18, 18, 7, .3, 2], [140, -4, 40, 20, .2, 7]] });
  // low islets just behind it
  const B = island({ name: 'mid', cell: 2.1, box: [28, -120, 230, -44], tile: 100, soil: -.12, shift: 300, band: true, blobs: [[92, -78, 42, 12, .12, 4.4], [46, -66, 12, 4, .3, 1.3], [172, -88, 50, 19, -.1, 6.5], [128, -104, 26, 8, .1, 3]] });
  // ---------- the long wooded island, with the cottage ----------
  const cot = [6, -153], yard = (x, z) => 1.6 * ss(17, 9, Math.hypot(x - cot[0], (z - cot[1]) * 1.2)), woodC = (x, z) => .3 + 1.1 * N(x / 34, z / 26 + 8) - .5 * ss(-196, -214, z) - .55 * ss(120, 160, Math.abs(x + 2)) - .8 * ss(-158, -138, z) - yard(x, z);
  const C = island({ name: 'wood', cell: 2.6, box: [-176, -262, 176, -118], tile: 120, soil: .45, shift: 700, band: true, wood: woodC, rock: rockB,
    blobs: [[-62, -190, 72, 30, .1, 9.5], [20, -186, 72, 35, -.05, 11], [98, -198, 56, 26, .12, 9], [-124, -200, 34, 13, .25, 3.6], [6, -158, 26, 18, 0, 4], [150, -186, 18, 8, .1, 2.2], [-20, -228, 50, 16, .1, 5]] });
  // ---------- third row ----------
  const woodD = (x, z) => .05 + 1.1 * N(x / 40, z / 30);
  const D = [
    island({ name: 'd1', cell: 4.2, box: [150, -420, 420, -270], tile: 160, soil: .35, shift: 1100, wood: woodD, rock: rockFar, rough: .8, blobs: [[250, -340, 70, 28, .1, 10], [330, -330, 60, 30, -.1, 12], [200, -352, 36, 13, .2, 4]] }),
    island({ name: 'd2', cell: 4, box: [-40, -470, 170, -380], tile: 220, soil: .1, shift: 1500, wood: woodD, rock: rockFar, rough: .8, blobs: [[40, -430, 62, 19, .12, 7], [110, -418, 40, 13, .1, 4.5]] }),
    island({ name: 'd3', cell: 4.6, box: [-400, -480, -190, -370], tile: 220, soil: .25, shift: 1900, wood: woodD, rock: rockFar, rough: .8, blobs: [[-310, -428, 64, 22, .1, 7], [-240, -418, 34, 11, .2, 3.4]] }),
    island({ name: 'd4', cell: 5.5, box: [130, -640, 400, -520], tile: 280, soil: 0, shift: 2300, rock: rockFar, rough: .7, blobs: [[270, -582, 84, 26, .05, 10], [180, -575, 40, 11, .1, 3]] }),
  ];

  // ---------- bare skerries, out to the horizon ----------
  const SK = [[-128, -300, 30, 9, 2.2], [-98, -330, 14, 5, 1.2], [206, -505, 34, 14, 4.4], [-20, -640, 40, 12, 3.6], [70, -760, 30, 9, 2.4], [-330, -720, 46, 12, 3.6], [-160, -860, 46, 12, 3], [330, -800, 62, 18, 7], [150, -960, 48, 13, 4.5], [-560, -900, 56, 15, 4.6], [560, -640, 90, 30, 9], [30, -1180, 56, 14, 4], [-260, -1240, 80, 18, 4], [480, -1180, 84, 22, 8], [-90, -1480, 70, 16, 4.6], [300, -1470, 80, 18, 6], [700, -1000, 120, 34, 11], [-700, -1330, 120, 26, 7]];
  for (let i = 0; i < 34; i++) { const d = 260 + 1240 * Math.sqrt(R()), a = -.52 + 1.25 * R(), x = -40 + Math.sin(a) * d, z = 190 - Math.cos(a) * (d + 190), r = R.range(6, 20) * (.8 + d / 1500); if (z > -270 || (Math.abs(z + 340) < 70 && x > 120) || (Math.abs(z + 425) < 50) || Math.hypot(x - 206, z + 505) < 70) continue; SK.push([x, z, r, r * R.range(.24, .4), R.range(.7, 1.9) * (.7 + r / 40)]); }
  SK.sort((p, q) => Math.atan2(p[0] + 40, 190 - p[1]) - Math.atan2(q[0] + 40, 190 - q[1]));
  let light = null; const stones = [];
  SK.forEach(([x, z, r, w, h], i) => {
    if (i % 5 === 0) k.chunk('ar-skerries' + i); const t = ICE * .5 + R.range(-.15, .15), n = r > 40 ? 26 : r > 22 ? 18 : 13, c = r * 2.7 / n, bl = [[x, z, r, w, t, h]]; if (r > 18) bl.push([x + r * R.range(-.9, -.5), z + w * R.range(-.8, .8), r * .5, w * .55, t, h * .55], [x + r * R.range(.5, .95), z + w * R.range(-.9, .9), r * .42, w * .5, t, h * .4]);
    const s = island({ name: 'sk' + i, join: true, cell: c, tile: 1e4, shift: i * 173, rough: .36, warp: cl(r / 60, .25, 1), rock: R() < .4 ? rockD : rockFar, box: [x - r * 1.6, z - w * 2.2 - 4, x + r * 1.5, z + w * 2.2 + 4], blobs: bl }); if (x === 206) light = s;
  });

  // ---------- boulders ----------
  const boulder = (x, y, z, r, st) => {
    const e = k.edge; k.edge = 0; const sq = [R.range(.8, 1.3), R.range(.55, .85), R.range(.75, 1.1)], turn = R() * 6.28, n = 7, pt = (i, j) => { const b = [-.35, .35, .95][j], q = Math.cos(b) * (.86 + .28 * Math.abs(N(i % n * 2.3 + x, j * 3.1 + z))), a = i / n * 6.2832 + turn; return [x + Math.cos(a) * q * r * sq[0], y + Math.sin(b) * r * sq[1] + r * .12, z - Math.sin(a) * q * r * sq[2]]; };
    const nm = (p) => { const v = [(p[0] - x) / sq[0], (p[1] - y) / sq[1], (p[2] - z) / sq[2]], l = Math.hypot(...v) || 1; return v.map((c) => c / l); }, tp = [x, y + r * sq[1] * 1.05, z];
    for (let i = 0; i < n; i++) { for (let j = 0; j < 2; j++) { const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; k.quad(...q, st, { n: q.map(nm), ao: j ? [.85, .85, 1, 1] : [.4, .4, .85, .85] }); } const q = [pt(i, 2), pt(i + 1, 2), tp]; k.tri(...q, st, { n: q.map(nm) }); } k.edge = e;
  };
  k.chunk('ar-stones', { near: 420 });
  for (let i = 0, n = 0; i < 6000 && n < 130; i++) { const x = R.range(-60, 160), z = R.range(-36, 86), y = A.y(x, z), y2 = A.y(x + 1.5, z + 1.5); if (y < .5 || y > 8 || Math.abs(y - y2) > .8 || Math.abs(y - A.y(x + 1, z - 1.5)) > .7 || Math.hypot(x - 66, z - 78) < 12) continue; if (N(x / 14 + 20, z / 14) < .12) continue; const r = .35 + 1.25 * R() ** 3.2; boulder(x, y - r * .2, z, r, R() < .5 ? rock : rockD); n++; }

  // ---------- veins and joints: thin ribbons laid over the bare rock ----------
  const yOf = (s, x, z) => { const o = s.o, c = o.cell, u = (x - o.box[0]) / c, v = (z - o.box[1]) / c, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => s.y(o.box[0] + (i + m) * c, o.box[1] + (j + n) * c), o1 = q(0, 1), r = q(1, 0); if (a + b < 1) { const d = q(0, 0); return d + a * (r - d) + b * (o1 - d); } const d = q(1, 1); return d + (1 - a) * (o1 - d) + (1 - b) * (r - d); };
  const ribbon = (s, x, z, dir, len, w, st) => { const e = k.edge, sd = k.seed(); k.edge = 0; let p = null, t = dir; const step = .55; for (let d = 0; d <= len; d += step) { t = dir + .9 * N(x / 5 + w * 50, z / 5) + .5 * N(x / 1.7, z / 1.7); const g = w * (.35 + .9 * Math.abs(N(d / 2.3 + w * 90, len))) * Math.min(1, d / 1.5 + .1, (len - d) / 1.5 + .1), c = Math.cos(t), n = Math.sin(t), ok = s.soil(x, z) < -.08 && s.y(x, z) > .7, q = ok && [[x - n * g, 0, z + c * g], [x + n * g, 0, z - c * g]].map((v) => [v[0], yOf(s, v[0], v[2]) + .03, v[2]]); if (p && q) { const h = [(s.y(x - .5, z) - s.y(x + .5, z)), 1, (s.y(x, z - .5) - s.y(x, z + .5))]; k.quad(p[0], q[0], q[1], p[1], st, { seed: sd, n: h }); } p = q; x += c * step; z += n * step; } k.edge = e; };
  const vein = S('ar-vein', { color: '#8d7d74', tex: 'stucco', snow: .7 }), joint = S('ar-joint', { color: '#5a5049', tex: 'stucco', rough: .95, snow: .75 });
  k.chunk('ar-joints', { near: 300, refl: false, shadow: false });
  for (let i = 0, n = 0; i < 900 && n < 92; i++) { const x = R.range(-45, 150), z = R.range(-10, 86); if (A.soil(x, z) > -.1 || A.y(x, z) < 1) continue; const f = R(); f < .12 ? ribbon(A, x, z, .95 + R.range(-.15, .15), R.range(8, 26), R.range(.06, .15), vein) : ribbon(A, x, z, (f < .62 ? -1.15 : f < .85 ? .38 : 1.9) + R.range(-.2, .2), R.range(4, 15), R.range(.04, .13), joint); n++; }

  // ---------- low growth: juniper, heath and ling, as small tilted leaves ----------
  const clump = (x, y, z, r, h, n, st, up = h < .7 ? 1.3 : .5) => { const e = k.edge; k.edge = 0; for (let i = 0; i < n; i++) { const a = R() * 6.283, u = Math.sqrt(R()), v = R(), q = u * r * Math.sqrt(1 - v * v * .8), p = [x + Math.cos(a) * q, y + v * h, z + Math.sin(a) * q], s = (.10 + .13 * R()) * (h < .7 ? .34 : .7 + h * .42), t = R() * 6.283, c = Math.cos(t) * s, d = Math.sin(t) * s, l = (.9 + 1.1 * R()) * s * up * 2, m = [Math.cos(a) * .7 * u, .75, Math.sin(a) * .7 * u], w = R() - .5; k.tri([p[0] - c, p[1] - l * .3, p[2] - d], [p[0] + c, p[1] + l * w * .6, p[2] + d], [p[0] + c * w, p[1] + l, p[2] + d * w + s * w], st, { n: m, ao: [.5, .6, 1] }); } k.edge = e; };
  for (const [g, a, b] of [['w', -60, 30], ['m', 30, 85], ['e', 85, 165]]) {
    k.chunk('ar-heath-' + g, { twoSided: true, near: 330, refl: false, shadow: false });
    for (let i = 0, n = 0; i < 9000 && n < 105; i++) { const x = R.range(a, b), z = R.range(-30, 72), m = A.soil(x, z); if (m < .02 || m > .55 && R() < .6) continue; const y = A.top(x, z), t = N(x / 9 + 50, z / 9); clump(x, y - .05, z, R.range(.5, 1.4), R.range(.12, .4), 38, t > .08 ? (R() < .75 ? ling : heath) : R() < .7 ? heath : juni); n++; }
  }

  // undergrowth: closes the woods between the trunks
  for (const [s, wf, n, tag] of [[A, woodA, 190, 'a'], [C, woodC, 420, 'c'], [D[0], woodD, 100, 'd'], [D[1], woodD, 40, 'e'], [D[2], woodD, 40, 'f']]) { const [x0, z0, x1, z1] = s.o.box; k.chunk('ar-under-' + tag, { twoSided: true, refl: false, shadow: false, near: 700 }); for (let i = 0, m = 0; i < 9000 && m < n; i++) { const x = R.range(x0, x1), z = R.range(z0, z1); if (s.top(x, z) < 2.4 || s.soil(x, z) < 0 || wf(x, z) < .12 + R() * .1) continue; clump(x, s.top(x, z) - .1, z, R.range(1.4, 3), R.range(1.2, 3.2), 21, R() < .6 ? under : juni, .5); m++; } }

  // ---------- trees ----------
  const put = [], tree = (type, x, y, z, h) => { put.push([x, z, h]); k.tree(type, x, y - .12, z, h, { lean: type === 'pine' ? R.range(-.05, .12) : R.range(-.03, .06) }); };
  const wood = (s, want, wf, o = {}) => { const [x0, z0, x1, z1] = s.o.box; let n = 0; for (let i = 0; i < want * 90 && n < want; i++) { const x = R.range(x0, x1), z = R.range(z0, z1), m = wf(x, z), y = s.top(x, z); if (y < (o.low ?? 2.6) || s.soil(x, z) < -.35 || m < .02 + R() * .22) continue; if (o.skip && o.skip(x, z)) continue; const gap = (o.gap ?? 3.4) * (.7 + .6 * R()); if (put.some((p) => Math.hypot(p[0] - x, p[1] - z) < gap)) continue; const deep = cl(m * 1.8 + .25), r = R(); if (r < (o.pine ?? .42)) tree('pine', x, y, z, R.range(4.6, 6.4) + 3 * deep * R()); else if (r < .72) tree('birch', x, y, z, R.range(3.6, 5.2) + 2.6 * deep * R()); else if (r < .79 && deep > .5) tree('spruce', x, y, z, R.range(5, 9)); else tree('bush', x, y, z, R.range(1.5, 3.2)); n++; } };
  wood(A, 84, woodA, { gap: 3.2, skip: (x, z) => z > 54 });
  // single crooked pines, birches and junipers in the cracks of the open rock
  for (let i = 0, n = 0; i < 4000 && n < 64; i++) { const x = R.range(-50, 100), z = R.range(-24, 66), m = A.soil(x, z), y = A.top(x, z); if (m < .1 || y < 2.4 || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < 3) || z > 34 && R() < .75 || N(x / 13 + 4, z / 13) < -.06 && R() < .8) continue; const r = R(); r < .56 ? tree('bush', x, y, z, R.range(1.4, 3)) : r < .8 ? tree('birch', x, y, z, R.range(3.2, 5.4)) : tree('pine', x, y, z, R.range(3.8, 6.6)); n++; }
  wood(B, 26, (x, z) => .5 * ss(120, 150, x) + .7 * N(x / 16, z / 16), { gap: 3.4 });
  wood(C, 176, woodC, { gap: 3.4 });
  wood(D[0], 40, woodD, { gap: 3.6 }); wood(D[1], 14, woodD, { gap: 3.6 }); wood(D[2], 16, woodD, { gap: 3.6 });

  // ---------- the cottage, the sauna, the jetty and the pole ----------
  const falu = S('ar-falu', { kind: 'facade', color: '#6f2c21', tex: 'boards', trim: '#d8d2c4', frame: '#ddd8cb', bay: 2.6, floor: 2.5, base: 2.7, win: [1.05, 1.25], sill: .7, surround: .13, band: 0, recess: .08, panes: 2, lit: .8, warm: .8 }), faluB = S('ar-falu-blind', { color: '#6f2c21', tex: 'boards' }), white = S('ar-white', { color: '#d9d3c6', rough: .7 }), tile = S('ar-tile', { kind: 'tile', color: '#5e3b30', rough: .85 }), felt = S('ar-felt', { kind: 'metal', color: '#33322f', rough: .8 }), stone = S('ar-plinth', { color: '#77706a', tex: 'blocks' }), grey = S('ar-grey-wood', { color: '#847b70', tex: 'boards' }), tar = S('ar-tar', { color: '#4a3a2e', tex: 'boards' }), iron = S('ar-iron', { color: '#24282a', rough: .5, metal: .4 }), warm = S('ar-pane', { kind: 'glow', color: '#6b5a40', light: '#ffb060', power: 2.6, snow: 0 });
  const hut = (w, d, h, roof, wall, blind, st, corner) => { // walls, corners, gable roof with verges; ridge along x
    const p = ST.Kit.rect(0, 0, w, d); k.walls(ST.Kit.grow(p, .06), -1.6, .32, stone); k.wall(-w / 2, d / 2, w / 2, d / 2, .3, h, wall); k.wall(w / 2, d / 2, w / 2, -d / 2, .3, h, wall); k.wall(w / 2, -d / 2, -w / 2, -d / 2, .3, h, blind); k.wall(-w / 2, -d / 2, -w / 2, d / 2, .3, h, wall);
    k.gable(0, 0, w, d, h, roof, st, { over: .45, side: .38, wall: blind }); const s = roof / (d / 2), e = d / 2 + .45;
    for (const x of [-1, 1]) { for (const z of [-1, 1]) { k.box(x * w / 2, .3, z * d / 2, .19, h - .3, .19, corner); const X = x * (w / 2 + .39), a = [X, h - .45 * s - .1, z * e], b = [X, h + roof - .1, 0]; k.bar(a, b, .09, corner, 4); } }
  };
  k.chunk('ar-cottage');
  const cy = C.top(cot[0], cot[1]) + .25;
  k.at(cot[0], cy, cot[1], .16, () => {
    hut(9.4, 5.8, 3.05, 2.5, falu, faluB, tile, white);
    k.box(2.2, 4.4, -.5, .7, 2.1, .7, S('ar-chimney', { color: '#8a5742', tex: 'brick' })); k.box(2.2, 6.5, -.5, .86, .14, .86, white);
    // a glass porch in the middle, white and red
    k.at(-.4, 0, 3.7, 0, () => { k.box(0, -1.4, 0, 2.5, 1.7, 1.9, stone); k.box(0, .3, 0, 2.2, .9, 1.7, faluB); k.box(0, 1.2, 0, 2.1, 1.15, 1.6, warm); for (const x of [-1.08, -.36, .36, 1.08]) k.box(x, 1.2, .83, .1, 1.2, .08, white); k.box(0, 2.35, 0, 2.3, .14, 1.8, white); k.at(0, 0, 0, Math.PI / 2, () => k.gable(0, 0, 1.8, 2.3, 2.48, .85, tile, { over: .2, side: .2, wall: white })); });
    k.light(-.4, 2.2, 7.2, { power: .4, reach: 9, glow: .3 });
    // shed behind, a wood stack
    k.at(8.6, .1, -2.4, -.25, () => hut(3.6, 3, 2.1, 1.1, faluB, faluB, felt, white)); k.box(-6, -.6, -.6, .9, 1.7, 3.2, tar);
  });
  const jx = -9, shore = (x, z, d) => { for (let i = 0; i < 200 && C.y(x, z) > .5; i++) z += d * .3; return z; }, jz = shore(jx, -156, 1);
  k.at(jx, 0, jz, .05, () => { // jetty: 17 m out, with a cross piece
    k.box(0, 1, 7, 1.7, .14, 19, grey); k.box(2.6, 1, 15.4, 5.6, .14, 2, grey); for (let z = -1; z < 17; z += 3) for (const x of [-.75, .75]) k.cyl(x, z, .1, -2, 1.05 + (z > 13 ? .7 : 0), 5, tar); for (const x of [2.6, 5.2]) for (const z of [14.6, 16.2]) k.cyl(x, z, .1, -2, 1.7, 5, tar); k.light(-.7, 1.9, 16, { power: .5, reach: 7, glow: .5 });
    // a rowing boat on its line
    k.at(3.4, 0, 12.4, .06, () => { const s = [[-2, .10, .34], [-1.3, .52, .06], [-.2, .72, -.06], [1, .55, .02], [1.9, .05, .42]].map(([x, w, b]) => [[x, .52 + b * .4, -w], [x, .1 + b, -w * .7], [x, -.12 + b, 0], [x, .1 + b, w * .7], [x, .52 + b * .4, w]]); k.loft(s, white); k.loft(s.map((r) => r.map((p) => [p[0], p[1] + .03, p[2] * .93]).reverse()), grey); });
  });
  k.chunk('ar-sauna');
  const sx = -34; let sz = shore(sx, -168, 1) - 4.5; const sy = Math.max(1.3, C.top(sx, sz));
  k.at(sx, sy, sz, -.12, () => { hut(5.2, 3.6, 2.35, 1.25, S('ar-sauna', { color: '#5b3527', tex: 'boards' }), tar, felt, tar); k.box(0, -.9, 2.9, 5.4, 1.1, 2.3, grey); k.box(-1, 1, 1.82, 1.3, .8, .06, warm); k.box(1.2, .3, 1.82, .85, 1.85, .05, white); k.cyl(1.5, -.4, .14, 2.6, 4.5, 6, iron); k.light(-1, 1.6, 2.6, { power: .55, reach: 7, glow: .4 }); });
  k.chunk('ar-pole', { twoSided: true });
  const px = 17.5, pz = -150, py = C.y(px, pz); k.at(px, py, pz, 0, () => { k.box(0, -.4, 0, .7, .8, .7, stone); k.cyl(0, 0, .085, 0, 11, 6, white, { r1: .045 }); k.ball(0, 11.1, 0, .13, S('ar-gilt', { color: '#b8923e', rough: .4, metal: 1 }), 6);
    // the long pennant that stays up over night
    const blue = S('ar-blue', { color: '#2b5688' }), yel = S('ar-yellow', { color: '#cfa337' }), e = k.edge; k.edge = 0; for (let i = 0; i < 9; i++) { const q = (t) => [.06 + t * 4.6, -t * t * 1.5, Math.sin(t * 7) * .28 * t], a = q(i / 9), b = q((i + 1) / 9), wa = .30 * (1 - i / 9) + .02, wb = .30 * (1 - (i + 1) / 9) + .02; for (const [c, u, v] of [[blue, 0, 1], [yel, -1, 0]]) k.quad([a[0], 10.6 + a[1] + u * wa, a[2]], [b[0], 10.6 + b[1] + u * wb, b[2]], [b[0], 10.6 + b[1] + v * wb, b[2]], [a[0], 10.6 + a[1] + v * wa, a[2]], c); } k.edge = e; });

  // ---------- the lighthouse on its skerry ----------
  k.chunk('ar-light');
  const lx = 204, lz = -505, ly = light.y(lx, lz) - .5, red = S('ar-red', { color: '#93291d', rough: .6 }), lamp = S('ar-lamp', { kind: 'glow', color: '#efe3c0', light: '#ffd9a0', power: 60, snow: 0 });
  k.at(lx, ly, lz, 0, () => {
    k.cyl(0, 0, 2.5, -1, 1.1, 14, stone); k.lathe(0, 0, [[1.95, 1.1], [1.72, 4]], 14, white); k.lathe(0, 0, [[1.72, 4], [1.5, 6.8]], 14, red); k.lathe(0, 0, [[1.5, 6.8], [1.34, 9]], 14, white); k.lathe(0, 0, [[1.34, 9], [1.95, 9.45], [1.95, 9.65]], 14, white); k.cap_(ST.Kit.ring(0, 0, 1.95, 14), 9.65, iron);
    const g = ST.Kit.ring(0, 0, 1.85, 10); g.forEach((p, i) => { const q = g[(i + 1) % 10]; k.bar([p[0], 9.65, p[1]], [p[0], 10.6, p[1]], .035, iron, 3); for (const y of [10.12, 10.6]) k.bar([p[0], y, p[1]], [q[0], y, q[1]], .03, iron, 3); });
    k.cyl(0, 0, 1.05, 9.65, 10.2, 10, red, { top: false }); k.lathe(0, 0, [[.95, 10.2], [.95, 11.5]], 10, lamp); k.lathe(0, 0, [[1.2, 11.45], [1.05, 11.75], [.35, 12.4], [.12, 12.6], [.08, 13.4], [0, 13.5]], 10, red); k.light(0, 10.9, 0, { power: 2, reach: 40, glow: 3.2, color: '#ffdca6' });
    k.box(0, 1.1, 1.9, .9, 1.9, .3, red); k.at(8, light.y(lx + 8, lz) - ly, .5, .1, () => hut(4.6, 3.4, 2.3, 1.4, faluB, faluB, tile, white));
  });
};
}
