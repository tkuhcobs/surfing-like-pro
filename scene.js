// 3D 衝浪場景，畫在 canvas 上。所有動畫（主動畫、步驟縮圖、常見錯誤、陸上練習）共用這一個引擎。
// 座標：x 沿浪壁、y 向上、z 朝沙灘，單位約為公尺。原始動作往 +x，Regular 是鏡像。
const Scene = (() => {
  const C = { foam: '#f6fafa', shallow: '#bfdde0', sea: '#1f7a8c', deep: '#0b3c49', sand: '#8c9a9b', wax: '#f2c14e', skin: '#c8987a', ground: '#e3e4de' };
  const FLAT = 1.7, TAU = Math.PI * 2;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
  const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tint = (a, b, k) => { const [p, q] = [hex(a), hex(b)]; return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], k)))})`; };
  const range = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n, i));

  const TURN = [[1.5, 4.35], [1.95, 3.3], [2.55, 2.1], [3.6, 1.15], [4.9, 1.15], [5.9, 2], [6.5, 3.2], [6.85, 4.3]];
  const VIEWS = { beach: { yaw: .5, el: .3 }, front: { yaw: 1.05, el: .22 }, top: { yaw: .12, el: 1.12 } };
  // 身體參數。lean 內傾、hip 臀高、bend 上身前傾、twist 肩線轉動、shift 重心前後、back 後腳力道、pitch 板頭上下、gaze 視線目標 [x, u]
  const KEYS = [
    { t: 0, lean: 0, hip: .66, bend: .3, twist: -.5, shift: .02, back: .5, pitch: 0, gx: 3.4, gu: 1.3 },
    { t: .14, lean: .02, hip: .58, bend: .36, twist: -.5, shift: .02, back: .5, pitch: 0, gx: 3.9, gu: 1.2 },
    { t: .27, lean: .08, hip: .47, bend: .42, twist: -.45, shift: .02, back: .5, pitch: 0, gx: 4.6, gu: 1.2 },
    { t: .37, lean: .26, hip: .48, bend: .36, twist: -.2, shift: 0, back: .5, pitch: 0, gx: 6.7, gu: 4.2 },
    { t: .49, lean: .64, hip: .46, bend: .32, twist: -.1, shift: 0, back: .52, pitch: 0, gx: 6.85, gu: 4.5 },
    { t: .65, lean: .6, hip: .5, bend: .3, twist: -.12, shift: -.09, back: .76, pitch: .04, gx: 6.95, gu: 4.6 },
    { t: .82, lean: .3, hip: .7, bend: .24, twist: -.35, shift: .02, back: .56, pitch: .02, gx: 7.3, gu: 4.6 },
    { t: 1, lean: .08, hip: .85, bend: .18, twist: -.5, shift: .07, back: .42, pitch: 0, gx: 8, gu: 4.4 }];
  // 其他身體參數的預設值（站姿）。lay 趴下、arch 趴著時胸口抬高、grip 手撐板、ga 手撐的位置、stroke 划水、roll 翻板、spin 轉向、
  // air 離開水面（負值為潛入水下）、fa/ba 前後腳位置、fl/bl 左右偏移、fh/bh 抬腳、slide 整個人前後挪、down 低頭看板、tf/tb 前後腳掌轉向板頭的角度
  const REST = { lean: 0, hip: .52, bend: .32, twist: -.45, shift: 0, back: .5, pitch: 0, gx: 0, gu: 0, lay: 0, arch: .2, grip: 0, ga: .3, stroke: 0, roll: 0, spin: 0, air: 0, fa: .36, ba: -.44, fl: 0, bl: 0, fh: 0, bh: 0, slide: 0, down: 0, lead: .22, tf: 0, tb: 0 };
  const NAMES = Object.keys(REST), ready = new WeakMap();
  const complete = keys => { // 每個關鍵姿勢只寫有變的參數，其餘沿用前一個
    if (!ready.has(keys)) { let p = REST; ready.set(keys, keys.map(k => p = { ...p, ...k })); }
    return ready.get(keys);
  };
  // 三次曲線內插，動作在關鍵姿勢之間不會停頓；斜率受限，避免衝過頭
  const pose = (t, src = KEYS) => {
    const K = complete(src); t = clamp(t, K[0].t, K[K.length - 1].t);
    let i = K.findIndex(k => k.t >= t); i = i < 1 ? 1 : i;
    const [a, b] = [K[i - 1], K[i]], z = K[i - 2] || a, e = K[i + 1] || b, h = b.t - a.t, k = (t - a.t) / h, k2 = k * k, k3 = k2 * k;
    return Object.fromEntries(NAMES.map(n => {
      const s1 = (b[n] - a[n]) / h, s0 = a === z ? s1 : (a[n] - z[n]) / (a.t - z.t), s2 = e === b ? s1 : (e[n] - b[n]) / (e.t - b.t);
      const lim = (p, q) => p * q <= 0 ? 0 : 2 * p * q / (p + q), m0 = lim(s0, s1) * h, m1 = lim(s1, s2) * h;
      return [n, (2 * k3 - 3 * k2 + 1) * a[n] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[n] + (k3 - k2) * m1];
    }));
  };
  const spline = (P, t) => {
    const f = clamp(t, 0, .9999) * (P.length - 1), i = Math.floor(f), k = f - i, p = j => P[clamp(j, 0, P.length - 1)];
    return [0, 1].map(c => { const [a, b, d, e] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]];
      return .5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k ** 3); });
  };

  // 腳趾側佔的力道（0 到 1）：板往哪一側傾，就由那一側的腳掌施力
  const toeShare = (q, backside) => .5 + .4 * clamp(q.lean / .5, -1, 1) * (backside ? -1 : 1);

  // opt: backside 背面浪、t 動作進度, time 秒, view {yaw, el}, mirror, zoom, follow, marks, mod(pose), path, R 浪的大小, xb 崩浪點, land, skate, helmet, labels
  function render(ctx, W, H, opt) {
    const o = { t: .5, time: 0, view: VIEWS.beach, mirror: true, zoom: 1, follow: .35, marks: true, path: TURN, keys: KEYS, R: 2.15, board: 'short', ...opt };
    const { t, time, R, land, sea } = o, low = W < 420, sp = o.spots = {};
    const xb = typeof o.xb === 'function' ? o.xb(t, time) : o.xb ?? -1.2 + 3.5 * t + .12 * Math.sin(time * 1.1);
    const shoulder = x => x < 6.5 ? 1 : 1 - .03 * (x - 6.5) ** 1.3;
    const top = x => FLAT + R * (1.34 + (o.close ? .24 : .24 * Math.exp(-(((x - xb - .3) / 1.3) ** 2))) + .03 * Math.sin(x * 1.7 + time));
    const hill = x => sea.h(x, t, time) + .025 * Math.sin(x * 2.3 + time * 2);
    const surf = sea ? (x, u) => [x, hill(x) + .012 * Math.sin(u * 3 + time), -u] : land ? (x, u) => [x, 0, -u] : (x, u) => {
      const a = Math.max(0, (u - FLAT) / R), h = Math.max(.2, shoulder(x));
      return [x, R * (1 - Math.cos(a)) * h + (a ? 0 : .025 * Math.sin(x * 2 + u * 3 + time * 1.6)), u < FLAT ? FLAT - u : -R * Math.sin(a)];
    };
    const frame = (u, x) => { if (sea) { const s = (hill(x + .35) - hill(x - .35)) / .7 * clamp(1 + 1.6 * Math.min(0, pq.air)), l = Math.hypot(1, s); return { n: [-s / l, 1 / l, 0], up: [0, 0, -1], along: [1 / l, s / l, 0] }; } const a = land ? 0 : Math.max(0, (u - FLAT) / R); return { n: [0, Math.cos(a), Math.sin(a)], up: [0, Math.sin(a), -Math.cos(a)] }; };

    const pq = pose(o.lag ? t - o.lag : t, o.keys); o.mod && Object.assign(pq, o.mod(pq, t));
    // 鏡頭
    const at = spline(o.path, t), here = surf(...at);
    const aim = typeof o.aim === 'function' ? o.aim(here, t) : sea ? [here[0] + .25, .42 + .6 * Math.max(0, here[1]), 0] : o.aim || add(mix3([4.35, 1.05, -.3], add(here, [.25, .55, 0]), o.follow), [0, 0, 0]);
    const { yaw, el } = o.view, cy = Math.cos(yaw), sy = Math.sin(yaw), ce = Math.cos(el), se = Math.sin(el), D = 13;
    const scale = Math.min(W / (land ? 3 : sea ? 4.6 : 7.4), H / (land ? 2.3 : sea ? 2.7 : 3.9)) * o.zoom;
    const depth = p => { const d = add(p, aim, -1); return (d[2] * cy + d[0] * sy) * ce + d[1] * se; };
    const P = p => {
      const d = add(p, aim, -1), near = d[2] * cy + d[0] * sy, s = scale * D / Math.max(D * .22, D - (near * ce + d[1] * se));
      const X = (d[0] * cy - d[2] * sy) * s;
      return [W / 2 + (o.mirror ? -X : X), H * .52 - (d[1] * ce - near * se) * s, s];
    };
    const eye = [sy * ce, se, cy * ce];
    const trace = (ps, close) => { ctx.beginPath(); ps.forEach((p, i) => { const q = P(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); close && ctx.closePath(); };
    const fill = (ps, c, stroke, w = 1.5) => { trace(ps, true); ctx.fillStyle = c; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } };
    const line = (ps, c, w, alpha = 1, dash = []) => { trace(ps); const ga = ctx.globalAlpha; ctx.globalAlpha = ga * alpha; ctx.setLineDash(dash); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = ga; };
    const disc = (x, y, r, c, stroke, w = 1.5) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); if (c) { ctx.fillStyle = c; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } };
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = C.foam; ctx.fillRect(0, 0, W, H);
    const wide = o.view.yaw > .7, nx = (low ? 44 : 84) * (wide ? 2 : 1), x0 = aim[0] - (wide ? 40 : 16), x1 = aim[0] + 7;

    if (land) {
      fill([[x0, 0, -8], [x1, 0, -8], [x1, 0, 6], [x0, 0, 6]], C.ground);
      line([[x0, 0, -8], [x1, 0, -8]], C.sand, 1.5);
      if (o.line) line([[-3, 0, 0], [3, 0, 0]], C.sea, 5, .6);
    } else if (sea) {
      // 剖面視角：看得到水面上，也看得到水面下
      const zs = [-14, -7, -4, -2.4, -1.4, -.7, 0, .75], w = k => range(x0 - 12, x1 + 3, nx * 2, x => [x, hill(x) * clamp(1 + (k + 4) / 9, .15, 1), k]);
      const back = w(-14); line(back, C.sea, 1.2, .6); let prev = back;
      zs.slice(1).forEach((z, i) => { const r = w(z), c = tint(C.foam, C.shallow, .5 + i * .085); fill([...prev, ...r.slice().reverse()], c, c, 1); prev = r; line(r, C.sea, 1, .16 + i * .05); });
    } else {
      // 浪背後的海面和海平線
      fill([[x0 - 24, .3, -11], [x1 + 3, .3, -11], [x1 + 3, .1, -1], [x0 - 24, .1, -1]], tint(C.foam, C.shallow, .55));
      line([[x0 - 24, .3, -11], [x1 + 3, .3, -11]], C.sea, 1, .5);
      // 浪面：由平水面到浪頂分層上色，浪頂透光較亮
      const bands = low ? 12 : 22, us = k => k < .3 ? mix(-4.2, FLAT, k / .3) : null;
      const row = k => range(x0, x1, nx, x => surf(x, us(k) ?? mix(FLAT, top(x), (k - .3) / .7)));
      ctx.fillStyle = C.shallow; let prev = row(0);
      for (let i = 1; i <= bands; i++) {
        const k = i / bands, r = row(k), m = clamp((k - .3) / .7), shade = k < .3 ? .06 + k * .5 : .24 * (1 - m) ** 1.2 - .02;
        const c = shade > 0 ? tint(C.shallow, C.sea, shade) : C.shallow;
        fill([...prev, ...r.slice().reverse()], m > .72 ? tint(C.shallow, C.foam, (m - .72) * 1.1) : c, m > .72 ? tint(C.shallow, C.foam, (m - .72) * 1.1) : c, 1);
        prev = r;
      }
      // 沿浪面往上流動的水紋
      const flow = (time * .22) % 1, rows = low ? 6 : 10;
      for (let i = 0; i < rows; i++) {
        const v = (i + flow) / rows, seed = i - Math.floor(time * .22);
        line(range(x0, x1, nx, x => surf(x, mix(-.6, top(x) - .06, v) + .1 * Math.sin(x * 1.3 + seed * 2.1) * (1 - v))), C.sea, 1, .42 * Math.sin(v * Math.PI));
      }
      for (let i = 0; i < (low ? 16 : 46); i++) { // 浪面的短反光
        const v = (rnd(i) + time * .16) % 1, x = x0 + rnd(i + 90) * (x1 - x0), l = .15 + .35 * rnd(i + 40);
        line(range(0, l, 5, d => surf(x + d, mix(.4, top(x + d) - .1, v))), C.foam, 1.6, .9 * Math.sin(v * Math.PI));
      }
      line(range(x0, x1, nx * 2, x => surf(x, top(x))), C.sea, low ? 2 : 3);
    }

    // 身體各關節
    const q = pq;
    const a1 = spline(o.path, t - .006), a2 = spline(o.path, t + .006), len = Math.hypot(a2[0] - a1[0], a2[1] - a1[1]) || 1;
    const [cx, cu] = o.still ? [1, 0] : [(a2[0] - a1[0]) / len, (a2[1] - a1[1]) / len], { n, up, along } = frame(at[1], at[0]);
    const g0 = add(along || [cx, 0, 0], up, cu), i0 = add(along ? [0, 0, 0] : [-cu, 0, 0], up, cx);
    const f0 = add(mul(g0, Math.cos(q.spin)), i0, Math.sin(q.spin)), inn = add(mul(i0, Math.cos(q.spin)), g0, -Math.sin(q.spin));
    const f = unit(add(f0, n, q.pitch)), nn = unit(add(n, f0, -q.pitch));
    const tip = q.lean + q.roll, deckUp = add(mul(nn, Math.cos(tip)), inn, Math.sin(tip)), lat = mul(add(mul(inn, Math.cos(tip)), nn, -Math.sin(tip)), o.backside ? -1 : 1); // lat 是腳趾的方向；背面浪時背對浪壁
    const toe = toeShare(q, o.backside);
    const bodyUp = unit(mix3(add(add(mul(nn, .62), [0, 1, 0], .38), inn, Math.tan(q.lean)), deckUp, q.lay));
    const base = add(add(here, n, .02), [0, 1, 0], q.air), J = (a, l, h) => add(add(add(base, f, a), lat, l), deckUp, h);
    const ride = o.skate ? .15 : land ? 0 : .09;
    const footF = J(q.fa + q.slide, q.fl, ride + q.fh), footB = J(q.ba + q.slide, q.bl, ride + q.bh);
    const hips = add(add(J(q.shift + q.slide - .05 + (1 - q.lay) * ((q.fa + q.ba) / 2 + .04), -.16 * (1 - q.hip) * (1 - q.lay), ride), bodyUp, q.hip), f, 0);
    const spine = unit(mix3(add(mul(bodyUp, Math.cos(q.bend * 2)), lat, Math.sin(q.bend * 2)), add(f, bodyUp, q.arch), q.lay));
    const chest = add(hips, spine, .47), across = unit(add(mul(f, Math.cos(q.twist)), lat, Math.sin(q.twist)));
    const hT = q.twist * mix(.5, 1, q.lay), hAcross = unit(add(mul(f, Math.cos(hT)), lat, Math.sin(hT)));
    const shF = add(chest, across, .2), shB = add(chest, across, -.2), hipF = add(hips, hAcross, .1), hipB = add(hips, hAcross, -.1);
    const ahead2 = k => { if (k <= 1) return surf(...spline(o.path, k)); const p = spline(o.path, 1), b = spline(o.path, .97); return surf(p[0] + (p[0] - b[0]) * (k - 1) / .03 * .6, p[1] + (p[1] - b[1]) * (k - 1) / .03 * .3); };
    const farther = k => { while (k < 1.6 && Math.hypot(...add(ahead2(t + k), base, -1)) < 2) k += .03; return t + k; };
    const target = mix3(o.target || (q.gx ? surf(q.gx, q.gu) : sea ? add(add(base, f0, 2), [0, 1, 0], .55 - Math.min(0, q.air) * .3) : add(ahead2(farther(q.lead)), frame(at[1]).n, .1)), J(.62, 0, .08), q.down), look = unit(add(target, chest, -1)), neck = add(chest, spine, .1), head = add(add(chest, spine, .235), bodyUp, .05);
    const knee = (h, k, side) => {
      const m = mul(add(h, k), .5), d = Math.hypot(...add(h, k, -1)), b = Math.sqrt(Math.max(.003, .2025 - d * d / 4)) * (1 - .85 * q.lay), ax = unit(add(k, h, -1));
      let out = add(lat, f, side); out = unit(add(out, ax, -dot(out, ax))); return add(m, out, b);
    };
    const kF = knee(hipF, footF, .45), kB = knee(hipB, footB, .35);
    const drag = clamp(Math.abs(q.lean) / .6), sway = .03 * Math.sin(time * 2.3);
    const hold = (l, ph) => { const w = time * 3.6 + ph; return [J(q.ga + q.slide, l * .25, ride - .02), J(.42 + q.slide + .5 * Math.cos(w), l * .36, .1 + .3 * Math.sin(w))]; };
    const hand = (p, l, ph) => { const [g, w] = hold(l, ph); return mix3(mix3(p, g, clamp(q.grip)), w, clamp(q.stroke)); };
    const handF = hand(add(add(shF, unit(add(add(mul(look, .7), f, .75), lat, .15)), .5), bodyUp, -.08 + sway), -1, 0);
    const handB = hand(add(add(add(shB, f, -.36 + .1 * drag), lat, .14 + .18 * drag), bodyUp, .02 - .3 * drag - sway), 1, Math.PI);
    const elbow = (a, b) => { const m = mul(add(a, b), .5), d = Math.hypot(...add(a, b, -1)); return add(m, unit(add(mul(bodyUp, -1), lat, -.4)), Math.sqrt(Math.max(.002, .0729 - d * d / 4))); };
    const eF = elbow(shF, handF), eB = elbow(shB, handB), com = add(hips, spine, .1);

    // 航跡：越久越寬，像散開的泡沫
    if ((!land && !sea) || o.skate) {
      const start = o.trailFrom ?? 0;
      if (t - start > .01) {
        const N = 46, pts = range(start, t, N, k => k), side = s => pts.map(k => {
          const p = spline(o.path, k), p2 = spline(o.path, k + .01), l = Math.hypot(p2[0] - p[0], p2[1] - p[1]) || 1, w = land ? .015 : (.05 + .3 * (t - k)) * (1 + .25 * Math.sin(k * 90)) * s;
          return surf(p[0] - (p2[1] - p[1]) / l * w * (land ? s : 1), p[1] + (p2[0] - p[0]) / l * w * (land ? s : 1)); });
        const L = side(1), Rr = side(-1);
        if (land) line(L, C.sea, 2, .8); else {
          ctx.globalAlpha = .82; fill([...L, ...Rr.reverse()], C.foam); ctx.globalAlpha = 1;
          line(L, C.sea, 1, .45); line(Rr, C.sea, 1, .45);
        }
      }
      if (o.marks && o.ahead !== false) line(range(t, 1, 40, k => surf(...spline(o.path, k))), o.pathColor || C.sea, 2, .9, [2, 8]);
      if (o.ghost) line(range(0, 1, 60, k => surf(...spline(o.ghost, k))), C.wax, 3, 1, [7, 7]);
    }

    // 崩落的浪唇和白浪
    const whitewater = part => {
      const from = Math.max(x0, xb - 7), lipN = o.close ? 60 : low ? 14 : 26;
      const lx = range(o.close ? x0 : Math.max(x0, xb - 1.7), o.close ? x1 : xb + .55, lipN, x => x);
      const lip = (x, k) => { const e = o.close ? .72 + .1 * Math.sin(x * 1.4 + time) : clamp((xb + .55 - x) / 1.25), c = surf(x, top(x)); return [x, c[1] + .1 * e * k - 1.75 * e * e * k * k, c[2] + (.2 + 1.05 * e) * e * k]; };
      if (part !== 'foam' && lx.length > 1 && xb > x0) {
        for (let i = 0; i < 5; i++) fill([...lx.map(x => lip(x, i / 5)), ...lx.slice().reverse().map(x => lip(x, (i + 1.05) / 5))], tint(C.shallow, C.foam, .25 + i * .17));
        for (let i = 0; i < lx.length; i += 2) line(range(0, 1, 6, k => lip(lx[i], k)), C.sea, 1, .35);
        line(lx.map(x => lip(x, 1)), C.sea, 2); line(lx.map(x => lip(x, 0)), C.sea, low ? 2 : 3);
      }
      if (part === 'lip') return;
      const puffs = [], xf = part ? Math.min(xb, here[0] - .75) : xb;
      if (o.close) for (let i = 0; i < 90; i++) { // 整排同時落下，前方全是白浪
        const x = x0 + (x1 - x0) * rnd(i), [X, Y, s] = P([x, .12 + .3 * rnd(i + 9) + .1 * Math.sin(time * 4 + i), .5 * rnd(i + 30) - .3]); puffs.push([X, Y, s * (.1 + .14 * rnd(i + 70)), 0]); } // 先畫所有外框再填白，重疊處就會連成一整團泡沫
      const n = o.close ? 0 : low ? 60 : 150;
      for (let i = 0; i < n; i++) {
        const back = rnd(i) ** .8 * 6.4, x = xf - .55 - back; if (x < from) continue;
        const e = clamp(back / 1.3), v = rnd(i + 300), churn = .1 * Math.sin(time * (2 + 2 * rnd(i + 5)) + i);
        const u = mix(top(x), FLAT - .9 * e, v * e), p = surf(x, u);
        const [X, Y, s] = P([p[0], p[1] + .1 + churn, p[2] + .25 * e]);
        puffs.push([X, Y, s * (.13 + .2 * rnd(i + 70)) * (.6 + .5 * e), v]);
      }
      const e0 = o.close || part ? 0 : clamp((xb - x0) / 1.2);
      for (let i = 0; i < 14 * e0; i++) { // 浪唇落水處的水花
        const ph = (time * 1.1 + rnd(i)) % 1, x = xb - .7 + .5 * rnd(i + 8), [X, Y, s] = P([x, .2 + 2.6 * ph * (1 - ph) * (.5 + rnd(i + 20)), .3 + .9 * rnd(i + 30) + .4 * ph]);
        puffs.push([X, Y, s * .12 * (1 - ph * .7), 0]);
      }
      puffs.forEach(p => disc(p[0], p[1], p[2] + (low ? 1.2 : 1.8), C.sea));
      puffs.forEach(p => disc(p[0], p[1], p[2], C.foam));
      puffs.forEach((p, i) => { if (i % 3) return; ctx.beginPath(); ctx.arc(p[0], p[1], p[2] * .62, .3, 1.9); ctx.strokeStyle = C.sea; ctx.globalAlpha = .3; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1; });
    };
    if (!land && !sea) whitewater(o.over && 'foam');
    const crash = front => { // 剖面視角裡的白浪
      const F = sea && sea.foam && sea.foam(t); if (!F) return; const list = [];
      for (let i = 0; i < (low ? 40 : 80); i++) { if ((rnd(i + 2) > .55) !== front) continue; const d = rnd(i) ** .7 * F.w, x = F.x - F.dir * d, z = front ? .2 + .5 * rnd(i + 9) : -3 + 3 * rnd(i + 9), [X, Y, s] = P([x, hill(x) + (F.up || .12) * rnd(i + 30) * (1 - d / F.w) + .05 * Math.sin(time * 5 + i), z]); list.push([X, Y, s * (.07 + .13 * rnd(i + 70)) * (1 - .4 * d / F.w)]); }
      list.forEach(p => disc(p[0], p[1], p[2] + 1.5, C.sea)); list.forEach(p => disc(p[0], p[1], p[2], C.foam)); };
    crash(false);

    // 板緣切水的水花，位置只由 t 決定，所以拖曳時間軸也連貫
    const spray = front => {
      if (land || sea) return;
      for (let i = 0; i < (low ? 60 : 170); i++) {
        const tb = i / (low ? 60 : 170), age = (t - tb) * 6.5; if (age < 0 || age > .95) continue;
        const pl = pose(tb, o.keys), L = clamp((Math.abs(pl.lean) - .16) / .45), sg = pl.lean < 0 ? -1 : 1; if (L <= 0 || pl.air > .1 || (rnd(i + 3) > .5) !== front) continue;
        const p = spline(o.path, tb), p2 = spline(o.path, tb + .01), l = Math.hypot(p2[0] - p[0], p2[1] - p[1]) || 1, fr = frame(p[1]);
        const fw = add([(p2[0] - p[0]) / l, 0, 0], fr.up, (p2[1] - p[1]) / l), out = mul(add([(p2[1] - p[1]) / l, 0, 0], fr.up, -(p2[0] - p[0]) / l), sg);
        const v = .7 + 1.3 * rnd(i + 50), s0 = add(add(surf(...p), fw, -.5), out, .1);
        const w = add(add(add(s0, out, age * v * 1.25 * L), fw, -age * .5 * rnd(i + 9)), [0, 1, 0], age * (1.4 + 1.5 * rnd(i + 60)) * L - 2.6 * age * age);
        if (w[1] < -.03) continue;
        const [X, Y, s] = P(w), r = s * (.018 + .045 * rnd(i + 11)) * (1 - age * .6);
        disc(X, Y, r + .9, C.sea); disc(X, Y, r, C.foam);
      }
    };
    spray(false);

    // 影子
    const [BL, BW] = { short: [1, 1], mid: [1.2, 1.12], long: [1.5, 1.2] }[o.board];
    const flat = p => { const w = add(p, [0, 1, 0], -q.air), d = dot(add(w, here, -1), n); return add(w, n, -d + .015); };
    ctx.globalAlpha = q.air < -.05 ? 0 : .2; fill([[-.85, .16], [0, .3], [.95, .05], [.4, -.24], [-.7, -.22]].map(([a, l]) => flat(add(J(a * (land && !o.skate ? .6 : BL), l, 0), inn, -.12))), C.deep); ctx.globalAlpha = 1;

    // 浪板
    if (!land || o.skate) {
      const K = o.skate ? .52 : BL, KW = o.skate ? .49 : BW, half = o.skate ? [[-.86, .13], [-.8, .19], [-.4, .22], [.3, .22], [.75, .17], [.92, .08], [.97, 0]] : o.board !== 'short' ? [[-.92, .09], [-.84, .15], [-.55, .215], [0, .245], [.4, .24], [.7, .205], [.87, .14], [.95, .07], [.97, 0]] : [[-.9, .1], [-.7, .165], [-.4, .222], [0, .25], [.35, .228], [.65, .15], [.84, .075], [.94, .025], [.97, 0]];
      const S = range(0, 1, 26, k => k), smoothHalf = S.map(k => { const g = spline(half, k); return [g[0], Math.max(0, g[1])]; });
      const rock = a => (o.skate ? .13 : .04 + .13 * Math.max(0, a) ** 2.2 + .03 * Math.max(0, -a) ** 2);
      const ring = h => [...smoothHalf.map(([a, w]) => J(a * K, w * KW, rock(a) + h)), ...smoothHalf.slice().reverse().map(([a, w]) => J(a * K, -w * KW, rock(a) + h))];
      const deckSeen = dot(deckUp, eye) > 0;
      if (o.skate) [-.55, .55].forEach(a => [-.14, .14].forEach(l => { const [X, Y, s] = P(J(a * K, l * .8, .045)); disc(X, Y, s * .05, C.wax, C.deep, 1.5); }));
      const fins = () => o.skate || [[-.66, .12], [-.66, -.12], [-.8, 0]].forEach(([a, l]) => fill([J(a * K, l, .03), J(a * K - .13, l, .04), J(a * K - .15, l, -.1)], C.deep));
      if (deckSeen) { fins(); fill(ring(-.05), C.sea, C.sea, 2); fill(ring(0), C.foam, C.sea, 2); }
      else { fill(ring(0), C.foam, C.sea, 2); fill(ring(-.05), tint(C.shallow, C.foam, .5), C.sea, 2); fins(); }
      if (deckSeen && !o.skate) {
        line(range(-.88, .95, 12, a => J(a * K, 0, rock(a))), C.sea, 1.2);
        if (o.board === 'short') fill([J(-.84, .1, .06), J(-.56, .16, .05), J(-.56, -.16, .05), J(-.84, -.1, .06)], C.shallow, C.sea, 1); // 防滑墊
        line([J(.62 * K, .13, rock(.62)), J(.7 * K, 0, rock(.7)), J(.62 * K, -.13, rock(.62))], C.sea, 3);
      }
    }

    // 腳底壓力：越用力光圈越大
    if (o.marks && q.lay < .4 && q.air < .15) [[footF, 1 - q.back, q.tf], [footB, q.back, q.tb]].forEach(([p0, k, a]) => {
      const ax = add(mul(lat, Math.cos(a)), f, Math.sin(a)); [[-.075, 1 - toe], [.1, toe]].forEach(([d, share]) => { const p = add(p0, ax, d);
      const oval = r => range(0, TAU, 20, a => add(add(p, f, Math.cos(a) * r), lat, Math.sin(a) * r));
      const r = .035 + .2 * Math.sqrt(k * share) - .02; ctx.globalAlpha = .5; fill(oval(r * (1 + .06 * Math.sin(time * 5))), C.wax); ctx.globalAlpha = 1; fill(oval(r * .62), C.wax, C.deep, 1); });
    });

    // 人物：有粗細的肢體，依遠近排序
    const parts = [], push = (d, draw) => parts.push([d, draw]);
    const capsule = (a, b, ra, rb, c, near = 0) => push((depth(a) + depth(b)) / 2 + near, edge => {
      const [p, r] = [P(a), P(b)], A = ra * p[2] + edge, B = rb * r[2] + edge, dx = r[0] - p[0], dy = r[1] - p[1], d = Math.hypot(dx, dy) || .001;
      const th = Math.atan2(dy, dx), g = Math.acos(clamp((A - B) / d, -1, 1));
      ctx.beginPath(); ctx.arc(p[0], p[1], A, th + g, th - g + TAU); ctx.arc(r[0], r[1], B, th - g, th + g); ctx.closePath();
      ctx.fillStyle = edge ? C.foam : c; ctx.fill();
    });
    const far = tint(C.deep, C.sea, .38), wet = C.deep;
    const backIsFar = depth(hipB) < depth(hipF), cF = backIsFar ? wet : far, cB = backIsFar ? far : wet;
    const leg = (h, k, ft, c, dir, turn) => {
      const fx = add(mul(lat, Math.cos(turn)), f, Math.sin(turn));
      const ankle = add(ft, deckUp, .07), calf = add(mix3(k, ankle, .35), unit(add(mul(lat, -1), bodyUp, .1)), .025);
      capsule(h, k, .098, .07, c); capsule(k, calf, .068, .066, c); capsule(calf, ankle, .066, .042, c); push(depth(k) + .02, e => { const [X, Y, s] = P(k); disc(X, Y, s * .07 + e, e ? C.foam : c); });
      capsule(add(add(ft, fx, -.07), deckUp, .035), add(add(add(ft, fx, .13), f, dir), deckUp, .02), .04, .03, C.skin);
    };
    leg(hipF, kF, footF, cF, .05, q.tf); leg(hipB, kB, footB, cB, .01, q.tb);
    const arm = (s, e, h, c) => {
      capsule(s, e, .062, .048, c); capsule(e, mix3(e, h, .82), .048, .034, c);
      const d = unit(add(h, e, -1)); capsule(mix3(e, h, .84), add(h, d, .02), .034, .036, C.skin); capsule(h, add(h, d, .09), .03, .014, C.skin);
    };
    arm(shF, eF, handF, cF); arm(shB, eB, handB, cB);
    push(depth(mix3(hips, chest, .5)), e => { // 軀幹
      const waist = mix3(hips, chest, .45), pts = [[shF, .07], [shB, .07], [add(waist, across, -.11), .07], [hipB, .095], [hipF, .095], [add(waist, across, .11), .07]].map(([p, r]) => { const v = P(p); return [v[0], v[1], r * v[2]]; });
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle = e ? C.foam : wet; ctx.lineWidth = pts[2][2] * 2 + e * 2; ctx.fill(); ctx.stroke();
      pts.forEach(p => disc(p[0], p[1], p[2] + e, e ? C.foam : wet));
      if (!e) { line([add(shF, spine, -.05), mix3(hips, chest, .5), add(hipF, spine, .05)], C.sea, Math.max(1.5, pts[0][2] * .35)); }
    });
    capsule(chest, head, .055, .05, C.skin, .01);
    push(depth(head) + .04, e => {
      const [X, Y, s] = P(head), r = s * .118; disc(X, Y, r + e, e ? C.foam : C.skin); if (e) return;
      const g = P(add(head, look, .2)), a = Math.atan2(g[1] - Y, g[0] - X), side = clamp(Math.hypot(g[0] - X, g[1] - Y) / (s * .2)), toward = dot(look, eye);
      const u = P(add(head, bodyUp, .2)), ua = Math.atan2(u[1] - Y, u[0] - X);
      // 頭髮（或安全帽）蓋住背向視線的一側
      let dA = ((a - ua + Math.PI * 3) % TAU) - Math.PI; const mid = ua - Math.sign(dA) * mix(0, .75, side) * (toward > .6 ? 0 : 1), half = mix(toward > 0 ? 1.15 : 2.5, 1.65, side);
      ctx.beginPath(); ctx.arc(X, Y, r * 1.1, mid - half, mid + half); ctx.closePath(); ctx.fillStyle = o.helmet ? C.sea : C.deep; ctx.fill();
      if (side > .45) { ctx.beginPath(); ctx.arc(X + Math.cos(a) * r, Y + Math.sin(a) * r, r * .2, 0, TAU); ctx.fillStyle = C.skin; ctx.fill(); }
    });
    parts.sort((a, b) => a[0] - b[0]).forEach(p => { p[1](low ? 1 : 1.8); p[1](0); });
    spray(true);
    if (sea) { // 近側水體的剖面，半透明，蓋住水下的部分
      crash(true);
      const topL = range(x0 + 6, x1 + 3, nx, x => [x, hill(x), .75]);
      ctx.globalAlpha = .42; fill([...topL, [x1 + 3, -7, .75], [x0 + 6, -7, .75]], C.sea); ctx.globalAlpha = 1; line(topL, C.sea, low ? 2 : 3);
      for (let i = 0; i < 14; i++) { const x = x0 + 6 + ((rnd(i) * 14 + time * .3) % 14), [X, Y, s] = P([x, -.35 - 1.3 * rnd(i + 5), .75]); disc(X, Y, s * (.012 + .02 * rnd(i + 7)), null, C.foam, 1.2); }
    }
    if (o.over) { ctx.globalAlpha = .38; whitewater('lip'); ctx.globalAlpha = 1; }

    if (o.marks && !o.noGaze) { // 視線光束與重心
      const h = P(add(head, look, .13)), g = P(target), a = Math.atan2(g[1] - h[1], g[0] - h[0]), w = Math.min(26, h[2] * .2);
      const gr = ctx.createLinearGradient(h[0], h[1], g[0], g[1]); gr.addColorStop(0, 'rgba(242,193,78,.95)'); gr.addColorStop(1, 'rgba(242,193,78,.4)');
      ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(g[0] - Math.sin(a) * w, g[1] + Math.cos(a) * w); ctx.lineTo(g[0] + Math.sin(a) * w, g[1] - Math.cos(a) * w); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
      disc(g[0], g[1], w * .8, C.foam, C.deep, 2); disc(g[0], g[1], w * .36, C.wax, C.deep, 1.5);
      const m = P(com), r = Math.max(4.5, m[2] * .062); disc(m[0], m[1], r, C.wax, C.foam, 2);
      Object.assign(sp, { gaze: g, com: m });
      if (o.labels) {
        ctx.font = '500 15px "Noto Sans TC", sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = C.foam; ctx.fillStyle = C.deep;
        const word = (s, x, y, al) => { ctx.textAlign = al; const tw = ctx.measureText(s).width; x = al === 'left' ? Math.min(x, W - tw - 10) : Math.max(x, tw + 10); ctx.strokeText(s, x, y); ctx.fillText(s, x, y); };
        const lft = o.mirror; if (g[0] > 0 && g[0] < W) word('視線', clamp(g[0], 40, W - 40) + (lft ? -1 : 1) * 0, clamp(g[1] - w - 8, 20, H - 8), 'center');
        word('重心', m[0] + (lft ? 1 : -1) * h[2] * .42, m[1], lft ? 'left' : 'right');
      }
    }
    o.after && o.after({ ctx, P, disc, line, surf, C });
    return { q, target, P, toe };
  }

  // 依裝置解析度調整 canvas，再畫一格
  function paint(cv, opt) {
    const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0); return render(ctx, W, H, opt);
  }
  return { paint, render, C, rnd, VIEWS, TURN, FLAT, pose, mix, ease, clamp };
})();
