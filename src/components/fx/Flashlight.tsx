"use client";

// Flashlight ("After dark"): a dark section where a soft spotlight follows the mouse or finger, lighting up the
// picture underneath. Without a pointer it drifts slowly by itself.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ShopImage } from "../ShopImage";

export function Flashlight({ title, text, image, href, cta }: { title: string; text: string; image: string; href: string; cta: string }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    const set = (x: number, y: number) => {
      el.style.setProperty("--fx", `${x}px`);
      el.style.setProperty("--fy", `${y}px`);
    };
    const r0 = el.getBoundingClientRect();
    set(r0.width * 0.62, r0.height * 0.45);
    // Gentle drift until someone moves a pointer over it.
    const drift = (t: number) => {
      if (Date.now() - last > 2500) {
        const r = el.getBoundingClientRect();
        set(r.width * (0.5 + 0.28 * Math.sin(t / 2100)), r.height * (0.48 + 0.22 * Math.sin(t / 1500)));
      }
      raf = requestAnimationFrame(drift);
    };
    if (!still) raf = requestAnimationFrame(drift);
    const onMove = (e: PointerEvent) => {
      last = Date.now();
      const r = el.getBoundingClientRect();
      set(e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <section ref={box} className="fx-flashlight" aria-labelledby="after-dark-title">
      <div className="fx-flashlight-media" aria-hidden>
        <ShopImage src={image} alt="" sizes="100vw" />
      </div>
      <div className="fx-flashlight-copy container">
        <span className="eyebrow">Turn the lights down</span>
        <h2 id="after-dark-title">{title}</h2>
        <p>{text}</p>
        <Link href={href} className="btn btn-glass">{cta}</Link>
      </div>
    </section>
  );
}
