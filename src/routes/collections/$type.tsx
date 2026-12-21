import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { brandLabel, catalogQuery } from "@/lib/catalog";
import { groupBySlug, groupForCategory } from "@/lib/groups";
import { pageMeta } from "@/lib/seo";
import { ProductGrid } from "@/components/site/ProductGrid";

const searchSchema = z.object({ brand: z.string().optional().catch(undefined) });

export const Route = createFileRoute("/collections/$type")({
  validateSearch: searchSchema,
  loader: async ({ context, params }) => {
    const g = groupBySlug(params.type);
    if (!g) throw notFound();
    await context.queryClient.ensureQueryData(catalogQuery());
    return { name: g.name, blurb: g.blurb };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(`1:1 ${loaderData.name} – Shipped From China`, `${loaderData.blurb} 1:1 premium quality, real QC photos and worldwide shipping from China with tracking.`)
      : pageMeta("Collection", "Collection not found", { noindex: true }),
  }),
  notFoundComponent: () => <div className="py-32 text-center font-display text-2xl">Collection not found</div>,
  errorComponent: () => <div className="py-32 text-center">This collection didn't load. Please refresh.</div>,
  component: Collection,
});

function Collection() {
  const { type } = Route.useParams();
  const { brand } = Route.useSearch();
  const g = groupBySlug(type);
  const { data } = useSuspenseQuery(catalogQuery());
  if (!g) return null;
  const catIds = new Set(data.categories.filter((c) => groupForCategory(c.name).slug === g.slug).map((c) => c.id));
  const all = data.products.filter((p) => catIds.has(p.category_id));
  const brandIds = new Set(all.map((p) => p.brand_id));
  const brands = data.brands
    .filter((b) => brandIds.has(b.id))
    .map((b) => ({ ...b, label: brandLabel(b.name) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const current = brands.find((b) => b.slug === brand);
  const list = current ? all.filter((p) => p.brand_id === current.id) : all;
  const chip = (on: boolean) => `rounded-full border px-3.5 py-1.5 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-foreground"}`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-3 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/shop" className="hover:text-foreground">Shop</Link> / <Link to="/collections/$type" params={{ type: g.slug }} className="hover:text-foreground">{g.name}</Link>
        {current && <> / <span className="text-foreground">{current.label}</span></>}
      </nav>
      <h1 className="font-display text-3xl md:text-4xl">{current ? `${current.label} ${g.name.toLowerCase()}` : g.name}</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">{g.blurb} {list.length} items in 1:1 premium quality, shipped worldwide from China.</p>
      {brands.length > 1 && (
        <div className="my-6">
          <p className="mb-2 text-sm font-semibold">Choose a brand</p>
          <div className="flex flex-wrap gap-2">
            <Link to="/collections/$type" params={{ type: g.slug }} className={chip(!current)}>All brands</Link>
            {brands.map((b) => (
              <Link key={b.id} to="/collections/$type" params={{ type: g.slug }} search={{ brand: b.slug }} className={chip(current?.id === b.id)}>{b.label}</Link>
            ))}
          </div>
        </div>
      )}
      <ProductGrid key={`${g.slug}-${current?.id ?? "all"}`} products={list} brands={data.brands} />
    </div>
  );
}
