// 站姿：Regular 左腳前、Goofy 右腳前。全站共用一個選擇，記在訪客自己的瀏覽器。
const Stance = (() => {
  let foot = 'r'; const watch = new Set();
  try { if (localStorage.getItem('stance') === 'g') foot = 'g'; } catch { /* 不能儲存時用預設 */ }
  const NAMES = { r: ['Regular', '左腳前'], g: ['Goofy', '右腳前'] };
  const sync = () => { document.documentElement.dataset.foot = foot; document.querySelectorAll('[data-stance]').forEach(i => { i.checked = i.value === foot; }); };
  const radios = (name, text) => Object.keys(NAMES).map(k => `<label><input type="radio" name="${name}" id="${name}-${k}" value="${k}" data-stance${k === foot ? ' checked' : ''}>${text(k, NAMES[k])}</label>`).join('');
  document.addEventListener('change', e => { if (!e.target.matches('[data-stance]')) return; foot = e.target.value; try { localStorage.setItem('stance', foot); } catch { /* 只在這次瀏覽有效 */ } sync(); watch.forEach(f => f()); });
  return {
    radios, sync, get regular() { return foot === 'r'; },
    side: front => (front === (foot === 'r') ? '左' : '右'), // 前腳或後腳是哪一隻
    onChange: f => { watch.add(f); return () => watch.delete(f); },
  };
})();
