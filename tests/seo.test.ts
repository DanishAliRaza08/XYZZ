// Structured data for search engines (src/lib/seo.ts).
import { describe, expect, it } from "vitest";
import { absUrl, breadcrumbJsonLd, deliveryDays, faqJsonLd, productJsonLd, snippet } from "@/lib/seo";

process.env.SITE_URL = "https://shop.example";

describe("helpers", () => {
  it("makes full addresses, tidy snippets and delivery ranges", () => {
    expect(absUrl("/uploads/a.jpg")).toBe("https://shop.example/uploads/a.jpg");
    expect(absUrl("https://cdn.example/a.jpg")).toBe("https://cdn.example/a.jpg");
    expect(snippet("short")).toBe("short");
    const long = snippet("word ".repeat(60), 50);
    expect(long.length).toBeLessThanOrEqual(50);
    expect(long.endsWith("…")).toBe(true);
    expect(deliveryDays("Made to order · 10–14 working days")).toEqual([10, 14]);
    expect(deliveryDays("Ships in 7 days")).toEqual([7, 7]);
    expect(deliveryDays(null)).toBeNull();
  });

  it("builds breadcrumbs and FAQ markup", () => {
    expect(breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Girls" }])).toMatchObject({ itemListElement: [{ position: 1, item: "https://shop.example/" }, { position: 2, name: "Girls" }] });
    expect(faqJsonLd([{ q: "Q?", a: "A." }])).toMatchObject({ "@type": "FAQPage", mainEntity: [{ name: "Q?", acceptedAnswer: { text: "A." } }] });
  });
});

describe("productJsonLd", () => {
  const product = {
    slug: "velvet-dress", name: "Velvet Dress", description: "A soft velvet party dress.", category: "Dresses",
    images: [{ url: "/uploads/red.jpg#fp=40,40,1.2", colour: "Red" }, { url: "/uploads/green.jpg", colour: "Green" }],
    variants: [{ sku: "VD-R-3", size: "3-4Y", colour: "Red", stock: 2 }, { sku: "VD-G-3", size: "3-4Y", colour: "Green", stock: 0 }],
  };
  const opts = { price: 1999, currency: "GBP" as const, country: "GB" as const, shippingCost: 399, freeOver: 5000, ownDeliveryDays: [10, 14] as [number, number] };

  it("gives a product group with each colour's photo, stock, delivery and free returns", () => {
    const ld = productJsonLd(product, opts) as Record<string, any>;
    expect(ld["@type"]).toBe("ProductGroup");
    expect(ld.image).toEqual(["https://shop.example/uploads/red.jpg", "https://shop.example/uploads/green.jpg"]);
    expect(ld.variesBy).toEqual(["https://schema.org/color"]);
    expect(ld.hasVariant.map((v: any) => [v.sku, v.color, v.image, v.offers.availability.split("/").pop(), v.offers.price])).toEqual([
      ["VD-R-3", "Red", "https://shop.example/uploads/red.jpg", "InStock", "19.99"],
      ["VD-G-3", "Green", "https://shop.example/uploads/green.jpg", "OutOfStock", "19.99"],
    ]);
    const offer = ld.hasVariant[0].offers;
    expect(offer.url).toBe("https://shop.example/product/velvet-dress?colour=Red");
    expect(offer.shippingDetails).toMatchObject({ shippingRate: { value: "3.99", currency: "GBP" }, deliveryTime: { transitTime: { minValue: 10, maxValue: 14 } } });
    expect(offer.hasMerchantReturnPolicy).toMatchObject({ merchantReturnDays: 28, returnFees: "https://schema.org/FreeReturn" });
  });

  it("gives a single product when there's only one size/colour", () => {
    const ld = productJsonLd({ ...product, variants: [product.variants[0]] }, opts) as Record<string, any>;
    expect(ld).toMatchObject({ "@type": "Product", sku: "VD-R-3", offers: { availability: "https://schema.org/InStock" } });
  });
});
