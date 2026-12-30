// Structured data for search engines (schema.org JSON-LD), shown in Google as rich results: product prices,
// stock, delivery and returns, breadcrumbs, the shop's details and a search box. Rendered by components/JsonLd.tsx.
import type { CurrencyCode } from "./money";
import { parseImage } from "./image-focus";
import { siteUrl } from "./stripe";

type Json = Record<string, unknown>;

/** A full https address for a page or picture (Google ignores relative ones). */
export function absUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

const pictureUrl = (url: string) => absUrl(parseImage(url).src);
const money = (minor: number) => (minor / 100).toFixed(2);

export const RETURN_DAYS = 28;

/** "Search engine snippet" text: plain, one line, at most `max` characters, cut at a word. */
export function snippet(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : cut.length).replace(/[\s,.;:–—-]+$/, "")}…`;
}

export function breadcrumbJsonLd(items: { name: string; path?: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, ...(it.path ? { item: absUrl(it.path) } : {}) })),
  };
}

export type SeoShop = { supportEmail: string; supportPhone: string; companyAddress: string };

/** The shop itself (homepage): name, logo, contact details, and the sitelinks search box. */
export function shopJsonLd(s: SeoShop): Json[] {
  const url = siteUrl();
  return [
    {
      "@context": "https://schema.org",
      "@type": "OnlineStore",
      "@id": `${url}/#store`,
      name: "Fashion Rockstar",
      url,
      logo: absUrl("/icon.svg"),
      ...(s.supportEmail ? { email: s.supportEmail } : {}),
      ...(s.supportPhone ? { telephone: s.supportPhone } : {}),
      ...(s.companyAddress ? { address: s.companyAddress } : {}),
      contactPoint: { "@type": "ContactPoint", contactType: "customer service", ...(s.supportEmail ? { email: s.supportEmail } : {}), ...(s.supportPhone ? { telephone: s.supportPhone } : {}), areaServed: ["GB", "US"], availableLanguage: "en" },
      hasMerchantReturnPolicy: returnPolicy(),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${url}/#website`,
      name: "Fashion Rockstar",
      url,
      publisher: { "@id": `${url}/#store` },
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${url}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" },
    },
  ];
}

function returnPolicy(): Json {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "GB",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: RETURN_DAYS,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: "https://schema.org/FreeReturn",
  };
}

export type SeoProduct = {
  slug: string;
  name: string;
  description: string;
  category: string;
  images: { url: string; colour: string | null }[];
  variants: { sku: string; size: string; colour: string; stock: number }[];
};

/**
 * A product for Google: one Product, or a ProductGroup with a Product for every size/colour (its own SKU, photo
 * and stock), each with price, delivery (cost and times) and the 28-day free returns policy.
 */
export function productJsonLd(p: SeoProduct, o: { price: number; currency: CurrencyCode; shippingCost: number; freeOver: number; country: "GB" | "US"; ownDeliveryDays?: [number, number] | null }): Json {
  const url = absUrl(`/product/${p.slug}`);
  const images = p.images.map((i) => pictureUrl(i.url));
  const shipping = {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: money(o.shippingCost), currency: o.currency },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: o.country },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: o.ownDeliveryDays?.[0] ?? 1, maxValue: o.ownDeliveryDays?.[1] ?? 5, unitCode: "DAY" },
    },
  };
  const offer = (inStock: boolean) => ({
    "@type": "Offer",
    url,
    priceCurrency: o.currency,
    price: money(o.price),
    itemCondition: "https://schema.org/NewCondition",
    availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    seller: { "@type": "Organization", name: "Fashion Rockstar" },
    shippingDetails: shipping,
    hasMerchantReturnPolicy: returnPolicy(),
  });
  const base = { name: p.name, description: snippet(p.description, 5000), brand: { "@type": "Brand", name: "Fashion Rockstar" }, category: p.category };
  if (p.variants.length <= 1)
    return { "@context": "https://schema.org", "@type": "Product", ...base, url, sku: p.variants[0]?.sku, image: images, offers: offer(p.variants.some((v) => v.stock > 0)) };

  const colours = new Set(p.variants.map((v) => v.colour));
  const sizes = new Set(p.variants.map((v) => v.size));
  return {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    ...base,
    url,
    productGroupID: p.slug,
    image: images,
    variesBy: [...(sizes.size > 1 ? ["https://schema.org/size"] : []), ...(colours.size > 1 ? ["https://schema.org/color"] : [])],
    hasVariant: p.variants.map((v) => {
      const own = p.images.find((i) => i.colour === v.colour) ?? p.images.find((i) => !i.colour) ?? p.images[0];
      return {
        "@type": "Product",
        name: `${p.name} – ${[colours.size > 1 ? v.colour : null, sizes.size > 1 ? v.size : null].filter(Boolean).join(", ")}`,
        sku: v.sku,
        ...(colours.size > 1 ? { color: v.colour } : {}),
        ...(sizes.size > 1 ? { size: v.size } : {}),
        ...(own ? { image: pictureUrl(own.url) } : {}),
        offers: { ...offer(v.stock > 0), url: colours.size > 1 ? `${url}?colour=${encodeURIComponent(v.colour)}` : url },
      };
    }),
  };
}

/** The products on a listing page, in order. */
export function itemListJsonLd(name: string, products: { slug: string; name: string; image: string | null }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(`/product/${p.slug}`), name: p.name, ...(p.image ? { image: pictureUrl(p.image) } : {}) })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.a } })),
  };
}

/** "Made to order · 10–14 working days" → [10, 14] (for Google's delivery time); null when there's no range. */
export function deliveryDays(text: string | null | undefined): [number, number] | null {
  const m = /(\d{1,2})\s*(?:[–—-]|to)\s*(\d{1,2})/.exec(text ?? "");
  if (m) return [Number(m[1]), Number(m[2])];
  const one = /(\d{1,2})\s*(?:working\s*)?days?/i.exec(text ?? "");
  return one ? [Number(one[1]), Number(one[1])] : null;
}
