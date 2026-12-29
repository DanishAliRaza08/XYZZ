"use client";

// Page-wide effects that decorate what's already on the page:
//   • Sunset scroll — the homepage banner (.hero) warms to dusk as it scrolls away (sets --sun 0…1 on it)
//   • Ink reveal — [data-ink] pictures appear with spreading ink when they scroll into view
//   • Pond ripple — the SVG water filter used by pictures that ripple when pointed at (CSS: .fx-ripple)
import { useEffect } from "react";

export function Ambient({ sunset, ink, ripple }: { sunset: boolean; ink: boolean; ripple: boolean }) {
  useEffect(() => {
    if (!sunset) return;
    const hero = document.querySelector<HTMLElement>(".hero");
    if (!hero || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    hero.classList.add("fx-sunset");
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight * 0.9)));
      hero.style.setProperty("--sun", p.toFixed(3));
    };
    const onScroll = () => (raf ||= requestAnimationFrame(update));
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      hero.classList.remove("fx-sunset");
    };
  }, [sunset]);

  useEffect(() => {
    if (!ink || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    root.classList.add("fx-ink-ready");
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries)
          if (en.isIntersecting) {
            en.target.classList.add("ink-in");
            io.unobserve(en.target);
          }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const watch = () => document.querySelectorAll("[data-ink]:not(.ink-in)").forEach((el) => io.observe(el));
    watch();
    // Pictures added later (e.g. more products loaded) are watched too.
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      root.classList.remove("fx-ink-ready");
    };
  }, [ink]);

  if (!ripple) return null;
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <filter id="fx-ripple" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="3" result="noise">
          <animate attributeName="baseFrequency" dur="6s" values="0.012 0.03;0.018 0.045;0.012 0.03" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="14" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
