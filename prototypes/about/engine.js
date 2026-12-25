// Stockholm study, part 3: the renderer. Plain WebGL 2, no libraries.
window.ST = window.ST || {};
{
const ST = window.ST, S = ST.GL;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
Object.assign(ST, { cl, mix, ss });
// ----- matrices, column by column -----
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const view = (p, r, u, f) => new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * p[0] + r[1] * p[1] + r[2] * p[2]), -(u[0] * p[0] + u[1] * p[1] + u[2] * p[2]), f[0] * p[0] + f[1] * p[1] + f[2] * p[2], 1]);
const model = (x, y, z, turn, s = 1) => { const c = Math.cos(turn) * s, d = Math.sin(turn) * s; return new Float32Array([c, 0, -d, 0, 0, s, 0, 0, d, 0, c, 0, x, y, z, 1]); };
const inv = (m) => { const o = new Float32Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * p - j * n, H = i * q - k * n, I = i * r - l * n, J = j * q - k * p, K = j * r - l * p, L = k * r - l * q, t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G); o[0] = (f * L - g * K + h * J) * t; o[1] = (c * K - b * L - d * J) * t; o[2] = (p * F - q * E + r * D) * t; o[3] = (k * E - j * F - l * D) * t; o[4] = (g * I - e * L - h * H) * t; o[5] = (a * L - c * I + d * H) * t; o[6] = (q * C - n * F - r * B) * t; o[7] = (i * F - k * C + l * B) * t; o[8] = (e * K - f * I + h * G) * t; o[9] = (b * I - a * K - d * G) * t; o[10] = (n * E - p * C + r * A) * t; o[11] = (j * C - i * E - l * A) * t; o[12] = (f * H - e * J - g * G) * t; o[13] = (a * J - b * H + c * G) * t; o[14] = (p * B - n * D - q * A) * t; o[15] = (i * D - j * B + k * A) * t; return o; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
ST.mat = { mul, persp, view, model, inv };
const RAD = Math.PI / 180, aim = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
ST.aim = aim;
// Sunlight after its path through the air, seen from a height in metres
const sunColour = (el, high = 200) => {
  const R = 6371e3, A = 6471e3, y = R + high, s = Math.sin(el), c = Math.cos(el), b = y * s, L = -b + Math.sqrt(b * b - y * y + A * A), n = 40; let r = 0, m = 0, o = 0, low = 1e9;
  for (let i = 0; i < n; i++) { const t = L * ((i + .5) / n) ** 2, dt = L * (((i + 1) / n) ** 2 - (i / n) ** 2), q = Math.hypot(t * c, y + t * s) - R, h = Math.max(0, q); low = Math.min(low, q); r += Math.exp(-h / 8000) * dt; m += Math.exp(-h / 1200) * dt; o += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * dt; }
  const dip = Math.sqrt(2 * high / R), k = 5.2 * ss(-dip - .016, -dip + .016, el); return [[5.8e-6, .65e-6], [13.5e-6, 1.88e-6], [33.1e-6, .085e-6]].map(([a, z]) => k * Math.exp(-(a * r + 3.6e-6 * m + z * o)));
};

ST.engine = (canvas, opt = {}) => {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('WebGL 2 is not available');
  gl.getExtension('OES_texture_float_linear'); const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const touch = matchMedia('(pointer: coarse)').matches, noCull = gl.CULL_FACE;
  // ----- programs, compiled side by side where the browser can -----
  const make = (vs, fs) => { const p = gl.createProgram(), a = gl.createShader(gl.VERTEX_SHADER), b = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(a, vs); gl.shaderSource(b, fs); gl.compileShader(a); gl.compileShader(b); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, u: null }; };
  const ready = (x) => { if (x.u) return x; if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(x.a) || gl.getShaderInfoLog(x.b) || gl.getProgramInfoLog(x.p)); x.u = {}; const n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(x.p, i), k = a.name.replace('[0]', ''); x.u[k] = { l: gl.getUniformLocation(x.p, a.name), t: a.type }; } return x; };
  const P = { sky: make(S.FULL, S.SKY), cloud: make(S.FULL, S.CLOUD), geo: make(S.GEOV, S.GEOF), lite: make(S.GEOV, S.GEOL), shade: make(S.GEOV, S.SHADOWF), top: make(S.GEOV, S.TOPF), lamp: make(S.LAMPV, S.LAMPF), glow: make(S.GLOWV, S.GLOWF), back: make(S.SKYV, S.SKYF), sea: make(S.SEAV, S.SEAF), air: make(S.AIRV, S.AIRF), down: make(S.FULL, S.DOWN), up: make(S.FULL, S.UP), post: make(S.FULL, S.POST), bird: make(S.BIRDV, S.BIRDF) };
  let cur = null, unit_ = 0;
  const use = (x, set = {}) => { cur = ready(x); gl.useProgram(x.p); unit_ = 0; put(set); return cur; };
  const put = (set) => { for (const k in set) { const u = cur.u[k], v = set[k]; if (!u || v == null) continue; switch (u.t) { case gl.FLOAT: v.length ? gl.uniform1fv(u.l, v) : gl.uniform1f(u.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break; default: { const n = UNIT[k]; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(u.t === gl.SAMPLER_3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, v.t || v); gl.uniform1i(u.l, n); } } } };
  const UNIT = { tS: 0, tN: 1, tSh: 2, tG: 3, tL: 4, tY: 5, tV: 6, tC: 7, tR: 8, tH: 7, tA: 9, tB: 10 };
  // ----- textures and targets -----
  const tex = (w, h, f, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, o.mips || 1, f, w, h); const F = o.near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips > 1 ? gl.LINEAR_MIPMAP_LINEAR : F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.rs ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.rt ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
  const target = (w, h, f = gl.RGBA16F, o = {}) => { const t = tex(w, h, f, o), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let z = null; if (o.depth) { z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); } return { t, b, z, w, h }; };
  const free = (x) => { if (!x) return; x.t && gl.deleteTexture(x.t); gl.deleteFramebuffer(x.b); x.z && gl.deleteRenderbuffer(x.z); x.c && gl.deleteRenderbuffer(x.c); };
  const aimAt = (x) => { gl.bindFramebuffer(gl.FRAMEBUFFER, x ? x.b : null); gl.viewport(0, 0, x ? x.w : canvas.width, x ? x.h : canvas.height); };
  const empty = gl.createVertexArray(), full = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  // ----- tiling noise -----
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), lattice = (n) => Float32Array.from({ length: n }, rnd), fade = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  const noise2 = () => {
    const N = 512, h = new Float32Array(N * N), g = new Float32Array(N * N), oct = (o, F, k0) => { let a = .5; for (const p of F) { const L = lattice(p * p); for (let y = 0; y < N; y++) { const Y = y / N * p, j = Y | 0, b = fade(Y - j), J = (j + 1) % p; for (let x = 0; x < N; x++) { const X = x / N * p, i = X | 0, c = fade(X - i), I = (i + 1) % p; o[y * N + x] += a * ((L[j * p + i] * (1 - c) + L[j * p + I] * c) * (1 - b) + (L[J * p + i] * (1 - c) + L[J * p + I] * c) * b); } } a *= k0; } };
    oct(h, [6, 13, 27, 55, 110, 220], .52); oct(g, [9, 17, 37, 73, 150], .55); const d = new Uint8Array(N * N * 4), nr = (o) => { let a = 0, b = 0; for (const v of o) { a += v; } a /= o.length; for (const v of o) b += (v - a) ** 2; b = Math.sqrt(b / o.length); return o.map((v) => cl(.5 + (v - a) / b * .19)); }, H = nr(h), G = nr(g);
    const w = new Float32Array(N * N); oct(w, [8, 17, 35, 60], .55); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = w[y * N + (x + 1) % N] - w[y * N + (x + N - 1) % N], dy = w[((y + 1) % N) * N + x] - w[((y + N - 1) % N) * N + x]; d[i * 4] = H[i] * 255; d[i * 4 + 1] = G[i] * 255; d[i * 4 + 2] = cl(.5 + dx * 5.2) * 255; d[i * 4 + 3] = cl(.5 + dy * 5.2) * 255; }
    const t = tex(N, N, gl.RGBA8, { mips: 10, rs: 1, rt: 1 }); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
  };
  const noise3 = () => {
    const N = 64, d = new Uint8Array(N ** 3 * 2), V = [4, 8, 16, 32].map((p) => [p, lattice(p ** 3)]), W = [5, 11].map((p) => [p, lattice(p ** 3 * 3)]);
    const val = (p, g, X, Y, Z) => { X *= p; Y *= p; Z *= p; const i = X | 0, j = Y | 0, k = Z | 0, a = fade(X - i), b = fade(Y - j), c = fade(Z - k), I = (i + 1) % p, J = (j + 1) % p, K = (k + 1) % p, q = (x, y, z) => g[(z * p + y) * p + x], m = (u, v, t) => u + (v - u) * t; return m(m(m(q(i, j, k), q(I, j, k), a), m(q(i, J, k), q(I, J, k), a), b), m(m(q(i, j, K), q(I, j, K), a), m(q(i, J, K), q(I, J, K), a), b), c); };
    const wor = (p, g, X, Y, Z) => { X *= p; Y *= p; Z *= p; const i = X | 0, j = Y | 0, k = Z | 0; let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = 3 * ((((k + c + p) % p) * p + (j + b + p) % p) * p + (i + a + p) % p), x = i + a + g[q] - X, y = j + b + g[q + 1] - Y, z = k + c + g[q + 2] - Z, e = x * x + y * y + z * z; if (e < m) m = e; } return Math.sqrt(m); };
    for (let z = 0, k = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N, Y = y / N, Z = z / N; let s = 0, a = .5; for (const [p, g] of V) { s += a * val(p, g, X, Y, Z); a *= .5; } const b = 1 - wor(W[0][0], W[0][1], X, Y, Z), c = 1 - wor(W[1][0], W[1][1], X, Y, Z); d[k++] = 255 * cl(s / .94 * .55 + b * .32 + c * .16); d[k++] = 255 * cl(1 - c); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, N, N, N, 0, gl.RG, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t;
  };
  const tN = noise2(), tV = noise3(), sky = target(256, 128, gl.RGBA16F, { mips: 7, rs: 1 });
  const SH = opt.shadow || (touch ? 1024 : 2048), shT = tex(SH, SH, gl.DEPTH_COMPONENT24); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const shB = { b: gl.createFramebuffer(), w: SH, h: SH }; gl.bindFramebuffer(gl.FRAMEBUFFER, shB.b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  const CW = touch ? 512 : 896, CH = touch ? 200 : 288, cloudT = [target(CW, CH), target(CW, CH)];
  let styleT = null, styleN = 0; const E0 = {};
  const styles = () => { if (styleN === ST.styles.length) return; styleN = ST.styles.length; if (styleT) gl.deleteTexture(styleT); styleT = tex(8, styleN, gl.RGBA32F, { near: 1 }); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 8, styleN, gl.RGBA, gl.FLOAT, new Float32Array(ST.styles.flat())); };
  E0.restyle = () => { if (!styleT || styleN !== ST.styles.length) return styles(); gl.bindTexture(gl.TEXTURE_2D, styleT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 8, styleN, gl.RGBA, gl.FLOAT, new Float32Array(ST.styles.flat())); };

  // ----- meshes -----
  const attrs = () => { const F = 32; [[0, 3, gl.FLOAT, 0], [1, 4, gl.BYTE, 12, 1], [2, 2, gl.FLOAT, 16], [4, 4, gl.UNSIGNED_BYTE, 28, 1]].forEach(([i, n, t, o, z]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, !!z, F, o); }); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 2, gl.UNSIGNED_SHORT, F, 24); };
  const mesh = (g, inst) => { const va = gl.createVertexArray(); gl.bindVertexArray(va); const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.vertices, gl.STATIC_DRAW); attrs(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.indices, gl.STATIC_DRAW); let nb = null; if (inst) { nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); for (const i of [5, 6]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 5) * 16); gl.vertexAttribDivisor(i, 1); } } gl.bindVertexArray(null); return { va, nb, n: g.indices.length, tris: g.tris, chunks: g.chunks }; };
  const treeMesh = {}, treeOf = (type, lod) => { const k = type + lod; if (!treeMesh[k]) { const f = ST.trees[type]; if (!f) throw new Error('No tree called ' + type); const q = new ST.Kit(11); f(q, lod); treeMesh[k] = mesh(q.done(), true); } return treeMesh[k]; };
  // ----- places -----
  const E = { ...E0, gl, canvas, places: [], actors: [], treeOf, stats: {} };
  E.add = (name, o = {}) => {
    const k = new ST.Kit(o.seed || 5), t0 = performance.now(); (o.build || ST.models[name])(k); const g = k.done(), turn = o.turn || 0, M = model(o.x || 0, o.y || 0, o.z || 0, turn), c = Math.cos(turn), d = Math.sin(turn);
    const W = (p) => [c * p[0] + d * p[2] + M[12], p[1] + M[13], -d * p[0] + c * p[2] + M[14]];
    const pl = { name, M, turn, x: M[12], z: M[14], R: o.radius || 400, mesh: g.indices.length ? mesh(g) : null, tris: g.tris, ms: 0, far: o.far || 4000 };
    pl.chunks = g.chunks.map((h) => { const q = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => W([i & 1 ? h.hi[0] : h.lo[0], i & 2 ? h.hi[1] : h.lo[1], i & 4 ? h.hi[2] : h.lo[2]])), lo = [0, 1, 2].map((a) => Math.min(...q.map((p) => p[a]))), hi = [0, 1, 2].map((a) => Math.max(...q.map((p) => p[a]))); return { ...h, lo, hi, c: lo.map((v, a) => (v + hi[a]) / 2) }; });
    pl.trees = g.trees.map((t) => { const p = W([t.x, t.y, t.z]); return { ...t, x: p[0], y: p[1], z: p[2], turn: t.turn + turn }; });
    pl.lights = g.lights.map((l) => { const p = W([l.x, l.y, l.z]); return { ...l, x: p[0], y: p[1], z: p[2] }; });
    if (pl.lights.length) { const a = new Float32Array(pl.lights.flatMap((l) => [l.x, l.y, l.z, l.r, ...l.c, l.p, l.g])); pl.lb = gl.createBuffer(); pl.lv = gl.createVertexArray(); pl.lg = gl.createVertexArray(); gl.bindBuffer(gl.ARRAY_BUFFER, pl.lb); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); for (const [v, dv] of [[pl.lv, 1], [pl.lg, 0]]) { gl.bindVertexArray(v); [[0, 4, 0], [1, 4, 16], [2, 1, 32]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, off); gl.vertexAttribDivisor(i, dv); }); } gl.bindVertexArray(null); }
    pl.uG = [pl.x, pl.z, pl.R, 0]; E.places.push(pl); pl.ms = Math.round(performance.now() - t0); return pl;
  };
  E.actor = (build, o = {}) => { const k = new ST.Kit(o.seed || 3); build(k); const g = k.done(), a = { mesh: mesh(g), M: model(0, 0, 0, 0), place: o.place || null, show: true, r: Math.max(...g.chunks.flatMap((c) => [...c.lo, ...c.hi].map(Math.abs))), tris: g.tris }; E.actors.push(a); return a; };
  // Height and lamp light of a place, drawn once from above
  const survey = (pl) => {
    const N = touch ? 256 : 512, G = target(N, N, gl.R16F, { mips: touch ? 6 : 7, depth: true }); styles(); const [x, z, R] = pl.uG, vp = new Float32Array([1 / R, 0, 0, 0, 0, 0, -1 / 400, 0, 0, 1 / R, 0, 0, -x / R, -z / R, 0, 1]);
    aimAt(G); gl.clearColor(0, 0, 0, 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE);
    use(P.top, { uVP: vp, uM: pl.M, uInst: 0, uGrowOn: 0, tY: styleT }); if (pl.mesh) { gl.bindVertexArray(pl.mesh.va); for (const c of pl.chunks) if (!c.group) gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, c.start * 4); }
    gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, G.t); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(G.b); gl.deleteRenderbuffer(G.z); pl.tG = G.t;
    const L = target(N, N); aimAt(L); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (pl.lv) { use(P.lamp, { uG: pl.uG }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(pl.lv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pl.lights.length); gl.disable(gl.BLEND); } pl.tL = L.t;
  };

  // ----- sizes -----
  // eleven bits a colour are enough for the picture and halve the traffic; the mirror needs its alpha
  const most = (f) => Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES) || [])), HDR = gl.getExtension('EXT_color_buffer_float') && most(gl.R11F_G11F_B10F) >= 4 ? gl.R11F_G11F_B10F : gl.RGBA16F;
  let F = null; E.scale = 1; E.samples = opt.samples ?? 4;
  E.size = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, dpr = Math.min(devicePixelRatio || 1, opt.dpr || (touch ? 2 : 1.75)), max = opt.pixels || (touch ? 1.1e6 : 2.9e6), fit = Math.min(1, Math.sqrt(max / (w * h * dpr * dpr))) * E.scale;
    canvas.width = Math.max(2, Math.round(w * dpr * fit)); canvas.height = Math.max(2, Math.round(h * dpr * fit)); if (F) for (const k in F) Array.isArray(F[k]) ? F[k].forEach(free) : free(F[k]);
    const W = canvas.width, H = canvas.height, n = Math.min(E.samples, most(HDR)), rb = (f) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, W, H); return r; };
    const M = { b: gl.createFramebuffer(), c: rb(HDR), z: rb(gl.DEPTH_COMPONENT24), w: W, h: H }; gl.bindFramebuffer(gl.FRAMEBUFFER, M.b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, M.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, M.z);
    const rw = Math.max(2, W >> 1), rh = Math.max(2, H >> 1); F = { m: M, a: target(W, H, HDR), r: target(rw, rh, gl.RGBA16F, { depth: true, mips: 5 }), g: [] }; let gw = W >> 1, gh = H >> 1; for (let i = 0; i < 6 && gh > 8; i++) { F.g.push(target(Math.max(2, gw), Math.max(2, gh), HDR)); gw >>= 1; gh >>= 1; }
    E.dirty = true;
  };

  // ----- one frame -----
  const planes = (m) => [0, 1, 2, 3, 4].map((i) => { const r = i >> 1, s = i & 1 ? -1 : 1; return [0, 1, 2, 3].map((c) => m[c * 4 + 3] + s * m[c * 4 + r]); });
  const inside = (pl, lo, hi) => pl.every((p) => p[0] * (p[0] > 0 ? hi[0] : lo[0]) + p[1] * (p[1] > 0 ? hi[1] : lo[1]) + p[2] * (p[2] > 0 ? hi[2] : lo[2]) + p[3] > 0);
  let shKey = '', frame = 0, winPrev = null, treeBuf = new Float32Array(4096 * 8), skyKey = '';
  const drawTrees = (list, plan, set) => { // list by type and level of detail
    const by = {}; for (const [t, lod] of list) (by[t.type + '|' + lod] ||= []).push(t);
    for (const k in by) { const [type, lod] = k.split('|'), l = by[k], M = treeOf(type, +lod); if (l.length * 8 > treeBuf.length) treeBuf = new Float32Array(l.length * 16); l.forEach((t, i) => { treeBuf.set([t.x, t.y, t.z, t.h, Math.sin(t.turn), Math.cos(t.turn), t.seed, t.lean], i * 8); }); gl.bindBuffer(gl.ARRAY_BUFFER, M.nb); gl.bufferData(gl.ARRAY_BUFFER, treeBuf.subarray(0, l.length * 8), gl.DYNAMIC_DRAW); gl.bindVertexArray(M.va); gl.drawElementsInstanced(gl.TRIANGLES, M.n, gl.UNSIGNED_INT, 0, l.length); E.stats.tris += M.tris * l.length; E.stats.calls++; }
  };
  const I = model(0, 0, 0, 0);
  // s: pos, az, el (view), fov, sunAz, sunEl, and the season: snow, leaf, ice... See world.js
  E.render = (s, t) => {
    if (!F) E.size(); styles(); frame++; E.stats = { tris: 0, calls: 0 }; for (const p of E.places) if (!p.tG) { survey(p); shKey = ''; }
    const W = canvas.width, H = canvas.height, asp = W / H, el = s.sunEl, deg = el / RAD, sun = aim(s.sunAz, el), moon = aim(s.moonAz ?? s.sunAz + 2.4, s.moonEl ?? .5), night = 1 - ss(-10.5, -4, deg);
    const f = aim(s.az, s.el), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), PJ = persp(s.fov, asp, .5, 9000); if (s.shift) { PJ[8] = s.shift[0]; PJ[9] = s.shift[1]; }
    const V = view(s.pos, r, u, f), VP = mul(PJ, V), sunC = sunColour(el), moonOn = deg < -6, key = moonOn ? moon : sun, mk = ss(-6, -10, deg), dim = 1 - .92 * ss(.55, 1, s.cover), keyC = (moonOn ? [.030 * mk, .038 * mk, .056 * mk] : sunC).map((v) => v * dim * (s.key ?? 1));
    const highC = moonOn ? [.030, .038, .056].map((v) => v * mk) : sunColour(el, 5200);
    const pts = [[-16, 7.5], [-9, 5.4], [-6, 4.3], [-3, 2.4], [0, 1.25], [4, .84], [12, .66], [40, .56]]; let ex = pts[0][1]; for (let i = 1; i < pts.length; i++) if (deg > pts[i - 1][0]) ex = mix(pts[i - 1][1], pts[i][1], cl((deg - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))); ex *= s.exposure ?? 1;
    const lit = (s.lit ?? ss(3.5, -3.5, deg)) * (1 - ss(.35, .95, s.plan?.[2] || 0));
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    // sky lookup, only when the sun has moved
    const sk = [s.sunAz.toFixed(3), el.toFixed(4), s.cover.toFixed(2)].join(); if (sk !== skyKey) { skyKey = sk; aimAt(sky); use(P.sky, { uSun: sun, uMoon: moon, uNight: night, uCover: s.cover }); full(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sky.t); gl.generateMipmap(gl.TEXTURE_2D); }
    // clouds
    const w = 2.05, step = w / CW, first = !winPrev; let win = winPrev; if (first || s.still || s.quick || frame & 1) { win = [Math.round(s.az / step) * step, w, 1.05, 0]; cloudT.reverse(); aimAt(cloudT[0]); use(P.cloud, { uRes: [CW, CH], uWin: win, uWin0: winPrev || win, uT: t, uFrame: frame % 1024, uMix: first || s.still || Math.abs(win[0] - winPrev[0]) > .16 ? 1 : s.quick ? .22 : .15, uCover: s.cover, uStreak: s.streak ?? .6, uHigh: s.high ?? .5, uNight: night, uKey: key, uKeyC: keyC, uHighC: highC, uWind: s.wind || [.8, .6], tS: sky, tH: cloudT[1], tV }); full(); winPrev = win; }
    // which places are near enough to draw
    const near = E.places.map((p) => ({ p, d: Math.hypot(p.x - s.pos[0], p.z - s.pos[2]) })).filter((q) => q.d < q.p.far + q.p.R).sort((a, b) => a.d - b.d), home = s.home ? E.places.find((p) => p.name === s.home) || near[0]?.p : near[0]?.p;
    // shadow map
    const focus = s.focus || (home ? [home.x, 0, home.z] : s.pos), R = s.reach || 260, shOn = keyC[1] > .004 && key[1] > .004, seen = key[1] < .035 ? unit([key[0], .035, key[2]]) : key; let shM = I;
    if (shOn) { const sr = unit(cross(seen, [0, 1, 0])), su = cross(sr, seen), q = (a) => a[0] * focus[0] + a[1] * focus[1] + a[2] * focus[2], tx = 2 * R / SH, cx = Math.round(q(sr) / tx) * tx, cy = Math.round(q(su) / tx) * tx, cz = q(seen); shM = new Float32Array([sr[0] / R, su[0] / R, -seen[0] / 900, 0, sr[1] / R, su[1] / R, -seen[1] / 900, 0, sr[2] / R, su[2] / R, -seen[2] / 900, 0, -cx / R, -cy / R, cz / 900, 1]);
      const k = [...shM].map((v) => v.toFixed(5)).join() + s.leaf.toFixed(2) + (s.grow ?? 1).toFixed(2) + near.length; const close = E.actors.some((a) => a.show && Math.hypot(a.M[12] - focus[0], a.M[14] - focus[2]) < R * 1.3); if (k !== shKey || close && !(frame & 3)) { shKey = k; aimAt(shB); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); const pn = planes(shM); use(P.shade, { uVP: shM, uInst: 0, uM: I, uGrow: s.grow ?? 1, uT: t, uLeaf: s.leaf, uWind: s.gust ?? .5, tY: styleT });
        for (const { p } of near) { if (Math.hypot(p.x - focus[0], p.z - focus[2]) > p.R + R * 1.6 || !p.mesh) continue; put({ uM: p.M }); gl.bindVertexArray(p.mesh.va); for (const c of p.chunks) if (c.shadow && inside(pn, c.lo, c.hi)) { put({ uGrowOn: c.group === 'grow' ? 1 : 0 }); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, c.start * 4); } }
        put({ uGrowOn: 0 }); for (const a of E.actors) if (a.show) { put({ uM: a.M }); gl.bindVertexArray(a.mesh.va); gl.drawElements(gl.TRIANGLES, a.mesh.n, gl.UNSIGNED_INT, 0); }
        put({ uInst: 1, uM: I }); const tl = []; for (const { p } of near) for (const q of p.trees) if (Math.hypot(q.x - focus[0], q.z - focus[2]) < R * 1.5) tl.push([q, Math.hypot(q.x - s.pos[0], q.z - s.pos[2]) < 90 ? 1 : 2]); drawTrees(tl); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); } }
    const world = { uKey: key, uKeyC: keyC, uSun: sun, uSunC: sunC.map((v) => v * dim), uT: t, uExp: ex, uNight: night, uSnow: s.snow, uLeaf: s.leaf, uFog: s.fog, uMist: s.mist, uCover: s.cover, uPlan: s.plan || [0, 1, 0, 0], uPlanDir: s.planDir || [1, 0], tS: sky, tN, uShM: shM, tSh: shT, uShTexel: 2 * R / SH, uShOn: shOn ? 1 : 0, uLit: lit, tY: styleT, uWind: s.gust ?? .5, uGrow: s.grow ?? 1, uGrowOn: 0, uMoon: moon, uAur: s.aurora || 0, tC: cloudT[0], uWin: win };
    const scene = (prog, vp, cam, lite, h) => {
      const pn = planes(vp); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); use(prog, { ...world, uVP: vp, uCam: cam, uInst: 0, uClip: lite ? 1 : 0 }); const tl = [];
      for (const { p, d } of near) { put({ uM: p.M, uInst: 0, uGrowOn: 0, tG: p.tG, tL: p.tL, uG: p.uG }); if (p.mesh) { gl.bindVertexArray(p.mesh.va); let two = null, gr = 0; const list = p.chunks.filter((c) => (!lite || c.refl) && inside(pn, c.lo, c.hi)).map((c) => ({ c, d: Math.hypot(Math.max(c.lo[0] - s.pos[0], 0, s.pos[0] - c.hi[0]), Math.max(c.lo[2] - s.pos[2], 0, s.pos[2] - c.hi[2])) })).filter((q) => q.d < q.c.near * (lite ? .7 : 1)).sort((a, b) => a.d - b.d);
          for (const { c } of list) { if (c.group === 'grow' && (s.grow ?? 1) <= 0) continue; if (!!c.twoSided !== two) { two = !!c.twoSided; two ? gl.disable(gl.CULL_FACE) : gl.enable(gl.CULL_FACE); } const g = c.group === 'grow' ? 1 : 0; if (g !== gr) { gr = g; put({ uGrowOn: g }); } gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, c.start * 4); E.stats.tris += c.count / 3; E.stats.calls++; } put({ uGrowOn: 0 }); }
        gl.disable(gl.CULL_FACE); for (const a of E.actors) if (a.show && (a.place === p.name || !a.place && p === home)) { put({ uM: a.M }); gl.bindVertexArray(a.mesh.va); gl.drawElements(gl.TRIANGLES, a.mesh.n, gl.UNSIGNED_INT, 0); E.stats.tris += a.tris; E.stats.calls++; }
        if (p.trees.length) { tl.length = 0; for (const q of p.trees) { const k = Math.hypot(q.x - s.pos[0], q.z - s.pos[2]), b = q.h * .6; if (inside(pn, [q.x - b, q.y, q.z - b], [q.x + b, q.y + q.h, q.z + b])) tl.push([q, Math.min(2, (k < 60 ? 0 : k < 190 ? 1 : 2) + (lite || touch ? 1 : 0))]); } put({ uInst: 1, uM: I }); drawTrees(tl); } }
    };
    const glows = (vp, cam, lite, h) => {
      const px = h / (2 * Math.tan(s.fov / 2)); // glows of the lamps
      if (lit > .01) { use(P.glow, { uVP: vp, uCam: cam, uPx: px, uLit: lit, uExp: ex, uFog: s.fog, uMist: s.mist, uMinPx: lite ? 2 : 2.4 }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); for (const { p } of near) if (p.lg) { gl.bindVertexArray(p.lg); gl.drawArrays(gl.POINTS, 0, p.lights.length); } gl.depthMask(true); gl.disable(gl.BLEND); }
    };
    // the mirror under the water
    const flip = mul(VP, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])), under = [s.pos[0], -s.pos[1], s.pos[2]];
    aimAt(F.r); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.frontFace(gl.CW); scene(P.lite, flip, under, true, F.r.h); glows(flip, under, true, F.r.h); gl.frontFace(gl.CCW); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, F.r.t); gl.generateMipmap(gl.TEXTURE_2D);
    // the picture
    aimAt(F.m); gl.clear(gl.DEPTH_BUFFER_BIT); scene(P.geo, VP, s.pos, false, H); gl.disable(gl.CULL_FACE); const hp = home || {};
    const none = shT; use(P.sea, { ...world, uVP: VP, uCam: s.pos, tR: F.r, uRes: [W, H], uFocal: H / (2 * Math.tan(s.fov / 2)), uLead: s.lead || [0, 0, 0, 0], uWave: s.wave, uLong: s.long ?? .01, uIce: s.ice, uRight: r, uFwd: f, uShip: (s.ships || []).flatMap((q) => [q.x, q.z, q.dx, q.dz]).concat(Array(12).fill(0)).slice(0, 12), uShipV: (s.ships || []).map((q) => q.v).concat([0, 0, 0]).slice(0, 3), tG: hp.tG || tN, tL: hp.tL || tN, uG: hp.uG || [1e6, 1e6, 1, 0] }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    use(P.back, { ...world, uIVP: inv(VP), uCam: s.pos }); full(); glows(VP, s.pos, false, H);
    if (s.birds) { use(P.bird, { uVP: VP, uFlock: s.birds, uT: t, uCol: [.55, .56, .58].map((v, i) => (v * ((keyC[0]*.3+keyC[1]*.5+keyC[2]*.2) * .25 + .10 * (1 - night) + .012)) * ex * (1 - (s.plan?.[3] || 0))) }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 12 * (s.birdN || 14)); }
    if (s.air > .01) { const k = s.airKind || 0; use(P.air, { uVP: VP, uCam: s.pos, uT: t, uPx: H / (2 * Math.tan(s.fov / 2)), uKind: k, uAmt: s.air, uGust: s.airWind || [1.2, .5], uCol: (k === 0 ? [.8, .85, .92] : k === 1 ? [1, 1, 1] : [1, .95, .8]).map((v, i) => v * (keyC[i] * (k ? .5 : .4) + ((k ? .16 : .60) * (1 - night) * ss(-9, 6, deg) + .034) * [.8, .95, 1.25][i]) * ex) }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(empty); gl.drawArrays(gl.POINTS, 0, k === 0 ? (touch ? 5000 : 12000) : 900); gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.m.b); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.a.b); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    // bloom and tone
    let from = F.a; F.g.forEach((g, i) => { aimAt(g); use(P.down, { tA: from, uTh: i ? 0 : .55 }); full(); from = g; }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = F.g.length - 2; i >= 0; i--) { aimAt(F.g[i]); use(P.up, { tA: F.g[i + 1], uRes: [F.g[i].w, F.g[i].h], uK: .85 }); full(); } gl.disable(gl.BLEND);
    aimAt(null); use(P.post, { tA: F.a, tB: F.g[0], uRes: [W, H], uT: t, uGlow: (s.glow ?? 1) * .035, uVig: s.vig ?? .45, uSat: s.sat ?? 1.2, uTint: s.tint || [1, 1, 1], uFade: s.fade || 0 }); full();
  };
  return E;
};
}
