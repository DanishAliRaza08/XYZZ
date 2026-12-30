import { cached, invalidateStoreCache } from "./cache";
import { prisma } from "./db";
import { DEFAULT_SHIPPING, type ShippingRates } from "./pricing";

export type SiteSettings = {
  announcement: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  heroTextPosition: string; // left | center | right | hidden (src/lib/hero.ts)
  heroCtaLabel: string;
  heroCtaHref: string;
  whatsappNumber: string;
  supportPhone: string;
  supportEmail: string;
  companyAddress: string;
  companyNumber: string;
  vatNumber: string;
  usStoreEnabled: boolean;
  shipping: ShippingRates;
  // Admin overrides for the homepage "Shop by department" tiles, keyed by menu section slug
  // (src/lib/navigation.ts). Empty values fall back to the defaults in navigation.ts.
  departmentTiles: Record<string, DepartmentTileOverride>;
  // Pictures for the homepage "Seasonal edits & occasionwear" tiles, keyed by collection name in lower case.
  // A collection without one uses a photo of one of its products.
  collectionImages: Record<string, string>;
  // Visual effects switched on/off (src/lib/effects.ts) and the texts some of them show.
  effects: Partial<Record<string, boolean>>;
  railTitle: string; // The Rail section heading
  particleText: string; // the words drawn in particles
  afterDarkTitle: string; // the Flashlight section heading
  // Search engines: the homepage's title and description in Google, and the Google Search Console code.
  seoTitle: string;
  seoDescription: string;
  googleVerification: string;
};

export type DepartmentTileOverride = { image: string; text: string; button: string };

export const DEFAULT_SETTINGS: SiteSettings = {
  announcement: "Free UK standard delivery on orders over £50 · Free returns within 28 days",
  heroEyebrow: "Autumn / Winter",
  heroTitle: "Dressed for every occasion",
  heroSubtitle: "Considered occasionwear and everyday pieces for women and children — designed in Britain.",
  heroImage: "",
  heroTextPosition: "left",
  heroCtaLabel: "Shop new arrivals",
  heroCtaHref: "/shop/new-arrivals",
  whatsappNumber: process.env.SUPPORT_WHATSAPP_NUMBER ?? "",
  supportPhone: "",
  supportEmail: "hello@fashionrockstar.co.uk",
  companyAddress: "",
  companyNumber: "",
  vatNumber: "",
  usStoreEnabled: true,
  shipping: DEFAULT_SHIPPING,
  departmentTiles: {},
  collectionImages: {},
  effects: {},
  railTitle: "The Rail",
  particleText: "Fashion Rockstar",
  afterDarkTitle: "After dark",
  seoTitle: "Fashion Rockstar | Women's & Children's Clothing",
  seoDescription: "Occasionwear and everyday clothing for women, girls, boys and babies. Free UK delivery over £50 and free 28-day returns.",
  googleVerification: "",
};

const KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[];

export function getSettings(): Promise<SiteSettings> {
  return cached("settings", loadSettings);
}

async function loadSettings(): Promise<SiteSettings> {
  const rows = await prisma.setting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const key of KEYS) {
    const raw = map.get(key);
    if (raw == null) continue;
    try {
      out[key] = JSON.parse(raw);
    } catch {
      // ignore malformed values and keep the default
    }
  }
  if (!out.whatsappNumber && process.env.SUPPORT_WHATSAPP_NUMBER) out.whatsappNumber = process.env.SUPPORT_WHATSAPP_NUMBER;
  return out as SiteSettings;
}

export async function saveSettings(patch: Partial<SiteSettings>) {
  const ops = Object.entries(patch)
    .filter(([k]) => (KEYS as string[]).includes(k))
    .map(([key, value]) =>
      prisma.setting.upsert({
        where: { key },
        create: { key, value: JSON.stringify(value) },
        update: { value: JSON.stringify(value) },
      }),
    );
  await prisma.$transaction(ops);
  invalidateStoreCache();
}

export function whatsappLink(number: string, text: string): string | null {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
