"use client";

// Particle text: the words are drawn as a few thousand glittering dots that drift into place and scatter away
// from the mouse (or finger), then settle back. Pauses when off screen; reduced motion shows the dots still.
import Link from "next/link";
import { useEffect, useRef } from "react";

const COLOURS = ["#f6d7a7", "#f2b8c6", "#ffffff", "#e7c27d", "#c9b6f2"];

export function ParticleText({ text, ctaHref = "/shop/new-arrivals" }: { text: string; ctaHref?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    let pts: { x: number; y: number; hx: number; hy: number; vx: number; vy: number; c: string; r: number }[] = [];
    const mouse = { x: -9999, y: -9999 };
    let w = 0;
    let h = 0;

    const build = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth;
      h = c.clientHeight;
      if (!w || !h) return; // not laid out yet (or leaving the page)
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Draw the words once, off screen, and keep a dot wherever there's ink.
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d")!;
      const words = text.split(/\s+/).filter(Boolean);
      const lines = w < 640 && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [text];
      // The shop's own heading font (loaded by next/font), bold so the letters hold plenty of dots.
      const family = getComputedStyle(document.querySelector("h2") ?? document.body).fontFamily || "Georgia, serif";
      const font = (px: number) => `700 ${px}px ${family}`;
      let size = Math.min(h / (lines.length * 1.1), 240);
      o.font = font(size);
      const widest = Math.max(...lines.map((l) => o.measureText(l).width));
      if (widest > w * 0.92) size *= (w * 0.92) / widest;
      o.font = font(size);
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillStyle = "#fff";
      lines.forEach((l, i) => o.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05));
      const data = o.getImageData(0, 0, w, h).data;
      const gap = w < 640 ? 3 : 4;
      const next: typeof pts = [];
      for (let y = 0; y < h; y += gap)
        for (let x = 0; x < w; x += gap)
          if (data[(y * w + x) * 4 + 3] > 128)
            next.push({ x: still ? x : Math.random() * w, y: still ? y : Math.random() * h, hx: x, hy: y, vx: 0, vy: 0, c: COLOURS[next.length % COLOURS.length], r: Math.random() * 1.1 + 1.5 });
      // Keep it smooth on phones: at most 9000 dots, spread evenly over the letters.
      const keep = Math.ceil(next.length / 9000);
      pts = next.filter((_, i) => i % keep === 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter"; // overlapping dots glow
      for (const p of pts) {
        if (!still) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 8000) {
            const f = (8000 - d2) / 8000;
            p.vx += (dx / Math.sqrt(d2 + 1)) * f * 4;
            p.vy += (dy / Math.sqrt(d2 + 1)) * f * 4;
          }
          p.vx += (p.hx - p.x) * 0.045;
          p.vy += (p.hy - p.y) * 0.045;
          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;
        }
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.r, p.r);
      }
      if (!still && visible) raf = requestAnimationFrame(draw);
    };

    build();
    draw();
    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => ((mouse.x = -9999), (mouse.y = -9999));
    const io = new IntersectionObserver(([en]) => {
      const was = visible;
      visible = en.isIntersecting;
      if (visible && !was && !still) raf = requestAnimationFrame(draw);
    });
    io.observe(c);
    const ro = new ResizeObserver(() => {
      build();
      if (still) draw();
    });
    ro.observe(c);
    c.addEventListener("pointermove", onMove);
    c.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      c.removeEventListener("pointermove", onMove);
      c.removeEventListener("pointerleave", onLeave);
    };
  }, [text]);

  return (
    <section className="fx-particles" aria-label={text}>
      <canvas ref={canvas} aria-hidden />
      <div className="fx-particles-foot">
        <span>Move your mouse through the stardust</span>
        <Link href={ctaHref} className="btn btn-glass btn-sm">Shop new in</Link>
      </div>
    </section>
  );
}
