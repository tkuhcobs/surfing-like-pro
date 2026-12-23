// 全站共用的那條線：首頁的海平線、路線頁的浪。
const smooth = pts => pts.reduce((d, p, i) => {
  if (!i) return `M${p}`;
  const [a, b, c, e] = [pts[i - 2] || pts[i - 1], pts[i - 1], p, pts[i + 1] || p];
  return d + `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
}, '');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// 板型輪廓，單位為公分，原點在板尾中央，往上為板頭。
const BOARDS = {
  shortboard: { len: 183, w: 48, nose: 0, tail: 15 },
  midlength: { len: 218, w: 54, nose: 9, tail: 15 },
  longboard: { len: 279, w: 58, nose: 21, tail: 17 },
};
const boardPath = ({ len: L, w, nose, tail }) => {
  const h = w / 2;
  const side = s => `C${s * h * 1.02} ${-L * .24} ${s * h * 1.06} ${-L * .4} ${s * h} ${-L * .54}`;
  return `M${-tail} 0L${tail} 0${side(1)}C${h * .94} ${-L * .74} ${nose + 9} ${-L * .95} 0 ${-L}` +
    `C${-nose - 9} ${-L * .95} ${-h * .94} ${-L * .74} ${-h} ${-L * .54}C${-h * 1.06} ${-L * .4} ${-h * 1.02} ${-L * .24} ${-tail} 0Z`;
};

function horizon(svg) {
  const ids = Object.keys(BOARDS);
  let start = null, raf = 0;
  const draw = now => {
    const W = svg.clientWidth, H = svg.clientHeight, wide = W >= 900;
    if (!W) return;
    const y0 = H * (wide ? .66 : .74), k = Math.min(H * (wide ? .56 : .4) / 279, W * (wide ? .5 : .9) / 330);
    const t = start === null ? 9 : (now - start) / 1000;
    const amp = calm.matches ? 0 : H * .06 * Math.exp(-t * .9) * Math.min(1, t * 3);
    const y = x => y0 + amp * Math.sin(x / W * 7 - t * 3.2);
    const line = smooth(Array.from({ length: 25 }, (_, i) => [W * i / 24, y(W * i / 24)]));
    const xs = ids.map((_, i) => wide ? W * (.55 + i * .155) : W * (.19 + i * .31));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.querySelector('.boards').innerHTML = ids.map((id, i) =>
      `<g transform="translate(${xs[i]} ${y(xs[i]) + 62 * k}) scale(${k})"><path d="${boardPath(BOARDS[id])}" fill="#f6fafa" stroke="#1f7a8c" stroke-width="${2.5 / k}"/><path d="M0 ${-BOARDS[id].len * .03}V${-BOARDS[id].len * .97}" stroke="#1f7a8c" stroke-width="${1 / k}"/></g>`).join('');
    svg.querySelector('.water').setAttribute('d', `${line}V${H}H0Z`);
    svg.querySelector('.horizon').setAttribute('d', line);
    svg.querySelectorAll('.board').forEach((a, i) => {
      const w = Math.min(W * .3, 190), top = y0 - (BOARDS[ids[i]].len - 62) * k;
      const r = a.querySelector('rect');
      r.setAttribute('x', xs[i] - w / 2); r.setAttribute('y', top); r.setAttribute('width', w); r.setAttribute('height', y0 + 62 * k + 52 - top);
      const n = a.querySelector('text');
      n.setAttribute('x', xs[i]); n.setAttribute('y', y0 + 62 * k + 38); n.setAttribute('font-size', wide ? 30 : 23);
    });
    if (start !== null && t < 5) raf = requestAnimationFrame(draw);
  };
  if (!calm.matches) start = performance.now();
  raf = requestAnimationFrame(draw);
  const ro = new ResizeObserver(() => { if (start === null || performance.now() - start > 5000) draw(performance.now()); });
  ro.observe(svg);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); };
}

// 技能依序落在波峰和波谷，越往外海浪越大。
function waveRoute(box, skills) {
  const svg = box.querySelector('svg'), links = [...box.querySelectorAll('li a')], marks = [...box.querySelectorAll('.lv')];
  const draw = () => {
    const W = box.clientWidth, n = skills.length, wide = W >= 900;
    if (!W) return;
    let pts, H, d;
    const firsts = marks.map(m => skills.findIndex(s => s.level === +m.dataset.l));
    if (wide) {
      H = 620;
      const x = i => W * .07 + W * .86 * i / (n - 1), mid = 300;
      pts = skills.map((_, i) => [x(i), mid + (i % 2 ? -1 : 1) * (14 + 84 * i / (n - 1))]);
      d = smooth([[-60, mid], ...pts, [W + 60, mid]]);
      svg.querySelector('.water').setAttribute('d', `${d}V${H}H-60Z`);
      links.forEach((a, i) => {
        const up = i % 2, w = Math.min(200, W * .86 / (n - 1) * 1.9);
        a.style.cssText = `width:${w}px;text-align:center;left:${Math.max(4, Math.min(W - w - 4, pts[i][0] - w / 2))}px;` + (up ? `bottom:${H - pts[i][1] + 16}px` : `top:${pts[i][1] + 16}px`);
      });
      marks.forEach((m, j) => m.style.cssText = `left:${pts[firsts[j]][0]}px;bottom:28px;transform:translateX(-50%)`);
    } else {
      const gap = 104, top = 64; H = top + gap * n + 20;
      pts = skills.map((_, i) => [54 + (i % 2 ? 1 : -1) * (6 + 22 * i / (n - 1)), top + gap * i]);
      d = smooth([[54, -40], ...pts, [54, H + 40]]);
      svg.querySelector('.water').setAttribute('d', `${d}H0V-40Z`);
      links.forEach((a, i) => a.style.cssText = `left:100px;right:72px;top:${pts[i][1] - 38}px`);
      marks.forEach((m, j) => m.style.cssText = `right:20px;top:${pts[firsts[j]][1] - 16}px`);
    }
    box.style.height = H + 'px';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.querySelector('.horizon').setAttribute('d', d);
    svg.querySelector('.dots').innerHTML = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#f6fafa" stroke="#1f7a8c" stroke-width="2.5"/>`).join('');
  };
  const ro = new ResizeObserver(draw); ro.observe(box); draw();
  return () => ro.disconnect();
}
