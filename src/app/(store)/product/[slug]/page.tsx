import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PriceTag, ProductCard } from "@/components/ProductCard";
import { Gallery, ProductColourProvider, ProductPurchase } from "@/components/ProductPurchase";
import { DEPARTMENTS, getProductBySlug, listProducts, sortSizes } from "@/lib/catalog";
import { getCurrency } from "@/lib/currency-server";
import { formatMoney } from "@/lib/money";
import { resolvePrice } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { parseImage } from "@/lib/image-focus";
import { JsonLd } from "@/components/JsonLd";
import { absUrl, breadcrumbJsonLd, deliveryDays, productJsonLd, RETURN_DAYS, snippet } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<{ colour?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return {};
  const [currency, settings] = await Promise.all([getCurrency(), getSettings()]);
  const price = resolvePrice(product, currency);
  const ship = settings.shipping[currency];
  // The snippet under the link in Google: price, a line about the product, and the delivery/returns promise.
  const firstLine = product.description.replace(/\s+/g, " ").split(/(?<=[.!?])\s/)[0] ?? "";
  const description = snippet(
    `${price ? `${formatMoney(price.price, currency)}${price.compareAt ? ` (was ${formatMoney(price.compareAt, currency)})` : ""} – ` : ""}${firstLine} Free ${currency === "GBP" ? "UK" : "US"} delivery over ${formatMoney(ship.freeOver, currency)} and free ${RETURN_DAYS}-day returns.`,
  );
  const images = product.images.slice(0, 4).map((i) => ({ url: absUrl(parseImage(i.url).src), alt: i.alt || product.name }));
  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: { title: product.name, description, url: `/product/${product.slug}`, images },
    twitter: { card: "summary_large_image", title: product.name, description, images: images.map((i) => i.url) },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();
  // ?colour=Red (from a product card's colour dots) opens the page on that colour.
  const asked = (await searchParams)?.colour;
  const startColour = product.variants.find((v) => v.colour === (Array.isArray(asked) ? asked[0] : asked))?.colour;
  const [currency, settings] = await Promise.all([getCurrency(), getSettings()]);
  const dept = DEPARTMENTS.find((d) => d.value === product.department)!;
  const price = resolvePrice(product, currency);
  const sizes = sortSizes([...new Set(product.variants.map((v) => v.size))]);
  const related = (await listProducts({ currency, department: product.department, categorySlug: product.category.slug })).items.filter((p) => p.id !== product.id).slice(0, 4);
  const fallbackRelated = related.length ? related : (await listProducts({ currency, department: product.department })).items.filter((p) => p.id !== product.id).slice(0, 4);
  const ship = settings.shipping[currency];
  const anyStock = product.variants.some((v) => v.stock > 0);

  const country = currency === "GBP" ? "GB" : "US";
  const jsonLd = price
    ? productJsonLd(
        { slug: product.slug, name: product.name, description: product.description, category: product.category.name, images: product.images, variants: product.variants },
        { price: price.price, currency, country, shippingCost: price.price >= ship.freeOver ? 0 : ship.standard, freeOver: ship.freeOver, ownDeliveryDays: deliveryDays(product.deliveryTime) },
      )
    : null;
  const crumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: dept.label, path: `/shop/${dept.slug}` },
    { name: product.category.name, path: `/shop/${dept.slug}/${product.category.slug}` },
    { name: product.name },
  ]);

  return (
    <div className="container">
      {jsonLd && <JsonLd data={jsonLd} />}
      <JsonLd data={crumbs} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href={`/shop/${dept.slug}`}>{dept.label}</Link></li>
          <li><Link href={`/shop/${dept.slug}/${product.category.slug}`}>{product.category.name}</Link></li>
          <li><span aria-current="page">{product.name}</span></li>
        </ol>
      </nav>

      <ProductColourProvider variants={product.variants.map((v) => ({ colour: v.colour, stock: v.stock }))} initialColour={startColour}>
        <div className="pdp">
          <Gallery
            images={product.images.map((i) => ({ url: i.url, alt: i.alt, colour: i.colour }))}
            name={product.name}
            hexByColour={Object.fromEntries(product.variants.map((v) => [v.colour, v.colourHex]))}
          />

          <div className="pdp-info">
            {product.collection && <span className="eyebrow">{product.collection}</span>}
            <h1 style={{ fontSize: "clamp(1.8rem, 3vw, 2.5rem)" }}>{product.name}</h1>
            <PriceTag product={product} currency={currency} />
            <p className="muted small" style={{ marginTop: 6 }}>
              {currency === "GBP" ? "Price includes VAT." : "Price excludes any US sales tax and import duties."}
              {product.ageRange ? ` · Age ${product.ageRange}` : ""}
            </p>
            {product.deliveryTime && <p className="small" style={{ marginTop: 6 }}>🚚 <strong>Delivery:</strong> {product.deliveryTime}</p>}

            <ProductPurchase
              slug={product.slug}
              name={product.name}
              purchasable={Boolean(price)}
              sizes={sizes}
              images={product.images.map((i) => ({ url: i.url, alt: i.alt, colour: i.colour }))}
              variants={product.variants.map((v) => ({ id: v.id, size: v.size, colour: v.colour, colourHex: v.colourHex, stock: Math.max(0, v.stock) }))}
            />

            <div style={{ marginTop: 24 }}>
              <details className="acc" open>
                <summary>Description</summary>
                <div><p style={{ whiteSpace: "pre-line" }}>{product.description}</p></div>
              </details>
              {(product.composition || product.care || product.origin) && (
                <details className="acc">
                  <summary>Fabric & care</summary>
                  <div>
                    {product.composition && <p><strong>Composition:</strong> {product.composition}</p>}
                    {product.care && <p><strong>Care:</strong> {product.care}</p>}
                    {product.origin && <p><strong>Country of origin:</strong> {product.origin}</p>}
                  </div>
                </details>
              )}
              <details className="acc">
                <summary>Delivery & returns</summary>
                <div>
                  {product.deliveryTime ? (
                    <p>
                      This item has its own delivery time: <strong>{product.deliveryTime}</strong>. Delivery {formatMoney(ship.standard, currency)} — free on orders over {formatMoney(ship.freeOver, currency)}. Express delivery isn&apos;t available for this item.
                    </p>
                  ) : (
                    <p>
                      Standard delivery {formatMoney(ship.standard, currency)} — free on orders over {formatMoney(ship.freeOver, currency)}. Express delivery {formatMoney(ship.express, currency)}.
                    </p>
                  )}
                  <p>Free returns within 28 days of delivery. <Link href="/delivery-returns" style={{ textDecoration: "underline" }}>Full details</Link></p>
                </div>
              </details>
            </div>
          </div>
        </div>
      </ProductColourProvider>

      {fallbackRelated.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="section-head"><h2>Complete the look</h2></div>
          <div className="product-grid">
            {fallbackRelated.map((p) => (
              <ProductCard key={p.id} product={p} currency={currency} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
