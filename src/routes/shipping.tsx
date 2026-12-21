import { createFileRoute, Link } from "@tanstack/react-router";
import { pageMeta } from "@/lib/seo";
import { TRACKING_URL, whatsappUrl } from "@/lib/brand";
import { TrustSteps } from "@/components/site/TrustSteps";

const FAQ = [
  ["What does 1:1 mean?", "1:1 is the top replica grade. Each item is produced to match the original as closely as possible: silhouette, materials, colors, stitching, logos, tags and box. It is not an official product of the brand."],
  ["Where do the products ship from?", "All products are stocked in our warehouse in China and ship from there directly to your address, anywhere in the world."],
  ["How long does delivery take?", "Usually 7 to 15 business days after dispatch, depending on your country and customs. You get a tracking number for every parcel."],
  ["Will I see my item before it ships?", "Yes. We inspect every order and send you real quality-control (QC) photos on WhatsApp. You approve them before we ship."],
  ["How do I pay and order?", "Add items to your bag and send the order on WhatsApp, or message us directly. We confirm availability, sizes and payment options with you."],
  ["What about customs?", "Parcels are packed discreetly and shipped with trusted carriers. Import duties depend on your country; ask us before ordering if you have questions."],
  ["How do I track my parcel?", "Use the tracking number we send you on our tracking page."],
] as const;

export const Route = createFileRoute("/shipping")({
  head: () => ({
    meta: pageMeta("Shipping From China & 1:1 Quality Explained", "How our 1:1 premium products are quality-checked and shipped worldwide from China: delivery times, QC photos, tracking and customs."),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        }),
      },
    ],
  }),
  component: Shipping,
});

function Shipping() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-medium text-muted-foreground">Worldwide shipping</p>
      <h1 className="font-display text-4xl leading-tight md:text-5xl">Shipped from China.<br /><span className="text-primary">Checked by us.</span></h1>
      <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
        We are a direct supplier. Our products are made and stocked in China, which is how we offer 1:1 premium quality at a fraction of retail price. Every order is inspected in our warehouse, photographed for you, then shipped with tracking to your door.
      </p>
      <div className="my-14"><TrustSteps /></div>

      <section className="grid gap-px bg-border md:grid-cols-3">
        {[
          ["7–15 days", "Average delivery time after dispatch"],
          ["100%", "Orders with real QC photos before shipping"],
          ["Worldwide", "Europe, USA, Canada, Asia, Middle East and more"],
        ].map(([n, t]) => (
          <div key={n} className="bg-card p-8">
            <p className="font-display text-3xl text-primary">{n}</p>
            <p className="mt-2 text-muted-foreground">{t}</p>
          </div>
        ))}
      </section>

      <section className="mt-16 max-w-3xl">
        <h2 className="mb-6 font-display text-3xl">FAQ</h2>
        <div className="divide-y divide-border border-y border-border">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="cursor-pointer list-none font-display text-lg group-open:text-primary">{q}</summary>
              <p className="mt-3 text-muted-foreground">{a.split("WhatsApp").map((part, i) => <span key={i}>{i > 0 && <span className="text-whatsapp">WhatsApp</span>}{part}</span>)}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href={TRACKING_URL} target="_blank" rel="noopener noreferrer" className="border border-foreground px-6 py-3 font-display text-sm">Track my parcel</a>
          <a href={whatsappUrl("Hi ONIKAZE, I have a question about shipping.")} target="_blank" rel="noopener noreferrer" className="bg-whatsapp px-6 py-3 font-display text-sm text-white">Ask on WhatsApp</a>
          <Link to="/shop" className="px-6 py-3 font-display text-sm underline">Shop now</Link>
        </div>
      </section>
    </div>
  );
}
