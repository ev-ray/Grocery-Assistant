"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

interface NavBarProps {
  title: string;
  /** Show the title large under the bar (top-level screens). Detail screens keep it inline. */
  large?: boolean;
  back?: { href: string; label: string };
  trailing?: ReactNode;
  /** Detail screens: scroll distance before the inline title shows. */
  revealAfter?: number;
  children?: ReactNode;
}

/**
 * iOS-style navigation bar. On top-level screens the large title scrolls away
 * and the inline title fades into the bar, which picks up a material background.
 */
export function NavBar({ title, large = false, back, trailing, revealAfter = 80, children }: NavBarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // The inline title appears once the on-page title has scrolled under the bar.
    const threshold = large ? 44 : revealAfter;
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [large, revealAfter]);

  return (
    <>
      <header className={`navbar${scrolled ? " scrolled" : ""}`}>
        <div className="navbar-row">
          <div className="navbar-leading">
            {back && (
              <Link href={back.href} className="nav-button back">
                <ChevronLeft size={28} strokeWidth={2.2} aria-hidden />
                {back.label}
              </Link>
            )}
          </div>
          <div className="navbar-title" aria-hidden={!scrolled}>
            {title}
          </div>
          <div className="navbar-trailing">{trailing}</div>
        </div>
      </header>
      {large && (
        <h1 className="large-title t-large-title">
          {title}
        </h1>
      )}
      {children}
    </>
  );
}
