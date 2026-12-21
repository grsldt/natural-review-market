import { Link } from "@tanstack/react-router";
import { type Brand, type Product, brandLabel, priceText, productHandle, thumbUrl } from "@/lib/catalog";
import { WatermarkedImage } from "./WatermarkedImage";

export function ProductCard({ product, brand, priority = false }: { product: Product; brand?: Brand | undefined; priority?: boolean }) {
  const img = product.images[0];
  return (
    <Link to="/products/$handle" params={{ handle: productHandle(product) }} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-muted">
        {img ? (
          <WatermarkedImage src={thumbUrl(img.url, 600)} alt={`${brand ? brandLabel(brand.name) + " " : ""}${product.title}`} loading={priority ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted-foreground">No photo yet</div>
        )}
        <span className="absolute left-2 top-2 rounded-sm bg-background px-2 py-0.5 text-[11px] font-semibold">1:1</span>
      </div>
      <div className="mt-2">
        {brand && <p className="text-xs text-muted-foreground">{brandLabel(brand.name)}</p>}
        <h3 className="line-clamp-1 font-medium group-hover:underline">{product.title}</h3>
        <p className={`text-sm font-semibold ${priceText(product).includes("WhatsApp") ? "text-whatsapp" : ""}`}>{priceText(product)}</p>
      </div>
    </Link>
  );
}
