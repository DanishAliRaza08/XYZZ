"use client";

// Portal zoom: an arched window onto a picture that grows to fill the screen as you scroll through the section,
// then the words fade in. Reduced motion shows the full picture straight away.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ShopImage } from "../ShopImage";

export function PortalZoom({ title, eyebrow, image, href, cta }: { title: string; eyebrow: string; image: string; href: string; cta: string }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const travel = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, travel)));
      el.style.setProperty("--p", p.toFixed(3));
    };
    const onScroll = () => (raf ||= requestAnimationFrame(update));
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section ref={box} className="fx-portal" aria-labelledby="portal-title">
      <div className="fx-portal-sticky">
        <div className="fx-portal-window">
          <ShopImage src={image} alt="" sizes="100vw" />
        </div>
        <div className="fx-portal-copy">
          <span className="eyebrow">{eyebrow}</span>
          <h2 id="portal-title">{title}</h2>
          <Link href={href} className="btn btn-glass">{cta}</Link>
        </div>
      </div>
    </section>
  );
}
