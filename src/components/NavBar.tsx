"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

interface NavBarProps {
  title: string;
  /** Top-level screens show the title large under the bar. */
  large?: boolean;
  /** Float over a full-bleed photo: glass buttons only, no bar background. */
  overlay?: boolean;
  back?: { href: string; label: string };
  trailing?: ReactNode;
  /** Scroll distance before the inline title shows. */
  revealAfter?: number;
}

/**
 * Transparent top bar. Once content scrolls under it, a soft blurred edge
 * fades in and the inline title appears. Buttons are round glass.
 */
export function NavBar({ title, large = false, overlay = false, back, trailing, revealAfter = 80 }: NavBarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const threshold = large ? 44 : revealAfter;
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [large, revealAfter]);

  return (
    <>
      <header className={`navbar${scrolled ? " scrolled" : ""}${overlay && !scrolled ? " overlay" : ""}`}>
        <div className="navbar-row">
          <div className="navbar-leading">
            {back && (
              <Link href={back.href} className="glass-circle glass" aria-label={`Back to ${back.label}`}>
                <ChevronLeft size={24} strokeWidth={2.3} aria-hidden style={{ marginLeft: -2 }} />
              </Link>
            )}
          </div>
          <div className="navbar-title" aria-hidden={!scrolled}>
            {title}
          </div>
          <div className="navbar-trailing">{trailing}</div>
        </div>
      </header>
      {large && <h1 className="large-title t-large-title">{title}</h1>}
    </>
  );
}
