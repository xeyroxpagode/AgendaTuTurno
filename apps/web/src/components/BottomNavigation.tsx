"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, type CSSProperties, type ReactNode } from "react";

export type NavigationItem = {
  href: string;
  label: string;
  icon: ReactNode;
  action?: boolean;
};

export function BottomNavigation({ items, active, label, restoreHref }: {
  items: NavigationItem[];
  active: string | undefined;
  label: string;
  restoreHref?: (href: string) => string;
}) {
  const router = useRouter();
  const [target, select] = useOptimistic(active, (_current, next: string) => next);
  const index = items.findIndex((item) => !item.action && item.href === target);

  return (
    <nav className="bottom-navigation" aria-label={label}
      style={{ "--nav-count": items.length, "--nav-index": Math.max(index, 0) } as CSSProperties}>
      <div className="bottom-navigation-track">
        <span className="bottom-navigation-indicator" data-visible={index >= 0} aria-hidden="true" />
        <span className="bottom-navigation-color-layer" data-visible={index >= 0} aria-hidden="true"
          style={{
            "--clip-start": `calc(${(100 / items.length) * Math.max(index, 0)}% + var(--nav-drag, 0px))`,
            "--clip-end": `calc(${100 - (100 / items.length) * (Math.max(index, 0) + 1)}% - var(--nav-drag, 0px))`,
          } as CSSProperties}>
          {items.map((item) => (
            <span key={`tint-${item.label}`} className={item.action ? "bottom-navigation-color-cell bottom-navigation-color-action" : "bottom-navigation-color-cell"}>
              {item.icon}<span>{item.label}</span>
            </span>
          ))}
        </span>
        {items.map((item) => (
           <Link key={item.label} href={item.href} prefetch={false} data-nav-href={item.href} aria-label={item.label}
            className={item.action ? "bottom-navigation-action" : undefined}
             data-selected={target === item.href}
              aria-current={target === item.href ? "page" : undefined}
            onNavigate={(event) => {
              if (item.action) return;
              event.preventDefault();
              if (item.href === target) return;
              startTransition(() => {
                select(item.href);
                 router.replace(restoreHref?.(item.href) ?? item.href, { scroll: !restoreHref });
              });
            }}>
            {item.icon}<span>{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
