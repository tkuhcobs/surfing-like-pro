// 四個觀念類技巧的俯視圖解：離岸流、浪權、選板、看浪。畫在 100×52 的座標裡。
const MAPS = (() => {
  const { C, clamp, mix, ease, rnd } = Scene, TAU = Math.PI * 2;
  const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const route = (pts, t) => { let i = pts.findIndex(p => p[2] >= t); i = i < 0 ? pts.length - 1 : Math.max(1, i); const [a, b] = [pts[i - 1], pts[i]], k = seg(t, a[2], b[2]); return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  const pen = (ctx, W, H) => {
    const s = Math.min(W / 100, H / 52), ox = (W - 100 * s) / 2, oy = (H - 52 * s) / 2, X = x => ox + x * s, Y = y => oy + y * s;
    const p = { s, X, Y, x0: -ox / s, x1: 100 + ox / s, y0: -oy / s, y1: 52 + oy / s };
    p.path = (pts, c, w, dash = [], fill) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (c) { ctx.setLineDash(dash.map(d => d * s)); ctx.strokeStyle = c; ctx.lineWidth = w * s; ctx.stroke(); ctx.setLineDash([]); } };
    p.dot = (x, y, r, c, st, w = .35) => { ctx.beginPath(); ctx.arc(X(x), Y(y), r * s, 0, TAU); if (c) { ctx.fillStyle = c; ctx.fill(); } if (st) { ctx.strokeStyle = st; ctx.lineWidth = w * s; ctx.stroke(); } };
    p.word = (t, x, y, size = 3, al = 'center') => { const px = Math.max(13, size * s); ctx.font = `500 ${px}px "Noto Sans TC", sans-serif`; ctx.textAlign = al; ctx.lineWidth = px * .3; ctx.strokeStyle = C.foam; ctx.fillStyle = C.deep; ctx.strokeText(t, X(x), Y(y)); ctx.fillText(t, X(x), Y(y)); };
    p.arrow = (a, b, c = C.wax, w = 1.1) => { const h = Math.atan2(b[1] - a[1], b[0] - a[0]), l = w * 2.6, tip = [-.6, .6].map(d => [b[0] - l * Math.cos(h + d), b[1] - l * Math.sin(h + d)]); for (const [cc, ww] of [[C.deep, w + .7], [c, w]]) { p.path([a, b], cc, ww); p.path([tip[0], b, tip[1]], cc, ww); } };
    p.puffs = (x, y, w, h, n, time, seed = 0) => { const L = Array.from({ length: n }, (_, i) => [x + w * rnd(i + seed), y + h * rnd(i + seed + 50) + .3 * Math.sin(time * 3 + i), 1 + 1.5 * rnd(i + seed + 90)]); L.forEach(q => p.dot(q[0], q[1], q[2] + .3, C.sea)); L.forEach(q => p.dot(q[0], q[1], q[2], C.foam)); };
    // 俯視的人和板；stroke 是划水、sit 是坐在板上、stand 是站著
    p.surfer = (x, y, a, time, mode = 'stroke', col = C.deep, k = 1.35) => { // board 只有板、swim 只有人
      ctx.save(); ctx.translate(X(x), Y(y)); ctx.rotate(a); const u = s * k; ctx.lineCap = 'round';
      if (mode !== 'swim') { ctx.beginPath(); ctx.moveTo(4.3 * u, 0); ctx.bezierCurveTo(2 * u, -1.35 * u, -2 * u, -1.35 * u, -3.8 * u, -.6 * u); ctx.lineTo(-3.8 * u, .6 * u); ctx.bezierCurveTo(-2 * u, 1.35 * u, 2 * u, 1.35 * u, 4.3 * u, 0); ctx.fillStyle = C.foam; ctx.strokeStyle = C.sea; ctx.lineWidth = .35 * u; ctx.fill(); ctx.stroke(); }
      if (mode === 'board') return ctx.restore();
      const bar = (x1, y1, x2, y2, w, c = col) => { ctx.beginPath(); ctx.moveTo(x1 * u, y1 * u); ctx.lineTo(x2 * u, y2 * u); ctx.strokeStyle = c; ctx.lineWidth = w * u; ctx.stroke(); };
      if (mode === 'stand') { bar(-1.2, .1, 1, -.1, 1.1); bar(.7, 0, 2.2, -1.1, .55); bar(-.9, 0, -2.2, 1.1, .55); ctx.beginPath(); ctx.arc(.1 * u, -.2 * u, .75 * u, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
      else if (mode === 'sit') { bar(-1.6, -1.7, -.4, -.5, .6); bar(-1.6, 1.7, -.4, .5, .6); bar(-.3, -.5, -.3, .5, 1); ctx.beginPath(); ctx.arc(0, 0, .75 * u, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
      else { const w = Math.sin(time * 5); bar(-3, -.35, -.8, -.25, .55); bar(-3, .35, -.8, .25, .55); bar(-.9, 0, .9, 0, 1.4); bar(.8, -.6, .8 + 1.2 * w, -1.9, .5); bar(.8, .6, .8 - 1.2 * w, 1.9, .5); ctx.beginPath(); ctx.arc(1.9 * u, 0, .7 * u, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
      ctx.restore();
    };
    return p;
  };
  const water = (ctx, p, W, H) => { ctx.lineCap = ctx.lineJoin = 'round'; ctx.fillStyle = C.shallow; ctx.fillRect(0, 0, W, H); };
  const ripples = (p, time, y0, y1) => { for (let i = 0; i < 9; i++) { const y = mix(y0, y1, (i + (time * .12) % 1) / 9); p.path(Array.from({ length: 31 }, (_, k) => { const x = mix(p.x0, p.x1, k / 30); return [x, y + .5 * Math.sin(x * .22 + i * 2 + time)]; }), 'rgba(31,122,140,.28)', .22); } };

  // 離岸流
  const rip = (ctx, W, H, t, time, bad) => {
    const p = pen(ctx, W, H); water(ctx, p, W, H); ripples(p, time, p.y0, 40);
    const edge = x => 43 + 1.2 * Math.sin(x * .13) + .5 * Math.sin(time), beach = [[p.x0, p.y1], ...Array.from({ length: 41 }, (_, i) => { const x = mix(p.x0, p.x1, i / 40); return [x, edge(x)]; }), [p.x1, p.y1]];
    ctx.globalAlpha = .4; p.path([[42, 44], [43, 26], [36, 12], [31, 5], [69, 5], [64, 12], [57, 26], [58, 44]], null, 0, [], C.sea); ctx.globalAlpha = 1;
    p.path(beach, C.sea, .4, [], '#e3e4de');
    for (let i = 0; i < 6; i++) { const k = (i / 6 + time * .16) % 1, y = 41 - 34 * k; ctx.globalAlpha = Math.sin(k * Math.PI); p.path([[48, y + 2], [50, y], [52, y + 2]], C.foam, .9); ctx.globalAlpha = 1; }
    for (const [a, b] of [[p.x0, 38], [62, p.x1]]) [18, 27, 35].forEach((y, i) => p.puffs(a, y + ((time * .7 + i) % 2), b - a, 1.6, Math.round((b - a) * .8), time, i * 31 + a + 200));
    let a, mode = 'stroke';
    if (bad === 'ripfight') { a = [50, 27 - 6 * t, Math.PI / 2]; p.arrow([56, 25], [56, 33]); }
    else {
      a = route([[50, 39, 0], [50, 34, .12], [50, 19, .42], [74, 17, .72], [77, 40, 1]], t); if (t < .42 && t > .12) { a[2] = Math.PI / 2; mode = 'sit'; } if (t <= .12) a[2] = -Math.PI / 2;
      if (t > .3) p.arrow([54, 19], [68, 18]); if (t > .62) p.arrow([76, 24], [77, 35]);
    }
    if (bad === 'ripleave') { p.surfer(50, 26 - 4 * t, Math.PI / 2, time, 'swim'); p.surfer(56 + 8 * t, 16 - 8 * t, .8 + t, time, 'board'); } else p.surfer(a[0], a[1], a[2], time, mode);
    if (W > 380) { p.word('離岸流', 50, 9.5); p.word('沙灘', 26, 49.5); }
  };

  // 浪權：浪從上往下推進，崩浪點在左邊，往右崩
  const rule = (ctx, W, H, t, time, bad) => {
    const p = pen(ctx, W, H); water(ctx, p, W, H); ripples(p, time, p.y0, p.y1);
    const peak = mix(26, 58, t), crest = x => 21 + .04 * Math.max(0, x - 60) ** 1.4 + .3 * Math.sin(x * .4 + time);
    const top = Array.from({ length: 41 }, (_, i) => { const x = mix(p.x0, 88, i / 40); return [x, crest(x)]; });
    ctx.globalAlpha = .5; p.path([...top, ...top.slice().reverse().map(([x, y]) => [x, y + 7 * clamp((88 - x) / 30)])], null, 0, [], C.sea); ctx.globalAlpha = 1; p.path(top, C.sea, .8);
    p.puffs(p.x0, 20, peak - 3 - p.x0, 8, Math.round((peak - p.x0) * 1.1), time, 7);
    p.path([[90, p.y0], [90, p.y1]], C.foam, .5, [1.5, 1.5]); if (W > 380) p.word('水道', 94.5, 30, 2.8);
    const A = [peak + 5, 26, .15]; let B, m = 'stroke';
    if (bad === 'dropin') { B = [peak + 17, 27, .1]; m = 'stand'; p.dot(peak + 17, 27, 6, null, C.deep, .7); }
    else if (bad === 'paddleinto') B = [mix(80, 66, t), mix(44, 30, t), -2.3];
    else { B = route([[70, 16, 0], [70, 18, .2], [71, 17, .45], [71, 14, .6], [71, 14, .72], [93, 14, 1]], t); if (t < .4) B[2] = Math.PI / 2; else if (t < .76) { B[2] = Math.PI / 2; m = 'sit'; } if (t > .76) { B = route([[93, 48, .76], [93, 10, 1]], t); } }
    p.surfer(A[0], A[1], A[2], time, 'stand'); p.surfer(B[0], B[1], B[2], time, m, C.sea);
    p.dot(peak + 5, 26, 7, null, C.wax, .9); if (W > 380) { p.word('有浪權', peak + 5, 38.5, 3); if (!bad && t > .4 && t < .76) p.word('讓', 71, 9, 3.4); }
    if (!bad && t > .18 && t < .42) { p.arrow([66, 12], [54, 14]); p.arrow([75, 12], [87, 14]); }
    if (!bad && t > .76) p.arrow([97, 44], [97, 30]);
  };

  // 看浪：站在沙灘看出去
  const read = (ctx, W, H, t, time, bad) => {
    const p = pen(ctx, W, H); ctx.lineCap = ctx.lineJoin = 'round'; ctx.fillStyle = C.foam; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.shallow; ctx.fillRect(0, p.Y(13), W, H); p.path([[p.x0, 13], [p.x1, 13]], C.sea, .3);
    const wave = (k, alpha) => { // k 0 在遠方，1 到近處
      const y = 13 + 26 * k ** 1.5, h = .8 + 15 * k ** 1.3, w = 24 + 26 * k, L = Array.from({ length: 61 }, (_, i) => { const x = mix(p.x0, p.x1, i / 60); return [x, y - h * (bad === 'readclose' ? .85 : Math.exp(-(((x - 38) / w) ** 2)))]; });
      ctx.globalAlpha = alpha; p.path([...L, [p.x1, y + 1], [p.x0, y + 1]], null, 0, [], '#9fccd2'); p.path(L, C.sea, .35 + .35 * k); ctx.globalAlpha = 1; return { y, h, w, top: x => y - h * (bad === 'readclose' ? .85 : Math.exp(-(((x - 38) / w) ** 2))) };
    };
    [.08, .2].forEach((k, i) => wave(k + .04 * Math.sin(time * .3 + i), .8));
    const k = clamp(.2 + .75 * t), v = wave(k, 1), br = clamp((t - .5) / .5);
    for (let i = 0; i < 12; i++) { const x = p.x0 + (p.x1 - p.x0) * rnd(i); p.path([[x, v.top(x) + v.h * .3], [x + 1, v.y - v.h * .1]], 'rgba(31,122,140,.3)', .25); }
    if (br > 0) bad === 'readclose' ? p.puffs(p.x0, v.y - v.h * mix(.85, .45, br), p.x1 - p.x0, v.h * .4, 90, time) : p.puffs(34 - 24 * br, v.y - v.h * .8, 8 + 34 * br, v.h * .7, Math.round(10 + 60 * br), time);
    if (bad !== 'readclose') {
      if (t > .16) { const y = v.top(38); p.dot(38, y, 1.5, C.wax, C.deep, .35); if (W > 380) p.word('最高點', 38, y - 3.4); }
      if (t > .42) p.arrow([52, v.y - v.h * .5], [52 + 18 * seg(t, .42, .6), v.y - v.h * .42]);
    }
    const me = bad === 'readlate' ? mix(80, 74, t) : mix(80, 56, seg(t, .62, .9)); p.surfer(me, bad ? 46 : mix(46, 41, seg(t, .62, .9)), bad === 'readclose' ? -1.57 : -2.7, time, bad === 'readlate' && t < .7 ? 'sit' : 'stroke');
  };

  // 選板與裝備：四個畫面
  const gear = (ctx, W, H, t, time, bad) => {
    const p = pen(ctx, W, H); ctx.lineCap = ctx.lineJoin = 'round'; ctx.fillStyle = '#e8eeec'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#e3e4de'; ctx.fillRect(0, p.Y(45), W, H);
    const man = (x, h, leash) => { const y = 45, u = h / 30, L = (a, w = 2.4) => p.path(a.map(([q, r]) => [x + q * u, y - r * u]), C.deep, w * u); L([[0, 23], [0, 13]], 4.6); L([[-.8, 13], [-2, 1]], 2.8); L([[.8, 13], [2.6, 1]], 2.8); L([[-1.6, 22], [-5, 14]], 2); L([[1.6, 22], [5, 15]], 2); p.dot(x, y - 27 * u, 2.3 * u, C.skin); ctx.beginPath(); ctx.arc(p.X(x), p.Y(y - 27.5 * u), 2.5 * u * p.s, Math.PI, 0); ctx.fillStyle = C.deep; ctx.fill(); if (leash) { const q = (leash === 'back') === Stance.regular ? -2 : 2.6; p.path([[x + (q - 1.3) * u, y - 3 * u], [x + (q + 1.3) * u, y - 3 * u]], C.wax, 1.6 * u); } };
    const plank = (x, len, w, soft) => { const pts = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU, s = Math.sin(a), c = Math.cos(a); return [x + w * s, 45 - len / 2 - len / 2 * c * -1 * (Math.abs(c) ** .12)]; }); p.path([...pts, pts[0]], C.sea, .6, [], soft ? C.shallow : C.foam); p.path([[x, 44], [x, 46 - len]], C.sea, .25); };
    if (bad === 'gearsmall') { plank(38, 27, 4); man(58, 30); return; }
    if (bad === 'gearleash') { man(50, 40, 'front'); return; }
    const step = Math.min(3, Math.floor(t * 4)), k = seg((t * 4) % 1, 0, .5);
    if (step === 0) { man(24, 27); plank(44, 27, 4.2); plank(60, 32, 5); plank(77, mix(32, 41, k), 6, true); p.dot(77, 45 - 20, 9, null, C.wax, 1); p.arrow([87, 43], [87, 45 - mix(20, 40, k)]); if (W > 380) { p.word('短板', 44, 50); p.word('中尺寸', 60, 50); p.word('大軟板', 77, 50); } }
    if (step === 1) [[14, 2, 1.2], [32, 4.6 * mix(.5, 1, k), 0]].forEach(([y, th, sink], i) => { p.path([[8, y + 5], [92, y + 5], [92, y + 13], [8, y + 13]], null, 0, [], C.shallow); p.path([[8, y + 5], [92, y + 5]], C.sea, .5); const yy = y + 3 + sink * 2.4 + .3 * Math.sin(time * 2 + i); p.path([[22, yy], [30, yy + th], [70, yy + th], [80, yy - 1], [70, yy], [22, yy]], C.sea, .6, [], C.foam); p.path([[36, yy - 1.6], [56, yy - 2]], C.deep, 2.6); p.dot(60, yy - 3.4, 1.9, C.deep); if (W > 380) p.word(i ? '厚：浮' : '薄：沉', 88, y + 2, 3); });
    if (step === 2) { man(40, 40, 'back'); plank(66, 41, 6, true); const f = [40 + (Stance.regular ? -2 : 2.6) * 40 / 30, 41]; p.path(Array.from({ length: 21 }, (_, i) => [mix(f[0], 66, i / 20), 42 + 5 * Math.sin(i / 20 * Math.PI)]), C.deep, .7); p.dot(f[0], f[1], 4 + .4 * Math.sin(time * 4), null, C.wax, 1); if (W > 380) p.word(`後腳（${Stance.side(false)}腳）`, 40 - 17, 42); }
  };
  // 打蠟單獨畫，板橫放
  const wax = (ctx, W, H, t, time) => {
    const p = pen(ctx, W, H); ctx.lineCap = ctx.lineJoin = 'round'; ctx.fillStyle = '#e3e4de'; ctx.fillRect(0, 0, W, H);
    const b = Array.from({ length: 61 }, (_, i) => { const a = i / 60 * TAU; return [50 + 43 * Math.cos(a), 27 + 10 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .75]; }); p.path([...b, b[0]], C.sea, .7, [], C.foam); p.path([[8, 27], [92, 27]], C.sea, .3);
    const n = Math.round(70 * clamp((t - .75) * 6)); for (let i = 0; i < n; i++) p.dot(20 + 46 * (i / 70), 27 + 12 * (rnd(i) - .5), 1, C.wax, C.deep, .2);
    const hx = 20 + 46 * Math.min(1, n / 70), hy = 27 + 4 * Math.sin(time * 9); p.path([[hx, hy], [hx + 9, hy - 14]], C.deep, 3.4); p.dot(hx, hy, 2.3, C.skin); p.dot(hx - 1.2, hy + 1, 1.8, C.wax, C.deep, .3);
    if (W > 380) { p.word('後腳', 26, 43); p.word('前腳', 58, 43); }
  };
  return {
    'basics-safety': { draw: rip, stops: [.06, .32, .6, .9] }, 'basics-etiquette': { draw: rule, stops: [.08, .3, .56, .9] }, 'basics-reading': { draw: read, stops: [.08, .28, .56, .86] },
    'basics-gear': { draw: (c, W, H, t, time, bad) => t >= .75 && !bad ? wax(c, W, H, t, time) : gear(c, W, H, t, time, bad), stops: [.16, .42, .62, .94] },
  };
})();
Object.assign(MOVES, MAPS);
