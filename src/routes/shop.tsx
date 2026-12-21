import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Search } from "lucide-react";
import { catalogQuery } from "@/lib/catalog";
import { GROUPS } from "@/lib/groups";
import { pageMeta } from "@/lib/seo";
import { ProductGrid } from "@/components/site/ProductGrid";

const searchSchema = z.object({ q: z.string().optional().catch(undefined) });

export const Route = createFileRoute("/shop")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery()),
  head: () => ({ meta: pageMeta("Shop All 1:1 Sneakers & Streetwear", "Browse every 1:1 premium product: sneakers, hoodies, jackets, pants, bags and caps. Shipped worldwide from China with tracking.") }),
  component: Shop,
});

function Shop() {
  const { data } = useSuspenseQuery(catalogQuery());
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const brandName = new Map(data.brands.map((b) => [b.id, b.name.toLowerCase()]));
  const needle = (q ?? "").trim().toLowerCase();
  const list = needle ? data.products.filter((p) => `${p.title} ${brandName.get(p.brand_id) ?? ""}`.toLowerCase().includes(needle)) : data.products;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl md:text-5xl">All products</h1>
      <p className="mt-2 text-muted-foreground">{data.products.length} pieces in 1:1 premium quality, shipped from China.</p>
      <div className="mt-6 flex items-center gap-2 border border-border px-4 focus-within:border-primary">
        <Search className="h-5 w-5 text-muted-foreground" />
        <input
          value={q ?? ""}
          onChange={(e) => navigate({ to: ".", search: e.target.value ? { q: e.target.value } : {}, replace: true })}
          placeholder="Search a product or brand…"
          aria-label="Search products"
          className="w-full bg-transparent py-4 outline-hidden"
        />
      </div>
      <div className="my-6 flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <Link key={g.slug} to="/collections/$type" params={{ type: g.slug }} className="border border-border px-4 py-2 text-sm font-medium hover:border-primary hover:text-primary">{g.name}</Link>
        ))}
      </div>
      <ProductGrid key={needle} products={list} brands={data.brands} />
    </div>
  );
}
