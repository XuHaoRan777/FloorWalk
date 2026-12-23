import { useEffect, useRef } from 'react';
import { ChevronUp, LogOut, Settings2, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * C01 侧栏账户菜单 + C24 头像。
 * 结构保持原生 details/summary（D-14）；Esc 与点外部关闭后焦点都回 summary（AC-11）。
 */
export function SidebarAccountMenu({
  displayName,
  roleText,
  avatarUrl,
  onProfile,
  onLogout,
  defaultOpen = false,
  summaryClassName,
}: {
  displayName: string;
  roleText: string;
  avatarUrl?: string | null;
  onProfile: () => void;
  onLogout: () => void;
  defaultOpen?: boolean;
  summaryClassName?: string;
}) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const menu = menuRef.current;
      if (
        menu?.open &&
        event.target instanceof Node &&
        !menu.contains(event.target)
      ) {
        menu.open = false;
        // pointerdown 之后浏览器还会执行 mousedown 的默认聚焦，会把焦点抢走；
        // 等这一帧结束再还焦点，并且不滚动页面。
        // 点在别的可聚焦控件上时不抢焦点，否则那个控件触发的浮层关闭后会还错地方。
        const target = event.target;
        const landedOnControl =
          target instanceof Element &&
          Boolean(
            target.closest(
              'a, button, input, textarea, select, summary, [tabindex]:not([tabindex="-1"])',
            ),
          );
        if (landedOnControl) return;
        const trigger = menu.querySelector('summary');
        requestAnimationFrame(() => trigger?.focus({ preventScroll: true }));
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      const menu = menuRef.current;
      if (event.key === 'Escape' && menu?.open) {
        menu.open = false;
        menu.querySelector('summary')?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);
  return (
    <details
      ref={menuRef}
      className="fw-sidebar-user"
      open={defaultOpen || undefined}
    >
      <summary
        aria-label={`账户菜单，${displayName}`}
        title={displayName}
        className={cn(summaryClassName)}
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt="" />
        ) : (
          <span className="fw-sidebar-user__avatar">
            <UserRound aria-hidden="true" />
          </span>
        )}
        <span className="fw-sidebar-user__identity">
          <strong>{displayName}</strong>
          <small>{roleText}</small>
        </span>
        <ChevronUp aria-hidden="true" />
      </summary>
      <div className="fw-sidebar-user__menu">
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.closest('details')?.removeAttribute('open');
            onProfile();
          }}
        >
          <Settings2 aria-hidden="true" />
          账户设置
        </button>
        <button type="button" onClick={onLogout}>
          <LogOut aria-hidden="true" />
          退出登录
        </button>
      </div>
    </details>
  );
}
