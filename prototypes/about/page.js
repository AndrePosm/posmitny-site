// Stockholm study, part 5: the page. Scroll, the light panel and care for the heat of the machine.
{
const ST = window.ST, $ = (i) => document.getElementById(i), { cl, mix, ss } = ST, canvas = $('c'), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const start = async () => {
  const E = ST.engine(canvas), list = ST.build(), nap = () => new Promise((r) => setTimeout(r, 0));
  let lost = false; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; canvas.style.opacity = 0; }); canvas.addEventListener('webglcontextrestored', () => { const n = +sessionStorage.getItem('lost') || 0; if (n < 3) { sessionStorage.setItem('lost', n + 1); location.reload(); } });
  const s = { dec: ST.seasons.spring.dec, noon: ST.seasons.spring.noon, u: 0, t: 30, w: 0, want: 0, hour: 9, hourTo: 9, season: 'spring', cover: .35, coverTo: .35, text: 1, live: false, play: false, x: 0, y: 0, mx: 0, my: 0, drawn: 0, fixed: 0 };
  const parts = [...document.querySelectorAll('[data-u]')].map((e) => ({ e, u: e.dataset.u.split(',').map(Number), still: e.dataset.still != null }));
  // text taller than the screen scrolls through before the section lets go
  const fit = () => { for (const p of parts) { const d = p.e.firstElementChild; if (!d) continue; const over = Math.max(0, d.offsetHeight - innerHeight); p.e.style.setProperty('--over', `${over}px`); p.tall = over > 0; p.e.classList.toggle('tall', p.tall); } };
  // Scroll to a point of the flight: a slow drift while a section is held, a glide between two sections.
  // With reduced motion there is no flight: each section has one still picture.
  const goal = () => { const v = innerHeight, y = scrollY; let prev = null; if (calm.matches) { let u = 0; for (const p of parts) if (y > p.e.offsetTop - v / 2) u = p.u[0]; return u; } for (const p of parts) { const a = p.e.offsetTop, b = a + Math.max(1, p.e.offsetHeight - v); if (y < a) return prev ? mix(prev.u[1], p.u[0], ss(0, 1, (y - prev.b) / (a - prev.b))) : p.u[0]; if (y <= b) return mix(p.u[0], p.u[1], cl((y - a) / (b - a))); prev = { b, u: p.u }; } return ST.last; };
  // ----- build the first place, show it, then the rest between frames -----
  const bar = (k) => { $('bar').style.width = `${Math.round(k * 100)}%`; }, first = goal(), order = list.map((q, i) => ({ q, i })), at = (u) => ST.state(u, 1.7).home, here = at(first);
  const s0 = ST.state(first, 1.7), off = (q) => { const d = Math.atan2(q.x - s0.pos[0], q.z - s0.pos[2]) - s0.az; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
  order.sort((a, b) => (b.q.name === here) - (a.q.name === here) || off(a.q) - off(b.q)); const later = order.splice(4);
  await document.fonts?.ready; let k = 0; for (const { q } of order) { E.add(q.name, q); bar(++k / order.length); await nap(); }
  // ----- autumn recolours the leaves in the material table -----
  const summer = {}; for (const id of ST.leafStyles || []) summer[id] = ST.styles[id].slice(0, 3); let tone = -1;
  const recolour = (a) => { a = Math.round(a * 40) / 40; if (a === tone) return; tone = a; for (const id in summer) { const g = ST.lin(ST.leafAutumn[id] || '#c98a2b'); for (let i = 0; i < 3; i++) ST.styles[id][i] = mix(summer[id][i], g[i], a); } E.restyle(); };
  // ----- the panel -----
  const cap = (x) => x[0].toUpperCase() + x.slice(1), clock = (h) => { const m = Math.round(((h % 24) + 24) % 24 * 60) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  // the panel starts from the light that is on the screen
  const adopt = () => { const st = ST.state(s.u, canvas.clientWidth / canvas.clientHeight); s.season = st.snow > .5 ? 'winter' : st.autumn > .5 ? 'autumn' : st.leaf < .5 ? 'spring' : 'summer'; let best = 9, m = 9; const a = s.u < .5 ? 0 : 12; for (let h = a; h <= a + 12; h += .05) { const d = Math.abs(ST.elevation(h, s.season) - st.sunEl); if (d < m) { m = d; best = h; } } s.hour = s.hourTo = best; s.cover = s.coverTo = st.cover; s.dec = ST.seasons[s.season].dec; s.noon = ST.seasons[s.season].noon; };
  const hand = () => { if (!s.want) { if (s.w < .01) adopt(); s.want = 1; } }, show = () => { document.querySelectorAll('[data-season]').forEach((b) => b.setAttribute('aria-pressed', !!s.want && b.dataset.season === s.season)); $('live').setAttribute('aria-pressed', s.live); $('day').setAttribute('aria-pressed', s.play); $('words').setAttribute('aria-pressed', document.body.classList.contains('bare')); $('back').disabled = !s.want; $('back').style.visibility = s.want ? '' : 'hidden'; };
  const inSweden = () => { const d = new Date(), p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', month: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d).map((x) => [x.type, +x.value])); return { h: p.hour % 24 + p.minute / 60, season: ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][p.month - 1] }; };
  const open = (o) => { $('panel').hidden = !o; $('open').setAttribute('aria-expanded', o); }; $('open').addEventListener('click', () => open($('panel').hidden)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('panel').hidden) { open(false); $('open').focus(); } }); const still = () => { $('day').hidden = calm.matches; }; still(); calm.addEventListener('change', still);
  $('hour').addEventListener('input', (e) => { hand(); s.live = s.play = false; s.hourTo = +e.target.value; show(); });
  $('cloud').addEventListener('input', (e) => { hand(); s.coverTo = +e.target.value; show(); });
  document.querySelectorAll('[data-season]').forEach((b) => b.addEventListener('click', () => { hand(); s.live = false; s.season = b.dataset.season; show(); }));
  $('live').addEventListener('click', () => { hand(); s.live = !s.live; s.play = false; if (s.live) { const n = inSweden(); s.hourTo = n.h; s.season = n.season; } show(); });
  $('day').addEventListener('click', () => { hand(); s.play = !s.play; s.live = false; show(); });
  $('words').addEventListener('click', () => { document.body.classList.toggle('bare'); show(); });
  $('back').addEventListener('click', () => { s.want = 0; s.live = s.play = false; $('open').focus({ preventScroll: true }); show(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { s.mx = e.clientX / innerWidth * 2 - 1; s.my = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  show();
  // ----- time -----
  const easeS = { leaf: null }, words = (st) => { const el = st.sunEl * 57.3, name = s.want ? cap(s.season) : st.snow > .5 ? 'Winter' : st.autumn > .5 ? 'Autumn' : st.leaf < .5 ? 'Spring' : 'Summer', early = s.want ? ((s.hour % 24) + 24) % 24 < 12 : s.u < .5, part = el > 12 ? 'day' : el > 1.4 ? 'low sun' : el > -1.2 ? (early ? 'dawn' : 'sunset') : s.want && s.season === 'summer' ? 'white night' : el > -9 ? 'blue hour' : 'night', x = `${name}, ${part}`; if ($('now').textContent !== x) { $('now').textContent = x; $('open').setAttribute('aria-label', `Change light and season, now ${x}`); } root.style.setProperty('--dot', el > 12 ? '#fff2cf' : el > -1.2 ? '#ffb765' : el > -9 ? '#7fa4ff' : '#c9d6f5'); if (!s.want && s.w < .01 && !$('panel').hidden && s.drawn % 12 === 0) { adopt(); $('cloud').value = s.cover; } if (!$('panel').hidden) { const c = clock(s.hour); $('hour').setAttribute('aria-valuetext', c); if ($('hourOut').textContent !== c) $('hourOut').textContent = c; if (document.activeElement !== $('hour') || s.play || s.live || !s.want) $('hour').value = ((s.hour % 24) + 24) % 24; } };
  let mix4 = null; // the hand-set season glides too
  const step = (dt) => {
    s.t += dt; const g = goal(), e = (r) => calm.matches ? 1 : 1 - Math.exp(-dt * r); s.u += (g - s.u) * e(3.4); if (Math.abs(g - s.u) < 1e-4) s.u = g;
    s.w += (s.want - s.w) * e(2.2); if (Math.abs(s.want - s.w) < .002) s.w = s.want; if (s.play) s.hourTo = s.hour = s.hour + dt * .9; else { let d = ((s.hourTo - s.hour) % 24 + 36) % 24 - 12; s.hour += d * e(3); if (Math.abs(d) < .003) s.hour = s.hourTo; } if (s.live) s.hourTo = inSweden().h; s.cover += (s.coverTo - s.cover) * e(3); { const S = ST.seasons[s.season]; s.dec += (S.dec - s.dec) * e(2.2); s.noon += (S.noon - s.noon) * e(2.2); }
    s.x += (s.mx - s.x) * e(2); s.y += (s.my - s.y) * e(2); const bare = document.body.classList.contains('bare') ? 0 : 1; s.text += (bare - s.text) * e(3);
    let shade = 0; for (const p of parts) { const [a, b] = p.u, before = a - s.u, after = s.u - b, on = before > 0 ? 1 - ss(.10, .34, before) : after > 0 ? 1 - ss(.03, .20, after) : 1; const v = innerHeight, top = p.e.offsetTop, end = top + p.e.offsetHeight - v, seen = (p === parts[parts.length - 1] ? 1 : 1 - ss(0, .11 * v, scrollY - end)) * (p.u[0] > 0 ? 1 - ss(0, .28 * v, top - scrollY) : 1); if (p.still) continue; p.e.style.setProperty('--on', (on * seen).toFixed(3)); p.e.style.setProperty('--in', (before > 0 ? 1 - on : after > 0 ? -(1 - on) : 0).toFixed(3)); p.e.style.visibility = on * seen < .01 ? 'hidden' : ''; if (p.tall && on * seen > .01) p.e.style.setProperty('--cut', `${Math.max(0, document.querySelector('header').offsetHeight - 26 - p.e.firstElementChild.getBoundingClientRect().top).toFixed(0)}px`); /* tall text fades out below the menu */ if (p.u[0] > 0) shade = Math.max(shade, on); else shade = Math.max(shade, on * .6); }
    root.style.setProperty('--shade', shade.toFixed(3));
  };
  const state = () => {
    const st = ST.state(s.u, canvas.clientWidth / canvas.clientHeight, { w: s.w, hour: s.hour, season: s.season, dec: s.dec, noon: s.noon, cover: s.cover, text: s.text }, calm.matches ? 0 : s.t);
    const soft = ['leaf', 'autumn', 'snow', 'ice']; if (s.w > 0 && mix4 && !calm.matches) for (const n of soft) { const k = .045; mix4[n] += (st[n] - mix4[n]) * k; if (Math.abs(st[n] - mix4[n]) > .004) s.moving = 1; st[n] = mix4[n]; } else mix4 = Object.fromEntries(soft.map((n) => [n, st[n]]));
    st.az -= s.x * .018; st.el += s.y * .009; st.pos[1] += s.y * .5; recolour(st.autumn); st.quick = s.quick; return st;
  };
  const draw = () => { s.moving = 0; const st = state(); ST.life && ST.life.tick(s.t, st); E.render(st, s.t); words(st); s.drawn++; };
  // Lower the inner resolution only while that brings speed.
  // What one frame really costs: a browser that slows its own clock (a hidden pane, a battery saver) is no reason to blur the picture.
  const cost = () => { const g = E.gl, px = new Uint8Array(4), wait = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); wait(); const t = performance.now(); draw(); wait(); return performance.now() - t; };
  let acc = 0, cnt = 0, was = null, slow = 0; const born = performance.now(), tune = (dt) => { if (s.fixed || dt > .1 || performance.now() - born < 4000) { acc = cnt = 0; return; } acc += dt; if (++cnt < 45) return; const ms = acc / cnt * 1000; acc = cnt = 0; if (was && ms > was.ms * .9) { E.scale = was.scale; s.fixed = 1; E.size(); return; } if (ms > 21 && E.scale > .5) { if (++slow < 3) return; slow = 0; if (cost() < ms * .6) return; was = { ms, scale: E.scale }; E.scale = Math.max(.5, E.scale * .8); E.size(); } else { was = null; slow = 0; } };
  // 60 frames a second while something moves, 30 while only the water does, and rest after a minute alone.
  let touched = 0, rest = 0, last = 0, busyWas = false, sleep = 0; const wake = () => { touched = performance.now(); if (sleep) { clearTimeout(sleep); sleep = 0; last = 0; requestAnimationFrame(loop); } }; for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart', 'input', 'click']) addEventListener(e, wake, { passive: true, capture: true });
  const loop = (n) => {
    if (lost) return; if (document.hidden) { last = n; requestAnimationFrame(loop); return; }
    const busy = s.play || s.moving || n - touched < 900 || Math.abs(goal() - s.u) > 4e-4 || Math.abs(s.want - s.w) > .002 || s.want && Math.abs(ST.seasons[s.season].dec - s.dec) > .05, idle = !busy && (calm.matches || n - touched > 6e4), gap = n - last; if (!idle) rest = 0;
    if (idle && (rest >= 1 || calm.matches)) sleep = setTimeout(() => { sleep = 0; requestAnimationFrame(loop); }, 1e4); else requestAnimationFrame(loop); // asleep, the browser has nothing to do
    if (gap < (busy || idle ? 16.6 : 33.3) - 2.5) return; const dt = last ? gap / 1000 : .016; last = n; if (busy && busyWas) tune(dt); else acc = cnt = 0; busyWas = busy; s.quick = Math.abs(goal() - s.u) > .004 || s.play || Math.abs(s.want - s.w) > .01;
    if (idle) rest = Math.min(1, rest + Math.min(dt, .05) / 3); step(calm.matches ? 0 : Math.min(dt, .05) * (1 - rest)); draw();
  };
  s.u = goal(); E.size(); fit(); new ResizeObserver(() => { if (lost) return; fit(); E.size(); step(0); draw(); }).observe(canvas); const grow = new ResizeObserver(fit); for (const p of parts) p.e.firstElementChild && grow.observe(p.e.firstElementChild); step(0); for (let i = 0; i < 6; i++) { s.t += .03; draw(); }
  document.body.classList.add('ready'); wake(); requestAnimationFrame(loop); window.stockholm = { E, s, draw, step, goal, sleep: () => { touched = -1e6; } };
  setTimeout(async () => { for (const { q } of later) { if (lost) return; E.add(q.name, q); await nap(); } ST.life && ST.life(E); wake(); document.body.classList.add('whole'); }, 60);
};
start().catch((e) => { console.error(e); $('err').hidden = false; $('load').hidden = true; document.body.classList.add('ready', 'flat'); });
}
