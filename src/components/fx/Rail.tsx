// "The Rail" (homepage): products hang on a clothes rail and travel slowly along it, swaying on their hangers.
// Pointing at the rail stops it and swings the piece under the pointer; clicking a piece opens its product page.
// The list is shown twice in a row so the movement loops without a gap (the copy is hidden from screen readers).
// Reduced motion: the rail stands still and scrolls sideways instead.
import Image from "next/image";
import Link from "next/link";
import { parseImage } from "@/lib/image-focus";

export type RailItem = { slug: string; name: string; price: string; was: string | null; image: string | null };

/**
 * A hanger. Its hook curls over the rail bar (the bar is drawn in front, so the hook's tip disappears behind it);
 * the bar's centre is at y = 10 of the 120-wide drawing, which globals.css lines up with the bar.
 */
function Hanger() {
  return (
    <svg className="rail-hanger" viewBox="0 0 120 62" aria-hidden>
      <path d="M60 27 V21 C60 17.5 66.5 16.5 66.5 10 C66.5 5 63 2.5 59.5 2.5 C55.5 2.5 53 5.5 53 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 27 L10 53 C3.5 56.5 5 60.5 11.5 60.5 L108.5 60.5 C115 60.5 116.5 56.5 110 53 Z" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round" />
    </svg>
  );
}

function Piece({ it, i, copy }: { it: RailItem; i: number; copy?: boolean }) {
  const src = it.image ? parseImage(it.image).src : null;
  return (
    <li style={{ "--i": i } as React.CSSProperties} aria-hidden={copy || undefined}>
      <Link href={`/product/${it.slug}`} className="rail-item" tabIndex={copy ? -1 : undefined} aria-label={`${it.name}, ${it.price}`}>
        {/* rail-swing: the gentle sway while travelling; rail-tilt: the swing when pointed at (eases in and out). */}
        <span className="rail-swing">
          <span className="rail-tilt">
            <Hanger />
            <span className="rail-garment">
              {src ? <Image src={src} alt="" fill sizes="(max-width: 700px) 42vw, 200px" priority={!copy && i < 4} style={{ objectFit: "contain", objectPosition: "50% 0%" }} /> : <span className="rail-noimg" />}
            </span>
          </span>
        </span>
        <span className="rail-label">
          {it.name}
          <b>
            <span className={it.was ? "now-sale" : undefined}>{it.price}</span>
            {it.was && <s>{it.was}</s>}
          </b>
        </span>
      </Link>
    </li>
  );
}

export function Rail({ title, items }: { title: string; items: RailItem[] }) {
  if (!items.length) return null;
  // Speed follows the number of pieces, so each piece passes at the same calm pace.
  const seconds = Math.max(30, items.length * 6);
  return (
    <section className="rail-section" aria-labelledby="rail-title">
      <div className="container rail-head">
        <span className="eyebrow">New on the rail</span>
        <h2 id="rail-title" className="rail-title">{title}</h2>
        <p className="muted">Point at the rail to stop it — click a piece to see it.</p>
      </div>
      <div className="rail-wrap">
        <div className="rail-bar" aria-hidden />
        <div className="rail-track">
          <ul className="rail-items" style={{ "--rail-seconds": `${seconds}s` } as React.CSSProperties}>
            {items.map((it, i) => <Piece key={it.slug} it={it} i={i} />)}
            {items.map((it, i) => <Piece key={`copy-${it.slug}`} it={it} i={i} copy />)}
          </ul>
        </div>
      </div>
    </section>
  );
}
