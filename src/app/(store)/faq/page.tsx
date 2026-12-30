import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { JsonLd } from "@/components/JsonLd";
import { faqJsonLd, RETURN_DAYS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: `Ordering, payment, delivery to the UK and US, free ${RETURN_DAYS}-day returns, sizes and how to reach us — answers to common questions.`,
  alternates: { canonical: "/faq" },
};

// The questions are shown on the page and also given to search engines, which can show them in results.
// a: plain text for search engines; body: the same answer on the page (with links).
const FAQ: { q: string; a: string; body: React.ReactNode }[] = [
  { q: "Do I need an account to order?", a: "No — you can check out as a guest. You'll receive an order number to track your order.", body: <>No — you can check out as a guest. You&apos;ll receive an order number to track your order.</> },
  { q: "Which payment methods do you accept?", a: "Visa, Mastercard and American Express, plus Apple Pay and Google Pay where your device supports them. Payments are processed securely by Stripe.", body: <>Visa, Mastercard and American Express, plus Apple Pay and Google Pay where your device supports them. Payments are processed securely by Stripe.</> },
  { q: "Do you ship to the US?", a: "Yes. Switch your region to US in the header to see prices in US dollars. US orders may be subject to sales tax and import duties.", body: <>Yes. Switch your region to US in the header to see prices in US dollars. US orders may be subject to sales tax and import duties.</> },
  { q: "How do I return something?", a: `Returns are free within ${RETURN_DAYS} days of delivery. See our delivery & returns page for how to send items back.`, body: <>See our <a href="/delivery-returns" style={{ textDecoration: "underline" }}>delivery &amp; returns</a> page. Returns are free within {RETURN_DAYS} days of delivery.</> },
  { q: "How do I find the right size?", a: "Use our size guide, or ask in the chat.", body: <>Use our <a href="/size-guide" style={{ textDecoration: "underline" }}>size guide</a>, or ask in the chat.</> },
  { q: "Can I speak to a person?", a: "Yes — open the chat and tap “Talk to a person”. You can continue on WhatsApp or wait for a reply in the chat.", body: <>Yes — open the chat and tap “Talk to a person”. You can continue on WhatsApp or wait for a reply in the chat.</> },
];

export default function Page() {
  return (
    <InfoPage title="Frequently asked questions" eyebrow="Help">
      <JsonLd data={faqJsonLd(FAQ)} />
      {FAQ.map((f) => (
        <div key={f.q}>
          <h2>{f.q}</h2>
          <p>{f.body}</p>
        </div>
      ))}
    </InfoPage>
  );
}
