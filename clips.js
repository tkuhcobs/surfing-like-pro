// 小動畫：常見錯誤、陸上練習、適合的浪。每一支都是 秒數 => 場景參數。
// 依技巧畫一格：觀念類用俯視圖解，其餘用 3D 場景
function paintMove(cv, id, o = {}) {
  const m = MOVES[id];
  if (!m.draw) return Scene.paint(cv, { ...m, ...o });
  const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
  if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
  const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0); m.draw(ctx, W, H, o.t ?? .5, o.time || 0, o.bad); return {};
}
// 通用的錯誤姿勢：在正確動作上改幾個身體參數。[改動, 動畫時段（相對步驟）]
const FAULTS = {
  tall: { hip: .88, bend: .06 }, waist: { hip: .84, bend: .84 }, lookdown: { down: 1, bend: .5 }, back: { back: .92, shift: -.2, pitch: .2 }, front: { back: .12, shift: .2, pitch: -.2, bend: .5 },
  overlean: q => ({ lean: q.lean + (q.lean < 0 ? -.55 : .6), hip: .5 }), toofar: { slide: .42, pitch: -.2 }, tooback: { slide: -.42, pitch: .24 }, headdown: { down: 1, arch: .08 }, sideways: q => ({ spin: 1.15 }),
  stopdead: { stroke: 0, grip: 1, arch: .1 }, popnarrow: { fa: .02, ba: -.14, hip: .74 }, armsweak: { ga: .75, hip: .4 }, noseheavy: { pitch: -.3, shift: .1 }, shuffle: q => ({ fh: 0, bh: 0, fl: 0, bl: 0, fa: q.fa, ba: Math.min(q.ba, q.fa - .3) }),
  divelate: q => ({ air: 0, roll: 0, pitch: .1, arch: .7, grip: 1, stroke: 0 }), diveshallow: { air: -.12, pitch: -.45 }, topearly: null,
};
const CLIPS = (() => {
  const { FLAT, TURN, VIEWS, mix, ease, clamp } = Scene, wave = (s, p) => .5 - .5 * Math.cos(s / p * Math.PI * 2);
  const EARLY = [[1.5, 4.35], [1.95, 3.75], [2.5, 3.2], [3.3, 2.9], [4.1, 2.85], [4.9, 2.9], [5.6, 2.8], [6.2, 2.55]];
  const FAR = [[1.5, 4.35], [2, 3], [2.5, 1.5], [3.1, .1], [4, -.9], [5, -1], [5.8, -.5], [6.4, .1]];
  // 錯誤示範：前半段錯、後半段對，中間身體平順過渡
  const fix = (a, b, bad, extra = {}) => s => {
    const k = s % 8, right = k >= 4, w = right ? ease(clamp((k - 4) / .7)) : 0;
    return { right, t: mix(a, b, .5 - .5 * Math.cos((k % 4) / 4 * Math.PI)), follow: 1, zoom: 1.75, ahead: false, ...extra,
      mod: (q, t) => { const z = bad(q, t); return Object.fromEntries(Object.entries(z).map(([n, v]) => [n, mix(v, q[n], w)])); } };
  };
  const route = bad => s => { const k = s % 8, right = k >= 4; return { right, t: ease(clamp((k % 4) / 3.5)), path: right ? TURN : bad, zoom: 1, follow: .15, ghost: right ? null : TURN, ahead: false }; };
  const flat = [[0, 0], [.02, 0]], ground = { land: true, still: true, path: flat, t: .5, ahead: false, aim: [.05, .72, 0], view: { yaw: -.35, el: .16 }, zoom: 1 };
  // 動作裡最能看出這個錯誤的時段
  const windowOf = (m, kind) => { const s = m.stops, n = s.length, i = { toofar: 0, tooback: 0, headdown: 0, stopdead: 1, sideways: 1, popnarrow: n - 1, noseheavy: n - 2, shuffle: 1, divelate: 2, diveshallow: 2 }[kind] ?? (m.sea ? n - 1 : Math.floor(n / 2)); const c = s[Math.max(0, Math.min(n - 1, i))]; return [clamp(c - .07), clamp(c + .09)]; };
  const fault = (id, kind) => {
    const m = MOVES[id], bad = FAULTS[kind];
    if (m.draw) return s => { const right = s % 10 >= 5, k = (s % 5) / 5; const [a, b] = { dropin: [.12, .62], paddleinto: [.77, 1], gearsmall: [0, .24], gearleash: [.51, .74] }[kind] || [0, 1]; return { map: true, right, t: right ? mix(a, b, ease(clamp(k * 1.15))) : ease(clamp(k * 1.15)), bad: right ? null : kind }; };
    if (kind === 'topearly') { const low = m.path.map(([x, u]) => [x, Math.min(u, 2.5 + (u - 2.5) * .25)]); return s => { const right = s % 8 >= 4; return { ...m, right, t: ease(clamp((s % 4) / 3.6)), path: right ? m.path : low, ghost: right ? null : m.path, ahead: false, noGaze: true }; }; }
    const [a, b] = windowOf(m, kind), slow = m.board === 'long' && !m.sea && kind === 'shuffle';
    return s => {
      const k = s % 8, right = k >= 4, w = right ? ease(clamp((k - 4) / .7)) : 0;
      return { ...m, right, t: slow ? mix(.14, .42, (k % 4) / 4) : mix(a, b, .5 - .5 * Math.cos((k % 4) / 4 * Math.PI)), follow: 1, zoom: (m.sea ? 1.15 : 1.4) * (m.board === 'long' && !m.sea ? .95 : 1) * (m.sea ? m.zoom : 1), ahead: false, view: kind === 'sideways' ? { yaw: .35, el: .85 } : m.view || VIEWS.beach, xb: m.sea || m.over ? m.xb : undefined, over: m.over && kind !== 'lookdown',
        mod: q => { const z = typeof bad === 'function' ? bad(q) : bad; return Object.fromEntries(Object.entries(z).map(([n, v]) => [n, mix(v, q[n], w)])); } };
    };
  };
  const prone = { lay: 1, hip: .13, bend: 0, twist: -1.57, fa: -.98, ba: -.98, fl: -.1, bl: .1, fh: .02, bh: .02, shift: -.12, grip: 1, ga: .26, stroke: 0 };
  const lying = { ...ground, aim: [.0, .42, 0], zoom: 1.05, view: { yaw: -.4, el: .24 }, marks: false };
  const upright = { lean: 0, pitch: 0, twist: -.5, bend: .1, hip: .84, back: .5, shift: 0 };
  const steps = [[0, -.5, -1.1], [1, -.5, -.1], [2, .5, -.1], [3, .5, .9], [4, 1.1, .5]];
  return {
    fault,
    popup: s => { const K = [{ t: 0, ...prone, arch: .2 }, { t: .25, arch: .2 }, { t: .42, arch: .85, shift: -.2 }, { t: .54, lay: .45, hip: .42, twist: -1, fa: .22, ba: -.6, arch: .5, ga: .42, shift: 0 }, { t: .64, lay: 0, hip: .48, bend: .34, twist: -.5, fa: .36, ba: -.44, fl: 0, bl: 0, fh: 0, bh: 0, grip: 0 }, { t: .9, hip: .52 }, { t: 1 }]; return { ...ground, marks: false, aim: [0, .62, 0], keys: K, mod: () => Scene.pose((s % 4.5) / 4.5, K) }; },
    cobra: s => { const k = ease(clamp(wave(s, 4) * 1.4 - .2)); return { ...lying, mod: () => ({ ...prone, arch: mix(.05, .8, k), shift: mix(-.12, -.2, k) }) }; },
    paddle: s => ({ ...lying, mod: () => ({ ...prone, arch: .34, grip: 0, stroke: 1 }) }),
    balance: s => { const k = ease(clamp(wave(s, 5) * 1.6 - .3)); return { ...ground, noGaze: true, target: [3, 1.2, 0], line: true, mod: () => ({ ...upright, fa: .16, ba: mix(-.2, -.12, k), bh: .34 * k, hip: .82, shift: .1 * k, lean: .05 * Math.sin(s * 2.4), pitch: 0 }) }; },
    walk: s => { const u = (s / 1.1) % 4, i = Math.floor(u), k = ease(clamp((u - i) * 1.3)), [a, b] = [steps[i], steps[i + 1]], mv = a[1] !== b[1], mb = a[2] !== b[2], arc = Math.sin(k * Math.PI); return { ...ground, noGaze: true, zoom: .78, aim: [.1, .75, 0], target: [4, 1.3, 0], line: true, mod: () => ({ ...upright, twist: -.9, fa: mix(a[1], b[1], k), ba: mix(a[2], b[2], k), fh: mv ? .14 * arc : 0, bh: mb ? .14 * arc : 0, fl: mv ? .12 * arc : 0, bl: mb ? .12 * arc : 0, hip: .82 }) }; },
    jump: s => { const k = (s % 3) / 3, up = clamp((k - .4) / .3), air = up > 0 && up < 1 ? .5 * 4 * up * (1 - up) : 0, h = k < .36 ? mix(.8, .46, ease(k / .36)) : k < .42 ? mix(.46, .88, (k - .36) / .06) : k < .7 ? mix(.88, .5, Math.sin((k - .42) / .28 * Math.PI)) : mix(.48, .8, ease((k - .7) / .3)); return { ...ground, zoom: .82, aim: [.05, .92, 0], noGaze: true, target: [3, 1, 0], mod: () => ({ ...upright, bend: .28, hip: h, air }) }; },
    lunge: s => { const k = ease(clamp(wave(s, 5) * 1.5 - .25)); return { ...ground, noGaze: true, target: [3, 1.1, 0], mod: () => ({ ...upright, fa: .3, ba: mix(-.3, -.78, k), bh: .08 * k, bl: -.14 * k, hip: mix(.84, .46, k), bend: .04, shift: .04 }) }; },
    breathe: s => { const k = wave(s, 8); return { ...ground, noGaze: true, target: [3, 1.2, 0], mod: () => ({ ...upright, hip: .84, bend: mix(.1, 0, k), twist: -.4 }), after: ({ ctx, P, disc, C }) => { const [X, Y, z] = P([-.05, 1.12, 0]); for (let i = 0; i < 3; i++) { ctx.globalAlpha = .75 - i * .22; disc(X, Y, z * (.2 + .34 * k * (1 + i * .35)), null, C.sea, 3 - i * .7); } ctx.globalAlpha = 1; } }; },
    early: route(EARLY), far: route(FAR),
    tall: fix(.3, .52, () => ({ hip: .88, bend: .1 })),
    waist: fix(.36, .52, () => ({ hip: .82, bend: .82 })),
    lookdown: fix(.36, .54, (q, t) => ({ gx: mix(3.9, 5.6, (t - .36) / .18), gu: 1.15 })),
    front: fix(.4, .54, () => ({ back: .14, shift: .2, pitch: -.2, bend: .5 })),
    squat: s => { const k = ease(clamp(wave(s, 4.5) * 1.5 - .25)); return { ...ground, target: [2.2, 1.1, .4], mod: () => ({ lean: 0, pitch: 0, hip: mix(.86, .47, k), bend: mix(.08, .3, k), twist: -.4, back: .5, shift: 0 }) }; },
    look: s => { // 蹲低、轉頭、開肩、伸展
      const k = s % 6, g = (a, b) => ease(clamp((k - a) / (b - a))), down = g(.2, 1.2) - g(4, 5), head = g(1.3, 2.1) - g(5.2, 5.9), body = g(2.2, 3.2) - g(5, 5.9);
      return { ...ground, zoom: .86, aim: [.35, .95, 0], target: [mix(1.6, 1.5, head), mix(.15, 1.9, head), mix(.5, -.9, head)], mod: () => ({ lean: .16 * body, pitch: 0, hip: mix(.84, .5, down), bend: mix(.12, .3, down), twist: mix(-.6, .25, body), back: .5, shift: 0 }) };
    },
    skate: s => {
      const N = 40, path = Array.from({ length: N + 1 }, (_, i) => [i / N * 9 - 4.5, Math.sin(i / N * Math.PI * 4) * .75]), t = (s / 8) % 1, tilt = -Math.sin(t * Math.PI * 4) * .42;
      return { land: true, skate: true, helmet: true, path, t, trailFrom: Math.max(0, t - .3), ahead: false, marks: false, zoom: .62, view: { yaw: .35, el: .5 }, aim: [path[Math.round(t * N)][0] * .999, .4, 0], follow: 1, target: [9, .8, 0],
        mod: () => ({ lean: tilt, hip: .56, bend: .26, twist: -.4, back: .5, shift: 0, pitch: 0 }) };
    },
    small: s => ({ R: 1.0, t: .5, path: [[3.2, FLAT + .55], [5.6, FLAT + .6]], still: false, xb: 1.6, marks: false, aim: [4.3, 1.05, 0], zoom: 1.2, mod: () => ({ lean: .08, hip: .66 + .04 * Math.sin(s * 2), bend: .26, back: .5, gx: 8, gu: 2 }) }),
    chest: s => ({ R: 1.75, t: .5, path: [[3.2, FLAT + 1.15], [5.6, FLAT + 1.2]], xb: 1.8, marks: false, aim: [4.3, 1.05, 0], zoom: 1.2, mod: () => ({ lean: .08, hip: .6 + .04 * Math.sin(s * 2), bend: .3, back: .5, gx: 8, gu: 3 }) }),
    closeout: s => ({ R: 1.75, t: .5, path: [[3.2, -.3], [5.6, -.3]], close: true, marks: false, aim: [4.3, 1.05, 0], zoom: 1.2, mod: () => ({ lean: 0, hip: .56, bend: .4, back: .5, gx: 9, gu: 1 }) }),
  };
})();
// 只播放畫面內的動畫；點一下可暫停
function playClips(root, still, backside = () => false) {
  const seen = new Set(), cache = {}, t0 = performance.now(); let raf = 0, last = 0;
  const show = (cv, s) => {
    const [id, kind] = cv.dataset.clip.split(':'), o = kind ? (cache[cv.dataset.clip] ||= CLIPS.fault(id, kind))(s) : CLIPS[id](s);
    o.map ? paintMove(cv, id, { time: s, ...o }) : Scene.paint(cv, { time: s, ...o, mirror: o.land ? Stance.regular : Stance.regular !== backside(), backside: !o.land && backside() });
    if ('right' in o) cv.parentElement.dataset.right = o.right;
  };
  const items = [...root.querySelectorAll('[data-clip]')], stop = new Map();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.add(e.target); if (still) show(e.target, 6); } else seen.delete(e.target); }), { rootMargin: '80px' });
  items.forEach(cv => { io.observe(cv); const b = cv.closest('button'); if (b) b.onclick = () => {
    const now = (performance.now() - t0) / 1000;
    if (still) { const r = cv.parentElement.dataset.right === 'true'; show(cv, r ? 2 : 6); return; }
    stop.has(cv) ? stop.delete(cv) : stop.set(cv, now); b.setAttribute('aria-pressed', stop.has(cv)); }; });
  const refresh = () => seen.forEach(cv => (still || stop.has(cv)) && show(cv, stop.get(cv) ?? 6));
  const off = Stance.onChange(refresh);
  const loop = now => { if (now - last > 30) { last = now; seen.forEach(cv => stop.has(cv) || show(cv, (now - t0) / 1000)); } raf = requestAnimationFrame(loop); };
  if (!still) raf = requestAnimationFrame(loop);
  return { refresh, stop: () => { cancelAnimationFrame(raf); io.disconnect(); off(); } };
}
