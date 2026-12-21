import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BadgeCheck, Camera, ChevronDown, Plane, ShieldCheck } from "lucide-react";
import { buildNav, catalogQuery } from "@/lib/catalog";
import { REVIEW_KINDS, reviewsOfKind, reviewsQuery } from "@/lib/reviews";
import { pageMeta } from "@/lib/seo";
import { whatsappUrl } from "@/lib/brand";
import { ProductCard } from "@/components/site/ProductCard";
import { ReviewsWall } from "@/components/site/ReviewsWall";
import { TrustSteps } from "@/components/site/TrustSteps";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(catalogQuery()), context.queryClient.ensureQueryData(reviewsQuery())]);
  },
  head: () => ({
    meta: pageMeta(
      "ONIKAZE – 1:1 Premium Sneakers & Streetwear Shipped From China",
      "Shop 1:1 premium sneakers, hoodies, jackets and bags. Every order is quality-checked with real photos and shipped worldwide from China with tracking.",
    ),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({ "@context": "https://schema.org", "@type": "OnlineStore", name: "ONIKAZE", description: "1:1 premium streetwear shipped worldwide from China", telephone: "+819045618512" }),
      },
    ],
  }),
  errorComponent: () => <div className="py-32 text-center">This page didn't load. Please refresh.</div>,
  notFoundComponent: () => <div className="py-32 text-center">Page not found.</div>,
  component: Home,
});

const TRUST = [
  { icon: BadgeCheck, title: "1:1 premium quality", text: "Same materials & details" },
  { icon: Camera, title: "Real QC photos", text: "Before we ship" },
  { icon: Plane, title: "Shipped from China", text: "Worldwide, insured" },
  { icon: ShieldCheck, title: "Tracking number", text: "On every parcel" },
];

function Home() {
  const { data } = useSuspenseQuery(catalogQuery());
  const { data: reviews } = useSuspenseQuery(reviewsQuery());
  const brandById = new Map(data.brands.map((b) => [b.id, b]));
  const nav = buildNav(data.brands, data.categories, data.products);
  const latest = data.products.filter((p) => p.images.length).slice(0, 8);
  const sections = REVIEW_KINDS.map((k) => ({ ...k, items: reviewsOfKind(reviews, k.kind) })).filter((s) => s.items.length > 0);

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pt-8 md:pt-10">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <h1 className="font-display text-3xl leading-tight md:text-4xl">1:1 sneakers and streetwear, checked and shipped from our warehouse in China</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">See what our customers received before you order.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/shop" className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground">Shop now <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/reviews" className="inline-flex items-center rounded-md border border-border bg-card px-5 py-3 font-semibold hover:border-foreground">All {reviews.length} reviews</Link>
          </div>
        </div>
      </section>

      {sections.map((s) => (
        <section key={s.kind} className="mx-auto max-w-7xl px-4 pt-8" aria-labelledby={`reviews-${s.kind}`}>
          <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
            <div className="min-w-0">
              <h2 id={`reviews-${s.kind}`} className="font-display text-2xl">{s.title} <span className="font-sans text-base font-normal text-muted-foreground">({s.items.length})</span></h2>
              <p className="text-sm text-muted-foreground">{s.blurb} Tap to enlarge.</p>
            </div>
            <Link to="/reviews" search={{ type: s.kind }} className="shrink-0 text-sm font-semibold underline underline-offset-4">See all</Link>
          </div>
          <ReviewsWall reviews={s.items} limit={12} layout="strip" />
        </section>
      ))}

      <section className="mx-auto mt-10 max-w-7xl px-4">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3 bg-card p-4">
              <Icon className="h-6 w-6 shrink-0" />
              <div className="min-w-0"><p className="text-sm font-semibold">{title}</p><p className="text-xs text-muted-foreground">{text}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-2 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl md:text-3xl">Shop by category</h2>
          <Link to="/brands" className="text-sm font-semibold underline underline-offset-4">All brands</Link>
        </div>
        <p className="mb-3 text-sm text-muted-foreground">Tap a category to see its brands.</p>
        <div className="grid items-start gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {nav.map((g) => (
            <details key={g.slug} className="group rounded-md border border-border bg-card">
              <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="truncate font-display text-lg">{g.name}</span>
                <span className="text-sm text-muted-foreground">{g.count} items</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden />
              </summary>
              <div className="border-t border-border px-4 pb-4 pt-3">
                <Link to="/collections/$type" params={{ type: g.slug }} className="block py-1.5 text-sm font-semibold underline underline-offset-4">See all {g.name.toLowerCase()}</Link>
                <ul className="mt-1 grid grid-cols-2 gap-x-4 text-sm">
                  {g.brands.map((b) => (
                    <li key={b.slug} className="min-w-0">
                      <Link to="/collections/$type" params={{ type: g.slug }} search={{ brand: b.slug }} className="block truncate py-1.5 text-muted-foreground hover:text-foreground hover:underline">{b.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl md:text-3xl">New arrivals</h2>
          <Link to="/shop" className="text-sm font-semibold underline underline-offset-4">View all {data.products.length}</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {latest.map((p) => <ProductCard key={p.id} product={p} brand={brandById.get(p.brand_id)} />)}
        </div>
      </section>

      <section className="border-y border-border bg-muted">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 md:grid-cols-2">
          <h2 className="font-display text-2xl md:text-3xl">What does 1:1 mean?</h2>
          <div className="space-y-4 text-muted-foreground">
            <p><strong className="text-foreground">1:1 is the highest replica grade.</strong> Each piece is produced to copy the original as closely as possible: shape, materials, colors, stitching, logos, tags and packaging.</p>
            <p>Our products are made and stocked in China. That is how we keep prices far below retail while keeping the quality high. Before shipping, our team checks every order and sends you QC photos on WhatsApp so you can approve it.</p>
            <Link to="/shipping" className="inline-flex items-center gap-2 font-semibold text-foreground underline underline-offset-4">How shipping from China works <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="mb-6 font-display text-2xl md:text-3xl">How it works</h2>
        <TrustSteps />
        <div className="mt-8 text-center">
          <a href={whatsappUrl("Hi ONIKAZE, I have a question.")} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-md bg-secondary px-6 py-3 font-semibold text-secondary-foreground">Ask us on WhatsApp</a>
        </div>
      </section>
    </>
  );
}
