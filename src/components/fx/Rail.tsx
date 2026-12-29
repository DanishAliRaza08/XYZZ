"use client";

// "The Rail" (homepage): products hang on a clothes rail and swing when pointed at. Clicking one lifts it off the
// rail into focus — the page behind blurs, its colour tags hang beside it (choosing one dyes the garment in the new
// colour), with sizes, Add to bag, ←/→ for the next piece and Esc / Close to put it back.
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { parseImage } from "@/lib/image-focus";
import { confettiFromElement, flyToBag } from "../celebrate";
import { useStore } from "../StoreProvider";

export type RailItem = {
  slug: string;
  name: string;
  price: string;
  was: string | null;
  colours: { name: string; hex: string; image: string | null }[];
  variants: { id: string; size: string; colour: string; stock: number }[];
};

const src = (url: string | null) => (url ? parseImage(url).src : null);
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** The hook and shoulders of a hanger. */
function Hanger() {
  return (
    <svg className="rail-hanger" viewBox="0 0 120 56" aria-hidden>
      <path d="M60 16 C60 6 72 6 72 14 C72 20 64 22 60 26 L8 50 C2 53 4 56 10 56 L110 56 C116 56 118 53 112 50 L60 26" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Garment({ url, alt, sizes, priority }: { url: string | null; alt: string; sizes: string; priority?: boolean }) {
  const s = src(url);
  return s ? <Image src={s} alt={alt} fill sizes={sizes} priority={priority} style={{ objectFit: "contain" }} /> : <span className="rail-noimg" aria-hidden />;
}

export function Rail({ title, items, fly }: { title: string; items: RailItem[]; fly: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const from = useRef<DOMRect | null>(null);
  if (!items.length) return null;
  return (
    <section className="rail-section" aria-labelledby="rail-title">
      <div className="container rail-head">
        <span className="eyebrow">New on the rail</span>
        <h2 id="rail-title" className="rail-title">{title}</h2>
        <p className="muted">Point at a piece to see it swing — tap it to take it off the rail.</p>
      </div>
      <div className="rail-wrap">
        <div className="rail-bar" aria-hidden />
        <ul className="rail-items">
          {items.map((it, i) => (
            <li key={it.slug} style={{ "--i": i } as React.CSSProperties}>
              <button
                type="button"
                className="rail-item"
                aria-label={`${it.name}, ${it.price} — see details`}
                onClick={(e) => {
                  from.current = (e.currentTarget.querySelector(".rail-garment") ?? e.currentTarget).getBoundingClientRect();
                  setOpen(i);
                }}
              >
                <span className="rail-swing">
                  <Hanger />
                  <span className="rail-garment">
                    <Garment url={it.colours[0]?.image ?? null} alt="" sizes="(max-width: 700px) 42vw, 200px" priority={i < 4} />
                  </span>
                </span>
                <span className="rail-label">
                  {it.name}
                  <b>{it.price}</b>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open != null && (
        <RailFocus
          key={open}
          items={items}
          index={open}
          from={from.current}
          fly={fly}
          onIndex={(i) => {
            from.current = null;
            setOpen(i);
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

function RailFocus({ items, index, from, fly, onIndex, onClose }: { items: RailItem[]; index: number; from: DOMRect | null; fly: boolean; onIndex: (i: number) => void; onClose: () => void }) {
  const it = items[index];
  const { addToBag } = useStore();
  const [colour, setColour] = useState(it.colours.find((c) => it.variants.some((v) => v.colour === c.name && v.stock > 0))?.name ?? it.colours[0]?.name ?? "");
  const [dye, setDye] = useState<{ image: string | null; key: number } | null>(null);
  const [shown, setShown] = useState(() => it.colours.find((c) => c.name === colour)?.image ?? it.colours[0]?.image ?? null);
  const [size, setSize] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "added">("idle");
  const [error, setError] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const sizes = [...new Set(it.variants.filter((v) => v.colour === colour).map((v) => v.size))];
  const variant = it.variants.find((v) => v.colour === colour && v.size === size) ?? null;

  // Lift the garment from where it hung on the rail to the middle of the screen.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el || !from || reduced()) return;
    const to = el.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s = Math.max(0.2, from.width / to.width);
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, [from]);

  const step = useCallback((by: number) => onIndex((index + by + items.length) % items.length), [index, items.length, onIndex]);
  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, step]);

  const pick = (name: string) => {
    if (name === colour) return;
    const next = it.colours.find((c) => c.name === name)?.image ?? shown;
    setColour(name);
    setSize(null);
    setState("idle");
    if (reduced()) setShown(next);
    else setDye({ image: next, key: Date.now() }); // the new colour drips down over the old one
  };

  const add = async () => {
    setError(null);
    if (!variant) return setError("Choose a size first.");
    setState("busy");
    const res = await fetch(`/api/stock?variantId=${encodeURIComponent(variant.id)}`, { cache: "no-store" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data || data.stock < 1) {
      setState("idle");
      return setError(data && data.stock < 1 ? "Sorry, this size has just sold out." : "Couldn't check stock — please try again.");
    }
    addToBag(variant.id, 1);
    setState("added");
    if (fly) flyToBag(stage.current?.querySelector("img") ?? stage.current);
    else confettiFromElement(stage.current);
  };

  return createPortal(
    <div className="rail-focus" role="dialog" aria-modal="true" aria-label={it.name} onClick={onClose}>
      <div className="rail-focus-inner" onClick={(e) => e.stopPropagation()}>
        <button ref={closeBtn} type="button" className="rail-close" onClick={onClose}>Close ✕</button>
        {items.length > 1 && (
          <>
            <button type="button" className="rail-arrow prev" onClick={() => step(-1)} aria-label="Previous piece">←</button>
            <button type="button" className="rail-arrow next" onClick={() => step(1)} aria-label="Next piece">→</button>
          </>
        )}
        <div className="rail-stage" ref={stage} key={it.slug}>
          <Hanger />
          <div className="rail-stage-garment">
            <Garment url={shown} alt={`${it.name}${colour ? ` in ${colour}` : ""}`} sizes="(max-width: 700px) 80vw, 460px" priority />
            {dye && (
              <div className="rail-dye" key={dye.key} onAnimationEnd={() => { setShown(dye.image); setDye(null); }}>
                <Garment url={dye.image} alt="" sizes="(max-width: 700px) 80vw, 460px" priority />
              </div>
            )}
          </div>
          {it.colours.length > 1 && (
            <div className="rail-tags" role="group" aria-label="Colour">
              {it.colours.map((c, i) => (
                <button
                  key={c.name}
                  type="button"
                  className={`rail-tag${c.name === colour ? " selected" : ""}`}
                  style={{ "--tag": c.hex, "--d": `${i * 70}ms` } as React.CSSProperties}
                  aria-pressed={c.name === colour}
                  onClick={() => pick(c.name)}
                >
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="rail-info">
          <span className="eyebrow">{index + 1} / {items.length}</span>
          <h3>{it.name}</h3>
          <p className="price">
            <span className={it.was ? "now-sale" : undefined}>{it.price}</span>
            {it.was && <span className="was">{it.was}</span>}
          </p>
          {colour && <p className="small muted" style={{ margin: 0 }}>Colour: <strong style={{ color: "var(--text)" }}>{colour}</strong></p>}
          <div className="size-options" role="group" aria-label="Size">
            {sizes.map((s) => {
              const v = it.variants.find((x) => x.colour === colour && x.size === s);
              return (
                <button key={s} type="button" className="size-btn" aria-pressed={s === size} disabled={!v || v.stock <= 0} onClick={() => { setSize(s); setState("idle"); }}>
                  {s}
                </button>
              );
            })}
          </div>
          {error && <p className="field-error" role="alert" style={{ margin: 0 }}>{error}</p>}
          {state === "added" ? (
            <div className="row" style={{ gap: 8 }}>
              <span role="status" style={{ color: "var(--success)", fontWeight: 600 }}>Added to your bag ✓</span>
              <Link href="/checkout" className="btn btn-accent btn-sm">Checkout</Link>
              <Link href="/bag" className="btn btn-outline btn-sm">View bag</Link>
            </div>
          ) : (
            <button type="button" className="btn btn-accent" onClick={add} disabled={state === "busy" || !sizes.length}>
              {state === "busy" ? "Adding…" : !size ? "Choose a size" : "Add to bag"}
            </button>
          )}
          <Link href={`/product/${it.slug}${colour ? `?colour=${encodeURIComponent(colour)}` : ""}`} className="small" style={{ textDecoration: "underline" }}>
            Full details, photos &amp; size guide
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
