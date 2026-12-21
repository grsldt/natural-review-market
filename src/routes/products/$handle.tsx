import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Camera, Plane, ShieldCheck } from "lucide-react";
import { brandLabel, catalogQuery, fetchBrands, fetchCategories, idFromHandle, imageUrl, priceText, productQuery, seoDescription, thumbUrl } from "@/lib/catalog";
import { groupForCategory } from "@/lib/groups";
import { reviewsOfKind, reviewsQuery } from "@/lib/reviews";
import { pageMeta } from "@/lib/seo";
import { whatsappUrl } from "@/lib/brand";
import { useCart } from "@/hooks/useCart";
import { ProductCard } from "@/components/site/ProductCard";
import { ReviewsWall } from "@/components/site/ReviewsWall";
import { WatermarkedImage } from "@/components/site/WatermarkedImage";

export const Route = createFileRoute("/products/$handle")({
  loader: async ({ context, params }) => {
    const id = idFromHandle(params.handle);
    if (!id) throw notFound();
    const [product, brands, categories] = await Promise.all([
      context.queryClient.ensureQueryData(productQuery(id)),
      context.queryClient.ensureQueryData({ queryKey: ["brands"], queryFn: fetchBrands, staleTime: 300_000 }),
      context.queryClient.ensureQueryData({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: 300_000 }),
    ]);
    const brand = brands.find((b) => b.id === product.brand_id);
    const category = categories.find((c) => c.id === product.category_id);
    return {
      id,
      title: product.title,
      brandName: brand ? brandLabel(brand.name) : "",
      brandSlug: brand?.slug ?? "",
      categoryName: category?.name ?? "",
      description: seoDescription(product, brand, category),
      image: imageUrl(product.images[0]?.url),
      price: product.price,
      currency: product.currency,
    };
  },
  head: ({ loaderData: d }) => {
    if (!d) return { meta: pageMeta("Product", "Product not found", { noindex: true }) };
    const name = `${d.brandName ? d.brandName + " " : ""}${d.title}`;
    return {
      meta: pageMeta(`${name} 1:1`, d.description, { type: "product", ...(d.image ? { image: d.image } : {}) }),
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name,
            description: d.description,
            ...(d.image ? { image: [d.image] } : {}),
            ...(d.brandName ? { brand: { "@type": "Brand", name: d.brandName } } : {}),
            ...(d.price != null
              ? { offers: { "@type": "Offer", price: d.price, priceCurrency: d.currency, availability: "https://schema.org/InStock", shippingDetails: { "@type": "OfferShippingDetails", shippingOrigin: { "@type": "DefinedRegion", addressCountry: "CN" } } } }
              : {}),
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="py-32 text-center">
      <p className="font-display text-2xl">Product not found</p>
      <Link to="/shop" className="mt-4 inline-block text-primary underline">Back to shop</Link>
    </div>
  ),
  errorComponent: () => <div className="py-32 text-center">This product didn't load. Please refresh.</div>,
  component: ProductPage,
});

function ProductPage() {
  const d = Route.useLoaderData();
  const { data: p } = useSuspenseQuery(productQuery(d.id));
  const { data: catalog } = useQuery(catalogQuery());
  const { data: allReviews } = useQuery(reviewsQuery());
  const reviews = allReviews ? reviewsOfKind(allReviews, "customer") : undefined;
  const cart = useCart();
  const [active, setActive] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const group = groupForCategory(d.categoryName);
  const img = p.images[active] ?? p.images[0];

  const check = () => {
    if (p.sizes.length && !size) { toast.error("Please choose a size"); return false; }
    if (p.colors.length && !color) { toast.error("Please choose a color"); return false; }
    return true;
  };
  const order = () => {
    if (!check()) return;
    const lines = ["Hi ONIKAZE,", "", "I'd like to order:", `• ${d.brandName ? d.brandName + " – " : ""}${p.title}`];
    if (color) lines.push(`• Color: ${color}`);
    if (size) lines.push(`• Size: ${size}`);
    lines.push(`• Price: ${priceText(p)}`, "", typeof window !== "undefined" ? window.location.href : "");
    window.open(whatsappUrl(lines.join("\n")), "_blank", "noopener");
  };

  const related = (catalog?.products ?? []).filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 4);
  const brandById = new Map((catalog?.brands ?? []).map((b) => [b.id, b]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-6 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/shop" className="hover:text-primary">Shop</Link> / <Link to="/collections/$type" params={{ type: group.slug }} className="hover:text-primary">{group.name}</Link>
        {d.brandSlug && <> / <Link to="/brands/$brand" params={{ brand: d.brandSlug }} className="hover:text-primary">{d.brandName}</Link></>}
      </nav>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="aspect-square bg-muted">
            {img && <WatermarkedImage src={thumbUrl(img.url, 1200)} alt={`${d.brandName} ${p.title}`} fetchPriority="high" className="h-full w-full object-contain" />}
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {p.images.map((im, i) => (
                <button key={im.id} onClick={() => setActive(i)} className={`aspect-square overflow-hidden border-2 ${i === active ? "border-primary" : "border-transparent"}`} aria-label={`Photo ${i + 1}`}>
                  <WatermarkedImage src={thumbUrl(im.url, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          {d.brandName && <p className="text-sm font-medium text-muted-foreground">{d.brandName}</p>}
          <h1 className="font-display text-3xl leading-tight md:text-4xl">{p.title}</h1>
          <p className={`mt-4 font-display text-2xl ${priceText(p).includes("WhatsApp") ? "text-whatsapp" : "text-primary"}`}>{priceText(p)}</p>
          <p className="mt-1 text-sm text-muted-foreground">1:1 premium quality · ships from China</p>

          {p.colors.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold">Color {color && <span className="text-primary">· {color}</span>}</p>
              <div className="flex flex-wrap gap-2">
                {p.colors.map((c) => (
                  <button key={c.id} onClick={() => setColor(c.name)} className={`flex items-center gap-2 border px-3 py-2 text-sm ${color === c.name ? "border-primary" : "border-border"}`}>
                    {c.hex && <span className="h-4 w-4 border border-border" style={{ backgroundColor: c.hex }} />}{c.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {p.sizes.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold">Size</p>
              <div className="flex flex-wrap gap-2">
                {p.sizes.map((s) => (
                  <button key={s.id} onClick={() => setSize(s.size)} className={`min-w-12 border px-3 py-2 font-bold ${size === s.size ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{s.size}</button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <button onClick={order} className="bg-whatsapp py-4 font-display text-base text-white">Order on WhatsApp</button>
            <button onClick={() => { if (check()) { cart.add({ id: p.id, ...(size ? { size } : {}), ...(color ? { color } : {}) }); toast.success("Added to your bag"); } }} className="border border-foreground py-4 font-display text-base hover:bg-foreground hover:text-background">Add to bag</button>
          </div>

          <ul className="mt-8 grid grid-cols-2 gap-3 text-sm">
            <li className="flex gap-2"><BadgeCheck className="h-5 w-5 shrink-0 text-primary" />1:1 materials & details</li>
            <li className="flex gap-2"><Camera className="h-5 w-5 shrink-0 text-primary" />QC photos before shipping</li>
            <li className="flex gap-2"><Plane className="h-5 w-5 shrink-0 text-primary" />Shipped from China, 7–15 days</li>
            <li className="flex gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-primary" />Tracking number included</li>
          </ul>

          <div className="mt-8 space-y-3 border-t border-border pt-6 text-sm text-muted-foreground">
            <h2 className="font-display text-lg text-foreground">About this item</h2>
            {p.description && <p className="whitespace-pre-line text-foreground">{p.description}</p>}
            <p>
              This {d.brandName} {p.title} is a 1:1 premium-grade piece: made to match the original in shape, materials, colors, stitching and logos.
              It is stocked in our warehouse in China and shipped directly to you worldwide. Before dispatch we inspect it and send you real QC photos on <span className="text-whatsapp">WhatsApp</span>.
            </p>
            <Link to="/shipping" className="font-bold text-primary underline">Shipping from China & 1:1 quality explained</Link>
          </div>
        </div>
      </div>

      {reviews && reviews.length > 0 && (
        <section className="mt-20">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-2xl">What customers say</h2>
          </div>
          <ReviewsWall reviews={reviews} layout="strip" />
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-2xl">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} product={r} brand={brandById.get(r.brand_id)} />)}</div>
        </section>
      )}
    </div>
  );
}
