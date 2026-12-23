import { useEffect, useRef } from 'react';

/** 落地页进场：只给初始位于首屏以下的 [data-reveal] 加 is-pending（隐藏），进入视口时换成 is-in，只播一次。
 *  首屏内容不经脚本、始终可见；脚本没跑、观察器回调被节流或减少动效时内容照常可见。 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const targets = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove('is-pending');
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      },
      // 观察区域向上无限延伸：锚点跳转或快速滚动越过的元素也算进入，不会一直隐藏。
      { rootMargin: '100000px 0px -8% 0px', threshold: 0.12 },
    );
    targets.forEach((target) => {
      const siblings = target.parentElement
        ? [...target.parentElement.children].filter((child) =>
            child.hasAttribute('data-reveal'),
          )
        : [];
      const order = Math.max(0, siblings.indexOf(target));
      target.style.setProperty(
        '--fw-reveal-delay',
        `${Math.min(order, 4) * 70}ms`,
      );
      if (target.getBoundingClientRect().top < window.innerHeight) return;
      target.classList.add('is-pending');
      observer.observe(target);
    });
    return () => observer.disconnect();
  }, []);
  return ref;
}
