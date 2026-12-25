// Stockholm study: what moves in the bay. Boats on their moorings, one ferry under way, skaters on the ice.
window.ST = window.ST || {};
{
const ST = window.ST, model = ST.mat.model, { cl } = ST;
const things = [];
const skater = (coat) => (k) => {
  const c = ST.style('life-coat' + coat, { color: coat, rough: .9, snow: 0 }), d = ST.style('life-dark', { color: '#23262c', rough: .9, snow: 0 }), f = ST.style('life-skin', { color: '#c79a7a', snow: 0 });
  k.bar([-.32, .06, .10], [.02, .84, .06], .075, d, 5, .10); k.bar([.24, .06, -.10], [.02, .84, -.06], .075, d, 5, .10); k.bar([.02, .82, 0], [.30, 1.40, 0], .17, c, 6, .20); k.ball(.42, 1.60, 0, .125, f, 7); k.ball(.41, 1.66, 0, .135, c, 7);
  k.bar([.26, 1.36, .18], [-.12, 1.02, .30], .055, c, 4); k.bar([.26, 1.36, -.18], [.52, 1.0, -.30], .055, c, 4);
};
ST.life = (E) => {
  const B = ST.boats || {}, q = ST.skeppsbronQuay, put = (place, build, x, z, turn, o = {}) => { if (!build) return null; const f = ST.frames[place], a = E.actor(build, { place, seed: things.length + 3 }), p = ST.toWorld(place, [x, 0, z]), t = { a, place, p, turn: turn + f.turn, roll: o.roll ?? .012, ...o }; things.push(t); return t; };
  put('riddarholmen', B.yacht, -84, 14, Math.PI, { roll: .002 });
  if (q) { // along the quay, bow to the left or right
    const len = (i) => Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]), at = (d) => { let i = 0; while (i < q.length - 2 && d > len(i)) { d -= len(i); i++; } const a = q[i], b = q[i + 1], l = len(i), x = (b[0] - a[0]) / l, z = (b[1] - a[1]) / l; return { x: a[0] + x * d - z * 6.4, z: a[1] + z * d + x * 6.4, turn: Math.atan2(-z, x) }; }, all = q.slice(1).reduce((s, _, i) => s + len(i), 0);
    [[.13, 0, 'steamer'], [.33, Math.PI, 'steamer'], [.57, 0, 'steamer'], [.80, Math.PI, 'steamer'], [.45, 0, 'launch'], [.69, 0, 'launch']].forEach(([k, flip, n]) => { const p = at(all * k); put('skeppsbron', B[n], p.x, p.z, p.turn + flip, { roll: n === 'launch' ? .03 : .008 }); });
  }
  things.push({ ...put('skeppsbron', B.steamer, 0, 0, 0), ferry: true }); things.splice(things.length - 2, 1);
  const c = ST.archipelagoCove; if (c) put('archipelago', B.sailboat, c[0], c[1], c[2] || 0, { roll: .035 }); put('archipelago', B.sailboat, -150, -150, .5, { roll: .03 }); put('archipelago', B.rowboat, 30, 60, .8, { roll: .04 });
  put('albanova', B.rowboat, -30, 8, .3, { roll: .04 });
  ['#a8352b', '#2f5f8a', '#d0a13a', '#3d5a45', '#c8c2b6', '#7a3550'].forEach((coat, i) => put('cityhall', skater(coat), 0, 0, 0, { skate: i }));
};
const m4 = (x, y, z, turn, roll, pitch) => { const m = model(x, y, z, turn), r = new Float32Array([1, pitch, 0, 0, -pitch, 1, roll, 0, 0, -roll, 1, 0, 0, 0, 0, 1]); return ST.mat.mul(m, r); };
ST.life.tick = (t, s) => {
  s.ships = [];
  for (const b of things) {
    if (!b.a) continue; const f = ST.frames[b.place]; b.a.show = Math.hypot(b.p[0] - s.pos[0], b.p[2] - s.pos[2]) < 620;
    if (b.skate != null) { b.a.show = s.home === 'cityhall' && s.ice > .42; const i = b.skate, g = t * (.055 + .008 * (i % 3)) * (i % 2 ? -1 : 1) + i * 1.9, R = 46 + 9 * i, x = -150 + Math.cos(g) * R * .6, z = 100 + Math.sin(g) * R * .5, dx = -Math.sin(g) * .6 * (i % 2 ? -1 : 1), dz = Math.cos(g) * .5 * (i % 2 ? -1 : 1), p = ST.toWorld('cityhall', [x + Math.sin(t * 2.6 + i) * .5, .02, z]); b.a.M = m4(p[0], .02, p[2], Math.atan2(-dz, dx) + f.turn, Math.sin(t * 2.6 + i) * .16, 0); continue; }
    if (b.ferry) { const L = 760, x = ((t * 3.4 + 150) % L) - L / 2, p = ST.toWorld('skeppsbron', [x, 0, 92]), d = [Math.cos(f.turn), -Math.sin(f.turn)]; b.p = p; b.a.show = s.ice < .3 && Math.hypot(p[0] - s.pos[0], p[2] - s.pos[2]) < 620; b.a.M = m4(p[0], .05 * Math.sin(t * .8), p[2], f.turn, .012 * Math.sin(t * .7), .006 * Math.sin(t * .9)); if (b.a.show) s.ships.push({ x: p[0], z: p[2], dx: d[0], dz: d[1], v: cl(1 - (Math.abs(x) - L / 2 + 40) / 40) }); continue; }
    const w = (.3 + s.wave) * (s.ice > .5 ? 0 : 1), k = b.p[0]; b.a.M = m4(b.p[0], Math.sin(t * .9 + k) * .07 * w, b.p[2], b.turn + Math.sin(t * .11 + k) * .01 * w, Math.sin(t * 1.1 + k) * b.roll * w, Math.sin(t * .8 + k * 2) * b.roll * .35 * w);
  }
};
}
