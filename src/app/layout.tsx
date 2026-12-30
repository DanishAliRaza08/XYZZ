import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { StoreProvider } from "@/components/StoreProvider";
import { THEME_SCRIPT } from "@/components/ThemeToggle";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/stripe";
import "./globals.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

// Titles and descriptions for search engines and link previews; the homepage's come from Admin → Site settings.
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings().catch(() => DEFAULT_SETTINGS);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: s.seoTitle || DEFAULT_SETTINGS.seoTitle, template: "%s | Fashion Rockstar" },
    description: s.seoDescription || DEFAULT_SETTINGS.seoDescription,
    applicationName: "Fashion Rockstar",
    openGraph: { siteName: "Fashion Rockstar", type: "website", locale: "en_GB" },
    twitter: { card: "summary_large_image" },
    ...(s.googleVerification ? { verification: { google: s.googleVerification } } : {}),
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f3" },
    { media: "(prefers-color-scheme: dark)", color: "#121110" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
