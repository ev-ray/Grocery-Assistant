"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Refrigerator, ShoppingBasket, UtensilsCrossed } from "lucide-react";

const TABS = [
  { href: "/", label: "Menu", Icon: UtensilsCrossed },
  { href: "/week", label: "This Week", Icon: CalendarDays },
  { href: "/groceries", label: "Groceries", Icon: ShoppingBasket },
  { href: "/kitchen", label: "Kitchen", Icon: Refrigerator },
] as const;

export function TabBar({ groceryBadge, active }: { groceryBadge?: number; active?: string }) {
  const pathname = usePathname();
  const current =
    active ??
    (TABS.find((t) => t.href !== "/" && pathname.startsWith(t.href))?.href ??
      (pathname === "/" || pathname.startsWith("/recipes") ? "/" : ""));

  return (
    <nav className="tabbar" aria-label="Main">
      <div className="tabbar-inner">
        {TABS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="tab" aria-current={current === href ? "page" : undefined}>
            <Icon size={24} strokeWidth={current === href ? 2.1 : 1.7} aria-hidden />
            {label}
            {href === "/groceries" && groceryBadge ? <span className="tab-badge num">{groceryBadge}</span> : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}
