// 来源：F:\project\workflow\tool\visual-check.md「三 实现页」，逐字复制。
// 在浏览器页面里执行，返回 JSON；每个视口宽度跑一次。CFG 由调用方注入。
(() => {
  const CFG = {
    headingFont: null,        // 标题该用的字体，如 /WenKai|文楷/i；不查写 null
    headingMinWeight: 600,    // 标题渲染出来的最小字重
    minTouch: 0,              // 触控目标下限：移动端写 44，桌面写 0 不查
    palette: null,            // 允许的颜色（'#RRGGBB' 数组，从样式变量文件生成）；不查写 null
    max: 8,
  };
  const out = { hScroll: null, cutText: [], overlap: [], thinHeading: [], fontNotLoaded: [], smallTouch: [], offPalette: [] };
  const add = (k, s) => { out[k + 'Count'] = (out[k + 'Count'] || 0) + 1; if (out[k].length < CFG.max) out[k].push(s); };
  const label = el => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 14);
  const hex = c => { const m = c.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/); if (!m || m[4] === '0') return null; return '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  // 元素真正露出来的矩形：被 overflow 不是 visible 的祖先裁掉的部分不算
  const seen = el => {
    const r = el.getBoundingClientRect();
    let box = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect();
      box = { l: Math.max(box.l, q.left), t: Math.max(box.t, q.top), r: Math.min(box.r, q.right), b: Math.min(box.b, q.bottom) };
    }
    return box.r - box.l > 1 && box.b - box.t > 1 ? box : null;
  };
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) out.hScroll = `页面横向滚动 ${doc.scrollWidth - doc.clientWidth}px`;
  const leaves = [];
  for (const el of document.body.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue;
    const box = seen(el);
    if (!box) continue;
    if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
      leaves.push({ el, box });
      if (s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) add('cutText', `「${label(el)}」文字宽 ${el.scrollWidth} 框宽 ${el.clientWidth}`);
      if (CFG.palette) { const c = hex(s.color); if (c && !CFG.palette.includes(c)) add('offPalette', `文字「${label(el)}」${c}`); }
    }
    if (CFG.palette) { const b = hex(s.backgroundColor); if (b && !CFG.palette.includes(b)) add('offPalette', `底色「${label(el)}」${b}`); }
    if (/^H[1-3]$/.test(el.tagName) || el.getAttribute('role') === 'heading') {
      if (+s.fontWeight < CFG.headingMinWeight) add('thinHeading', `「${label(el)}」字重 ${s.fontWeight}`);
      if (CFG.headingFont && !CFG.headingFont.test(s.fontFamily)) add('fontNotLoaded', `「${label(el)}」用的是 ${s.fontFamily.slice(0, 40)}`);
      else if (CFG.headingFont && !document.fonts.check(`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`)) add('fontNotLoaded', `「${label(el)}」字重 ${s.fontWeight} 的字体文件没有加载`);
    }
    if (CFG.minTouch && el.matches('button, a, [role=button], [role=tab], input, select, textarea')) {
      const r = el.getBoundingClientRect();
      if (r.width < CFG.minTouch || r.height < CFG.minTouch) add('smallTouch', `「${label(el)}」${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  }
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
    const a = leaves[i], b = leaves[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const w = Math.min(a.box.r, b.box.r) - Math.max(a.box.l, b.box.l), h = Math.min(a.box.b, b.box.b) - Math.max(a.box.t, b.box.t);
    const small = Math.min((a.box.r - a.box.l) * (a.box.b - a.box.t), (b.box.r - b.box.l) * (b.box.b - b.box.t));
    if (w > 2 && h > 2 && w * h > 0.3 * small) add('overlap', `「${label(a.el)}」×「${label(b.el)}」`);
  }
  return { url: location.pathname, viewport: `${innerWidth}×${innerHeight}`, texts: leaves.length, ...out };
})()
