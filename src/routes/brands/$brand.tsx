import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { brandLabel, catalogQuery } from "@/lib/catalog";
import { groupForCategory } from "@/lib/groups";
import { pageMeta } from "@/lib/seo";
import { ProductGrid } from "@/components/site/ProductGrid";

export const Route = createFileRoute("/brands/$brand")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(catalogQuery());
    const b = data.brands.find((x) => x.slug === params.brand);
    if (!b) throw notFound();
    return { name: brandLabel(b.name) };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(`${loaderData.name} 1:1 – Premium Quality, Shipped From China`, `Shop ${loaderData.name} in 1:1 premium quality. Real QC photos before shipping and worldwide delivery from China with tracking.`)
      : pageMeta("Brand", "Brand not found", { noindex: true }),
  }),
  notFoundComponent: () => <div className="py-32 text-center font-display text-2xl">Brand not found</div>,
  errorComponent: () => <div className="py-32 text-center">This brand didn't load. Please refresh.</div>,
  component: BrandPage,
});

function BrandPage() {
  const { brand } = Route.useParams();
  const { data } = useSuspenseQuery(catalogQuery());
  const [cat, setCat] = useState<string | null>(null);
  const found = data.brands.find((x) => x.slug === brand);
  if (!found) return null;
  const b = { ...found, name: brandLabel(found.name) };
  const all = data.products.filter((p) => p.brand_id === b.id);
  const cats = data.categories.filter((c) => c.brand_id === b.id && all.some((p) => p.category_id === c.id));
  const list = cat ? all.filter((p) => p.category_id === cat) : all;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-medium text-muted-foreground">Brand</p>
      <h1 className="font-display text-4xl md:text-5xl">{b.name}</h1>
      <p className="mt-2 text-muted-foreground">{all.length} {b.name} pieces in 1:1 premium quality, shipped worldwide from China.</p>
      {cats.length > 1 && (
        <div className="my-6 flex flex-wrap gap-2">
          <button onClick={() => setCat(null)} className={`border px-4 py-2 text-sm font-medium ${!cat ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>All</button>
          {cats.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`border px-4 py-2 text-sm font-medium ${cat === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
              {groupForCategory(c.name).name === "Watches & More" ? c.name : groupForCategory(c.name).name}
            </button>
          ))}
        </div>
      )}
      <div className="mt-6"><ProductGrid key={cat ?? "all"} products={list} brands={data.brands} /></div>
    </div>
  );
}
