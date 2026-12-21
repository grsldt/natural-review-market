import { useMemo, useState } from "react";
import type { Brand, Product } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";

const PAGE = 24;

export function ProductGrid({ products, brands }: { products: Product[]; brands: Brand[] }) {
  const [shown, setShown] = useState(PAGE);
  const brandById = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands]);
  if (!products.length) return <p className="py-20 text-center text-muted-foreground">No products found.</p>;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.slice(0, shown).map((p, i) => <ProductCard key={p.id} product={p} brand={brandById.get(p.brand_id)} priority={i < 4} />)}
      </div>
      {shown < products.length && (
        <div className="mt-10 text-center">
          <button onClick={() => setShown((n) => n + PAGE)} className="border border-foreground px-8 py-3 font-display text-sm hover:bg-foreground hover:text-background">
            Load more ({products.length - shown} left)
          </button>
        </div>
      )}
    </>
  );
}
