import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { brandLabel, catalogQuery } from "@/lib/catalog";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/brands/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery()),
  head: () => ({ meta: pageMeta("All Brands – 1:1 Designer Streetwear", "Every brand we carry in 1:1 premium quality, from sneakers to designer bags. Shipped worldwide from China.") }),
  component: Brands,
});

function Brands() {
  const { data } = useSuspenseQuery(catalogQuery());
  const counts = new Map<string, number>();
  data.products.forEach((p) => counts.set(p.brand_id, (counts.get(p.brand_id) ?? 0) + 1));
  const brands = data.brands.filter((b) => (counts.get(b.id) ?? 0) > 0).map((b) => ({ ...b, name: brandLabel(b.name) })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl md:text-5xl">Brands</h1>
      <div className="mt-8 grid grid-cols-2 gap-px bg-border md:grid-cols-4">
        {brands.map((b) => (
          <Link key={b.id} to="/brands/$brand" params={{ brand: b.slug }} className="flex items-end justify-between gap-2 bg-background p-5 hover:bg-primary hover:text-primary-foreground">
            <span className="min-w-0 truncate font-display text-lg">{b.name}</span>
            <span className="shrink-0 text-xs opacity-70">{counts.get(b.id)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
