/**
 * Radix 弹层用 Portal 挂到 body，会逃出 .fw-web-next 作用域，
 * 密度与字体回落成旧 Web 取值。把作用域类补到 Portal 包裹层上，
 * 页内没有作用域时返回 undefined，其余页面不受影响。
 */
export function overlayScopeClass() {
  if (typeof document === 'undefined') return undefined;
  return document.querySelector('.fw-web-next') ? 'fw-web-next' : undefined;
}
