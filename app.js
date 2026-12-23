{
  const main = document.getElementById('main'), nav = document.getElementById('nav');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const all = ROUTES.flatMap(r => r.skills.map(s => ({ ...s, route: r })));
  document.getElementById('stance').innerHTML = Stance.radios('stance', (k, n) => n[0]); Stance.sync();
  // 俯視、板頭朝上，黃色是前腳：Regular 腳趾朝右，Goofy 朝左
  const foot = goofy => `<svg viewBox="0 0 60 100"${goofy ? ' style="transform:scaleX(-1)"' : ''} aria-hidden="true"><path class="deck" d="M16 97C2 60 6 24 30 3c24 21 28 57 14 94Z"/>${[34, 70].map((y, i) => `<path class="${i ? '' : 'lead'}" d="M15 ${y}q0-7 8-7 6 0 11 3h8q6 1 6 7t-6 6H24q-9-1-9-9Z"/>`).join('')}</svg>`;
  let cleanup = () => {}, visit = 0;
  nav.innerHTML = ROUTES.map(r => `<a href="#${r.id}">${r.name}</a>`).join('');

  function home() {
    const boards = ROUTES.filter(r => r.size);
    main.innerHTML = `<section class="hero">
      <div class="hero-text"><h1>照順序，<br>學衝浪</h1><p>從第一次趴上板，到管浪和空中動作，一共 ${all.length} 個技巧。先選你的板。</p></div>
      <svg role="group" aria-label="選擇板型"><g class="boards" aria-hidden="true"></g><path class="water" fill="#bfdde0" fill-opacity=".86"/><path class="horizon" fill="none" stroke="#1f7a8c" stroke-width="3"/>
      ${boards.map(r => `<a class="board" href="#${r.id}" aria-label="${r.name}"><rect fill="transparent"/><text>${r.name}</text></a>`).join('')}</svg>
      <a class="hero-start" href="#basics">第一次衝浪，先學共通基礎</a></section>
      <section class="feet"><h2>你哪隻腳在前？</h2><p>想像在冰上滑行，自然踏到前面的那隻腳就是。選一次，全站的動畫都會跟著換。</p><fieldset aria-label="站姿">${Stance.radios('home-stance', (k, n) => `${foot(k === 'g')}<b>${n[0]}</b><span>${n[1]}</span>`)}</fieldset></section>
      <section class="choose"><h2>三種板差在哪裡</h2><dl>${boards.map(r => `<div><dt>${r.name}</dt><dd>${esc(r.size)}</dd>${['轉向', '穩定', '好划'].map((n, i) => `<dd class="rate"><span>${n}</span><svg viewBox="0 0 150 20" role="img" aria-label="${r.rate[i]} 分，滿分 5 分">${[0, 1, 2, 3, 4].map(k => `<path d="M${k * 30 + 2} 15q7-15 14-4t12 2" class="${k < r.rate[i] ? 'on' : ''}"/>`).join('')}</svg></dd>`).join('')}</div>`).join('')}</dl></section>`;
    return horizon(main.querySelector('svg'));
  }

  function route(r) {
    const levels = [...new Set(r.skills.map(s => s.level))];
    main.innerHTML = `<div class="route-head"><h1>${r.name}</h1><p>${r.intro}</p></div>
      <div class="wave"><svg aria-hidden="true"><path class="water" fill="#bfdde0"/><path class="horizon" fill="none" stroke="#1f7a8c" stroke-width="3"/><g class="dots"></g></svg>
      <ol>${r.skills.map(s => `<li><a href="#${s.id}">${GLYPH(s.id)}<b>${s.zh}</b><small>${s.en}</small></a></li>`).join('')}</ol>
      ${levels.map(l => `<span class="lv" data-l="${l}">${LEVELS[l]}</span>`).join('')}</div>`;
    return waveRoute(main.querySelector('.wave'), r.skills);
  }

  const nextLinks = s => {
    const i = s.route.skills.findIndex(x => x.id === s.id), p = s.route.skills[i - 1], n = s.route.skills[i + 1];
    return `<nav class="next" aria-label="前後技巧">${p ? `<a href="#${p.id}">上一個：${p.zh}</a>` : '<span></span>'}${n ? `<a href="#${n.id}">下一個：${n.zh}</a>` : ''}</nav>`;
  };

  // YouTube 只在正式網站內嵌；預覽環境不允許外部影片，改用連結。
  const canEmbed = /(^|\.)github\.io$|^localhost$/.test(location.hostname);
  const video = v => {
    const id = encodeURIComponent(v.youtubeId);
    return `<li>${canEmbed ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(v.title)}" loading="lazy" allowfullscreen></iframe>` : ''}
      <a href="https://www.youtube.com/watch?v=${id}">${canEmbed ? '' : svg(icon.play)}${esc(v.title)}</a><small>${esc(v.author)}</small></li>`;
  };
  const list = (a, f = x => `<li>${esc(x)}</li>`) => `<ul>${a.map(f).join('')}</ul>`;

  const icon = {
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M7 4h4v16H7zM14 4h4v16h-4z" fill="currentColor"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>', fwd: '<path d="M9 5l7 7-7 7"/>',
  };
  const svg = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const long = c => `<div class="more"><details><summary>完整文字說明</summary><p>${esc(c.summary)}</p><p>${esc(c.waveConditions)}</p>
        <h3>步驟</h3><ol>${c.steps.map(x => `<li><b>${esc(x.title)}</b>${esc(x.text)}</li>`).join('')}</ol>
        <h3>常見錯誤</h3>${list(c.mistakes, m => `<li><b>${esc(m.problem)}</b>${esc(m.fix)}</li>`)}<h3>陸上和下水練習</h3>${list(c.landDrills)}<h3>學會的標準</h3>${list(c.mastered)}</details>
        <details><summary>說法不同的地方</summary>${list(c.differences || [], d => `<li><b>${esc(d.topic)}</b>${esc(d.text)}</li>`)}</details>
        <details><summary>出處</summary>${list(c.sources, x => `<li><a href="${/^https:/.test(x.url) ? esc(x.url) : '#'}">${esc(x.title)}</a></li>`)}</details></div>`;

  function skill(s, c) {
    const m = MOVES[s.id], G = GUIDE[s.id], STOPS = m.stops, at = s.route.skills.findIndex(x => x.id === s.id);
    const v = c?.visual || { steps: G.steps, mistakes: G.mistakes.map(([k, a, b]) => [`${s.id}:${k}`, a, b]), drills: G.drills.map(d => [d, ...DRILLS[d]]), mastered: G.master.map(t => ['ok', t]) };
    const pre = c?.visual ? s.route.skills.slice(1, 4) : at ? [s.route.skills[at - 1]] : s.route.id === 'basics' ? [] : ROUTES[0].skills.slice(-1);
    const short = c?.short || G.short, videos = c?.videos || [], can3d = !m.draw;
    const clip = ([id, a, b], both) => `<li><button type="button" class="clip" aria-label="${esc(both ? `錯誤：${a}。正確：${b}` : `${a}，${b}`)}。點一下暫停或繼續">
      <canvas data-clip="${id}"></canvas>${both ? `<span class="bad">${esc(a)}</span><span class="good">${esc(b)}</span>` : `<span><b>${esc(a)}</b>${esc(b)}</span>`}</button></li>`;
    const radio = (name, items) => `<fieldset class="pick" aria-label="視角">${items.map(([id, t], i) => `<label><input type="radio" name="${name}" id="${name}-${id}" value="${id}"${i ? '' : ' checked'}>${t}</label>`).join('')}</fieldset>`;
    main.innerHTML = `<div class="skill-head"><div><a class="back" href="#${s.route.id}">${s.route.name}，${LEVELS[s.level]}</a><h1>${s.zh}<span lang="en">${s.en}</span></h1></div>
        <div><p class="lead">${esc(short)}</p>${G?.warn ? `<p class="warn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="#f2c14e" stroke="#0b3c49" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.500v5.500M12 17.500v.5" stroke="#0b3c49" stroke-width="2.200" stroke-linecap="round"/></svg>${G.warn}</p>` : ''}${pre.length ? `<p class="pre">${c?.visual ? '先學會' : '上一課'}${pre.map(x => `<a href="#${x.id}">${GLYPH(x.id)}${x.zh}</a>`).join('')}</p>` : ''}</div></div>
      <div class="stage"><canvas id="film" role="img" aria-label="${s.zh}的動作示意"></canvas>
        <div class="cue" aria-live="polite"><b></b><span></span></div>
        <figure class="press"${can3d ? '' : ' hidden'}><svg viewBox="0 0 70 170" aria-hidden="true"><path d="M20 166h30C68 110 66 50 35 4 4 50 2 110 20 166Z" fill="#f6fafa" stroke="#1f7a8c" stroke-width="2"/><path d="M35 12v150" stroke="#1f7a8c"/><g fill="#f2c14e" stroke="#0b3c49" stroke-width="1.5"><circle class="pf" cx="35" cy="62"/><circle class="pb" cx="35" cy="130"/></g><g fill="#0b3c49"><path d="M24 58q0-5 6-5 5 0 9 3h9q4 1 4 5t-4 5H30q-6-1-6-8Z"/><path d="M24 128q0-5 6-5 5 0 9 3h9q4 1 4 5t-4 5H30q-6-1-6-8Z"/></g></svg><figcaption>腳的壓力<span class="which"></span></figcaption></figure></div>
      <div class="ctrl"><button class="play" type="button"></button><button class="prev" type="button" aria-label="上一步">${svg(icon.prev)}</button><button class="fwd" type="button" aria-label="下一步">${svg(icon.fwd)}</button>
        <input type="range" id="time" min="0" max="1000" aria-label="動畫進度"><button class="slow" type="button" aria-pressed="false">慢動作</button>
        ${can3d ? radio('view', [['beach', m.sea ? '側面' : '沙灘'], ['front', '前方'], ['top', '上方']]) : ''}<fieldset class="pick" aria-label="站姿">${Stance.radios('foot', (k, n) => n[0])}</fieldset></div>
      <ol class="strip" style="--n:${v.steps.length}">${v.steps.map(([a, b]) => `<li><button type="button"><canvas></canvas><b>${esc(a)}</b></button></li>`).join('')}</ol>
      ${v.waves ? `<section class="band"><h2>選對浪</h2><ul class="clips">${v.waves.map(w => clip(w)).join('')}</ul></section>` : ''}
      <section class="band tone"><h2>常見錯誤</h2><ul class="clips">${v.mistakes.map(m => clip(m, true)).join('')}</ul></section>
      ${v.drills.length ? `<section class="band"><h2>陸上練習</h2><ul class="clips">${v.drills.map(d => clip(d)).join('')}</ul></section>` : ''}
      <section class="band tone"><h2>這樣就算學會</h2><ul class="master" style="--n:${v.mastered.length}">${v.mastered.map(([k, t]) => `<li><svg viewBox="0 0 120 80" aria-hidden="true">${MASTER[k]}</svg>${esc(t)}</li>`).join('')}</ul></section>
      ${videos.length ? `<section class="band"><h2>看真人示範</h2><ul class="videos">${videos.map(video).join('')}</ul></section>` : ''}
      ${c ? long(c) : '<p class="draft">這一頁的短文字還沒有對照來源，影片和出處整理中。</p>'}${nextLinks(s)}`;

    const $ = q => main.querySelector(q), film = $('#film'), range = $('#time'), thumbs = [...main.querySelectorAll('.strip button')], N = STOPS.length;
    const VIEWS = { ...Scene.VIEWS, ...(m.sea ? { beach: m.view, front: { yaw: 1.15, el: .3 }, top: { yaw: .2, el: 1.0 } } : {}) }, len = m.draw ? 12 : m.sea ? 8 : s.route.id === 'longboard' ? 9 : 6.5, st = { t: STOPS[Math.floor(STOPS.length / 2)], time: 0, playing: false, slow: false, mirror: Stance.regular, goal: null, cur: -1 };
    let cam = { ...VIEWS.beach }, camTo = VIEWS.beach, last = 0, raf = 0, seen = true;
    const frame = () => {
      const small = film.clientWidth < 700, r = paintMove(film, s.id, { t: Math.min(1, st.t), time: st.time, view: cam, mirror: st.mirror, labels: true, follow: small ? Math.max(.85, m.follow || 0) : m.follow ?? .3, zoom: (m.sea ? small ? .82 : 1 : small ? 1.5 : .94) * (m.zoom || 1) });
      if (!r) return;
      const cur = STOPS.reduce((b, x, i) => st.t >= (i ? (STOPS[i - 1] + x) / 2 : 0) ? i : b, 0);
      if (cur !== st.cur) {
        st.cur = cur; $('.cue b').textContent = v.steps[cur][0]; $('.cue span').textContent = v.steps[cur][1];
        thumbs.forEach((b, i) => i === cur ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); range.setAttribute('aria-valuetext', v.steps[cur][0]);
      }
      range.value = st.t * 1000; if (r.q) { $('.press').style.opacity = r.q.lay > .4 || r.q.air > .15 ? 0 : 1; $('.pf').setAttribute('r', 8 + 26 * (1 - r.q.back)); $('.pb').setAttribute('r', 8 + 26 * r.q.back); }
    };
    const button = () => { $('.play').innerHTML = svg(st.playing ? icon.pause : icon.play) + (st.playing ? '暫停' : '播放'); };
    // 播放、切換步驟、轉換視角時才更新；停下來後畫面靜止
    const tick = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; let busy = st.playing;
      if (st.playing) { st.t += dt / (len * (st.slow ? 2.5 : 1)); st.time += dt * (st.slow ? .4 : 1); if (st.t >= 1.04) st.t = 0; }
      if (st.goal !== null) { const d = st.goal - st.t; st.t += Math.sign(d) * Math.min(Math.abs(d), dt * 1.45 / len); st.time += dt; busy = true; if (Math.abs(st.goal - st.t) < 1e-4) st.goal = null; }
      const dy = camTo.yaw - cam.yaw, de = camTo.el - cam.el;
      if (Math.abs(dy) + Math.abs(de) > .002) { const k = calm.matches ? 1 : 1 - Math.exp(-dt * 6); cam = { yaw: cam.yaw + dy * k, el: cam.el + de * k }; busy = true; }
      if (seen) frame();
      raf = busy ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const goTo = i => { st.playing = false; button(); const g = STOPS[Math.max(0, Math.min(N - 1, i))]; if (calm.matches) { st.t = g; st.goal = null; } else st.goal = g; run(); };
    $('.play').onclick = () => { st.playing = !st.playing; st.goal = null; if (st.playing && !st.started) { st.t = 0; st.started = true; } button(); run(); };
    $('.prev').onclick = () => goTo(st.cur - 1); $('.fwd').onclick = () => goTo(st.cur + 1);
    $('.slow').onclick = e => { st.slow = !st.slow; e.target.setAttribute('aria-pressed', st.slow); };
    range.oninput = () => { st.started = true; st.playing = false; st.goal = null; st.t = range.value / 1000; button(); run(); };
    const strip = () => thumbs.forEach((b, i) => paintMove(b.querySelector('canvas'), s.id, { t: STOPS[i], time: 3, mirror: st.mirror, follow: 1, zoom: (m.sea ? 1.05 : 1.6) * (m.zoom || 1) * (m.board === 'long' && !m.sea ? .85 : 1), ahead: false }));
    thumbs.forEach((b, i) => b.onclick = () => { st.started = true; goTo(i); if (innerWidth < 900) $('.stage').scrollIntoView({ block: 'start' }); });
    main.querySelectorAll('[name=view]').forEach(r => r.onchange = () => { camTo = VIEWS[r.value]; run(); });
    const turn = () => { st.mirror = Stance.regular; $('.stage').classList.toggle('flip', !st.mirror && !m.draw); $('.which').textContent = `前${Stance.side(true)}腳、後${Stance.side(false)}腳`; };
    const off = Stance.onChange(() => { turn(); strip(); run(); }); turn();
    const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(film);
    const ro = new ResizeObserver(() => { frame(); strip(); }); ro.observe(film);
    document.fonts?.ready.then(() => film.isConnected && frame());
    const stopClips = playClips(main, calm.matches); button();
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); off(); stopClips(); };
  }

  async function go(first) {
    const id = location.hash.slice(1), me = ++visit, r = ROUTES.find(x => x.id === id), s = all.find(x => x.id === id);
    if (id === 'main') return main.focus();
    let content;
    if (s && CONTENT.has(id)) try { content = await (await fetch(`content/${id}.json`)).json(); } catch { /* 沒有詳細內容也能看動畫 */ }
    if (me !== visit) return;
    cleanup();
    cleanup = s ? skill(s, content) : r ? route(r) : home();
    document.title = s ? `${s.zh}｜Surfing like pro` : r ? `${r.name}｜Surfing like pro` : 'Surfing like pro';
    nav.querySelectorAll('a').forEach(a => a.hash === `#${(s?.route || r)?.id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    Stance.sync();
    if (first !== true) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  }
  addEventListener('hashchange', go);
  go(true);
}
