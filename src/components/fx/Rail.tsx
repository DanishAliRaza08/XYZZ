// "The Rail" (homepage): products hang on a clothes rail and travel slowly along it, swaying on their hangers.
// Pointing at the rail stops it and swings the piece under the pointer; clicking a piece opens its product page.
// The list is shown twice in a row so the movement loops without a gap (the copy is hidden from screen readers).
// Reduced motion: the rail stands still and scrolls sideways instead.
import Image from "next/image";
import Link from "next/link";
import { parseImage } from "@/lib/image-focus";

export type RailItem = { slug: string; name: string; price: string; was: string | null; image: string | null };

/** The hook and shoulders of a hanger. */
function Hanger() {
  return (
    <svg className="rail-hanger" viewBox="0 0 120 56" aria-hidden>
      <path d="M60 16 C60 6 72 6 72 14 C72 20 64 22 60 26 L8 50 C2 53 4 56 10 56 L110 56 C116 56 118 53 112 50 L60 26" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Piece({ it, i, copy }: { it: RailItem; i: number; copy?: boolean }) {
  const src = it.image ? parseImage(it.image).src : null;
  return (
    <li style={{ "--i": i } as React.CSSProperties} aria-hidden={copy || undefined}>
      <Link href={`/product/${it.slug}`} className="rail-item" tabIndex={copy ? -1 : undefined} aria-label={`${it.name}, ${it.price}`}>
        <span className="rail-swing">
          <Hanger />
          <span className="rail-garment">
            {src ? <Image src={src} alt="" fill sizes="(max-width: 700px) 42vw, 200px" priority={!copy && i < 4} style={{ objectFit: "contain" }} /> : <span className="rail-noimg" />}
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
