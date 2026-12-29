import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { getCatalog, listProducts } from "@/lib/catalog";
import { getCurrency } from "@/lib/currency-server";
import { getActiveEvent, isSafeImage, parseBanners, themeSlug } from "@/lib/events";
import { formatMoney } from "@/lib/money";
import { homeTiles } from "@/lib/navigation";
import { getSections } from "@/lib/navigation-server";
import { getSettings } from "@/lib/settings";
import { ShopImage } from "@/components/ShopImage";
import { heroTextPosition } from "@/lib/hero";
import { Flashlight } from "@/components/fx/Flashlight";
import { ParticleText } from "@/components/fx/ParticleText";
import { PortalZoom } from "@/components/fx/PortalZoom";
import { Rail, type RailItem } from "@/components/fx/Rail";
import { resolveEffects } from "@/lib/effects";
import { resolvePrice } from "@/lib/pricing";

const TILE_TINTS = ["#c9a7ad", "#b9c4cf", "#c7c1a6", "#d8c5b5", "#a9b8a8"];

export default async function HomePage() {
  const [settings, currency, event] = await Promise.all([getSettings(), getCurrency(), getActiveEvent()]);
  const [featured, bestsellers, collections] = await Promise.all([
    listProducts({ currency, sort: "recommended" }),
    listProducts({ currency, collection: "bestsellers" }),
    // The first three collection names among published products (newest first), from the cached catalogue.
    // The newest three collections, each with a picture: the one set in Admin → Site settings, else a photo of one of its products.
    getCatalog().then(({ products }) =>
      [...new Set(products.map((p) => p.collection).filter((c): c is string => Boolean(c)))].slice(0, 3).map((collection) => ({
        collection,
        image:
          settings.collectionImages[collection.toLowerCase()] ??
          products.find((p) => p.collection === collection && p.images.length)?.images[0].url ??
          null,
      })),
    ),
  ]);
  const fx = resolveEffects(settings.effects);
  // The Rail: newest products with photos, featured ones first.
  const railItems: RailItem[] = [...featured.items.filter((p) => p.featured), ...featured.items.filter((p) => !p.featured)]
    .filter((p) => p.images.length)
    .slice(0, 12)
    .map((p) => {
      const price = resolvePrice(p, currency);
      const colours = [...new Map(p.variants.map((v) => [v.colour, v.colourHex])).entries()].map(([name, hex]) => ({
        name,
        hex,
        image: (p.images.find((i) => i.colour === name) ?? p.images.find((i) => !i.colour) ?? p.images[0])?.url ?? null,
      }));
      return {
        slug: p.slug,
        name: p.name,
        price: price ? formatMoney(price.price, currency) : "",
        was: price?.compareAt ? formatMoney(price.compareAt, currency) : null,
        colours,
        variants: p.variants.map((v) => ({ id: v.id, size: v.size, colour: v.colour, stock: Math.max(0, v.stock) })),
      };
    });
  const featuredItems = featured.items.filter((p) => p.featured).slice(0, 8);
  const shownFeatured = featuredItems.length ? featuredItems : featured.items.slice(0, 8);
  const ship = settings.shipping[currency];

  // A live seasonal event takes over the hero and adds its own shop section.
  const hero = event
    ? {
        eyebrow: event.heroEyebrow ?? "",
        title: event.heroTitle,
        subtitle: event.heroSubtitle ?? "",
        image: event.heroImage && isSafeImage(event.heroImage) ? event.heroImage : "",
        ctaLabel: event.heroCtaLabel || "Shop the edit",
        ctaHref: event.heroCtaHref || event.barLinkHref || "/shop/new-arrivals",
        textPosition: heroTextPosition(event.heroTextPosition),
      }
    : {
        eyebrow: settings.heroEyebrow,
        title: settings.heroTitle,
        subtitle: settings.heroSubtitle,
        image: settings.heroImage,
        ctaLabel: settings.heroCtaLabel || "Shop now",
        ctaHref: settings.heroCtaHref || "/shop/new-arrivals",
        textPosition: heroTextPosition(settings.heroTextPosition),
      };
  // "Picture only": the picture carries its own text, so ours is kept for screen readers and search engines only.
  const pictureOnly = Boolean(hero.image) && hero.textPosition === "hidden";
  const banners = event ? parseBanners(event.banners) : [];
  const eventProducts = event?.collection
    ? (await listProducts({ currency, q: event.collection })).items.filter((p) => p.collection?.toLowerCase() === event.collection!.toLowerCase()).slice(0, 8)
    : [];

  // Pictures for Portal zoom and Flashlight: the event's banner or a collection picture, else a product photo.
  const anyPhoto = featured.items.find((p) => p.images.length)?.images[0].url ?? null;
  const portal = event?.heroImage && isSafeImage(event.heroImage)
    ? { image: event.heroImage, title: event.sectionTitle || `Step into ${event.name}`, href: event.heroCtaHref || "/shop/new-arrivals", eyebrow: event.name }
    : collections[0]?.image
      ? { image: collections[0].image, title: `Step into ${collections[0].collection}`, href: `/search?q=${encodeURIComponent(collections[0].collection)}`, eyebrow: "The edit" }
      : hero.image || anyPhoto
        ? { image: (hero.image || anyPhoto)!, title: "Step into the new season", href: "/shop/new-arrivals", eyebrow: "New season" }
        : null;
  const darkPick = collections[1] ?? collections[0];
  const flashlight = darkPick?.image
    ? { image: darkPick.image, href: `/search?q=${encodeURIComponent(darkPick.collection)}`, cta: `Shop ${darkPick.collection}` }
    : anyPhoto
      ? { image: anyPhoto, href: "/shop/new-arrivals", cta: "Shop the party edit" }
      : null;

  return (
    <>
      <section className={`hero${hero.image ? " has-image" : ""} hero-text-${hero.image ? hero.textPosition : "left"}`}>
        {hero.image ? (
          <div className="hero-media">
            <ShopImage src={hero.image} alt="" sizes="100vw" priority />
          </div>
        ) : (
          <div className="hero-art" data-event={event ? themeSlug(event.theme) : undefined} aria-hidden />
        )}
        {pictureOnly ? (
          <Link href={hero.ctaHref} className="hero-link">
            <h1 className="sr-only">{hero.title}</h1>
            <span className="sr-only">{hero.ctaLabel}</span>
          </Link>
        ) : (
        <div className="container">
          <div className="hero-content">
            {hero.eyebrow && <span className="eyebrow">{hero.eyebrow}</span>}
            <h1>{hero.title}</h1>
            {hero.subtitle && <p>{hero.subtitle}</p>}
            <div className="row" style={{ marginTop: 22 }}>
              <Link href={hero.ctaHref} className={event ? "btn btn-accent" : "btn"}>{hero.ctaLabel}</Link>
              <Link href="/shop/girls" className="btn btn-outline" style={hero.image ? { color: "#fff", borderColor: "#fff" } : undefined}>Shop girls</Link>
            </div>
          </div>
        </div>
        )}
      </section>

      {event && (banners.length > 0 || eventProducts.length > 0) && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">{event.name}</span>
                <h2>{event.sectionTitle || `Shop ${event.name}`}</h2>
              </div>
              {event.collection && (
                <Link href={`/search?q=${encodeURIComponent(event.collection)}`} className="btn btn-outline btn-sm">View all</Link>
              )}
            </div>
            {banners.length > 0 && (
              <div className="event-banners" style={{ marginBottom: eventProducts.length ? 32 : 0 }}>
                {banners.map((b, i) => {
                  const tile = (
                    <>
                      <ShopImage src={b.image} alt={b.title} sizes="(max-width: 600px) 100vw, 33vw" />
                      {b.title && <span>{b.title}</span>}
                    </>
                  );
                  return b.href ? (
                    <Link key={i} href={b.href} className="event-banner">{tile}</Link>
                  ) : (
                    <div key={i} className="event-banner">{tile}</div>
                  );
                })}
              </div>
            )}
            {eventProducts.length > 0 && (
              <div className="product-grid">
                {eventProducts.map((p, i) => (
                  <ProductCard key={p.id} product={p} currency={currency} priority={i < 4} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {fx.rail && <Rail title={settings.railTitle} items={railItems} fly={fx.flyToBag} />}

      <div className="container">
        <div className="trust" style={{ marginTop: 0 }}>
          <div><strong>Free delivery</strong><span>On {currency === "GBP" ? "UK" : "US"} orders over {formatMoney(ship.freeOver, currency)}</span></div>
          <div><strong>Free returns</strong><span>Within 28 days of delivery</span></div>
          <div><strong>Secure checkout</strong><span>Cards, Apple Pay & Google Pay</span></div>
          <div><strong>Real people</strong><span>Chat with our team any time</span></div>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Shop by department</span>
              <h2>Something for everyone</h2>
              <p className="muted" style={{ margin: "6px 0 0" }}>Clothing, school kit, footwear and festival outfits for the whole family.</p>
            </div>
          </div>
          <div className="tiles">
            {homeTiles(settings.departmentTiles, await getSections()).map((t) => (
              <article key={t.slug} className="dept-tile">
                <Link href={t.href} className="dept-tile-media" tabIndex={-1} aria-hidden data-ink>
                  <ShopImage src={t.image} alt="" sizes="(max-width: 480px) 100vw, (max-width: 900px) 50vw, 25vw" />
                </Link>
                <div className="dept-tile-body">
                  <h3><Link href={t.href}>{t.title}</Link></h3>
                  <p>{t.text}</p>
                  {t.links.length > 0 && (
                    <div className="dept-tile-links">
                      {t.links.map((l) => (
                        <Link key={l.href} href={l.href}>{l.label}</Link>
                      ))}
                    </div>
                  )}
                  <Link href={t.href} className="btn btn-sm">{t.button}</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {shownFeatured.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Featured</span>
                <h2>The season's edit</h2>
              </div>
              <Link href="/shop/new-arrivals" className="btn btn-outline btn-sm">View all</Link>
            </div>
            <div className="product-grid">
              {shownFeatured.map((p, i) => (
                <ProductCard key={p.id} product={p} currency={currency} priority={i < 4} />
              ))}
            </div>
          </div>
        </section>
      )}

      {fx.portalZoom && portal && <PortalZoom title={portal.title} eyebrow={portal.eyebrow} image={portal.image} href={portal.href} cta="Explore the edit" />}

      {collections.length > 0 && (
        <section className="section" style={{ background: "var(--surface-2)" }}>
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Collections</span>
                <h2>Seasonal edits & occasionwear</h2>
              </div>
            </div>
            <div className="tiles" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(220px, 1fr))` }}>
              {collections.map((c, i) => (
                <Link key={c.collection} href={`/search?q=${encodeURIComponent(c.collection ?? "")}`} className="tile" style={{ aspectRatio: "4/3" }} data-ink>
                  {c.image ? (
                    <ShopImage src={c.image} alt="" sizes="(max-width: 480px) 100vw, (max-width: 900px) 50vw, 33vw" />
                  ) : (
                    <div className="tile-art" style={{ background: `linear-gradient(140deg, ${TILE_TINTS[(i + 2) % 5]}55, ${TILE_TINTS[(i + 2) % 5]})` }} aria-hidden />
                  )}
                  <span className="tile-label">{c.collection}<small>Discover the edit →</small></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {fx.flashlight && flashlight && (
        <Flashlight
          title={settings.afterDarkTitle}
          text="Party dresses, sparkle and occasionwear — made for the evening. Move your mouse (or finger) to light the way."
          image={flashlight.image}
          href={flashlight.href}
          cta={flashlight.cta}
        />
      )}

      {bestsellers.items.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Loved by customers</span>
                <h2>Bestsellers</h2>
              </div>
              <Link href="/shop/bestsellers" className="btn btn-outline btn-sm">Shop bestsellers</Link>
            </div>
            <div className="product-grid">
              {bestsellers.items.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} currency={currency} />
              ))}
            </div>
          </div>
        </section>
      )}

      {fx.particleText && <ParticleText text={settings.particleText} />}
    </>
  );
}
