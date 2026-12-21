import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { supabase } from "./supabase";
import { GROUPS, groupForCategory } from "./groups";
import { fetchOwnCatalog, mergeCatalog } from "./own";

// `own` marks what was added on this site only (see own.ts); everything else is shared with the other storefronts.
export type Brand = { id: string; name: string; slug: string; sort_order: number; own?: boolean };
export type Category = { id: string; brand_id: string; name: string; slug: string; sort_order: number; own?: boolean };
export type ProductImage = { id: string; product_id: string; url: string; sort_order: number };
export type ProductColor = { id: string; name: string; hex: string | null; sort_order?: number };
export type ProductSize = { id: string; size: string; sort_order?: number };
export type Product = {
  id: string;
  brand_id: string;
  category_id: string;
  title: string;
  description: string | null;
  price: number | null;
  price_label: string | null;
  currency: string;
  whatsapp_only: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
  own?: boolean;
  images: ProductImage[];
  sizes: ProductSize[];
  colors: ProductColor[];
};

// Legacy rows store paths relative to the shared "catalog" bucket.
const IMAGE_BASE = `${import.meta.env["VITE_SUPABASE_URL"] as string}/storage/v1/object/public/catalog/`;

export function imageUrl(url: string | undefined): string {
  if (!url) return "";
  if (/^(https?:|data:)/.test(url)) return url;
  if (url.startsWith("storage://")) {
    return supabase.storage.from("product-images").getPublicUrl(url.replace("storage://", "")).data.publicUrl;
  }
  return IMAGE_BASE + url.split("/").map(encodeURIComponent).join("/");
}

export function thumbUrl(url: string | undefined, width = 600): string {
  const full = imageUrl(url);
  const m = full.match(/^(https?:\/\/[^/]+)\/storage\/v1\/object\/public\/([^?]+)(\?.*)?$/);
  if (m) return `${m[1]}/storage/v1/render/image/public/${m[2]}?width=${width}&quality=75&resize=contain`;
  return full;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const UUID_RE = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function productHandle(p: { id: string; title: string }): string {
  const s = slugify(p.title);
  return s ? `${s}-${p.id}` : p.id;
}

export function idFromHandle(handle: string): string | null {
  return handle.match(UUID_RE)?.[1] ?? null;
}

export function formatPrice(price: number | null | undefined, currency = "USD"): string {
  if (price == null) return "";
  if (currency === "EUR") return `${price}€`;
  return `${currency === "USD" ? "$" : currency + " "}${price}`;
}

export function priceText(p: Product): string {
  if (p.whatsapp_only) return "Price on WhatsApp";
  if (p.price_label) return p.price_label;
  return p.price != null ? formatPrice(p.price, p.currency) : "Ask on WhatsApp";
}

export function seoDescription(p: Product, brand?: Brand, category?: Category): string {
  if (p.description && p.description.trim().length > 40) return p.description.trim().slice(0, 158);
  const type = groupForCategory(category?.name).name.toLowerCase();
  return `${p.title}${brand ? ` by ${brand.name}` : ""} – 1:1 premium quality ${type}, quality-checked and shipped worldwide from China with tracking. Order on WhatsApp.`.slice(0, 160);
}

const PRODUCT_SELECT =
  "*, images:product_images(id, product_id, url, sort_order), sizes:product_sizes(id, size, sort_order), colors:product_colors(id, name, hex, sort_order)";

function normalize(p: Record<string, unknown>): Product {
  const raw = p as unknown as Product;
  const bySort = <T extends { sort_order?: number }>(a: T, b: T) => (a.sort_order ?? 0) - (b.sort_order ?? 0);
  return {
    ...raw,
    price: raw.price == null ? null : Number(raw.price),
    images: [...(raw.images ?? [])].sort(bySort),
    sizes: [...(raw.sizes ?? [])].sort(bySort),
    colors: [...(raw.colors ?? [])].sort(bySort),
  };
}

async function fetchSharedProducts(): Promise<Product[]> {
  const pageSize = 1000;
  const out: Product[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .order("sort_order")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = (data ?? []) as Record<string, unknown>[];
    out.push(...rows.map(normalize));
    if (rows.length < pageSize) break;
  }
  return out;
}

export async function fetchProduct(id: string): Promise<Product | null> {
  const [{ data, error }, own] = await Promise.all([
    supabase.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle(),
    fetchOwnCatalog(),
  ]);
  const mine = own.products.find((p) => p.id === id);
  if (mine) return { ...mine, own: true };
  if (error) throw error;
  return data ? normalize(data as Record<string, unknown>) : null;
}

async function fetchSharedBrands(): Promise<Brand[]> {
  const { data, error } = await supabase.from("brands").select("*").order("sort_order").order("name");
  if (error) throw error;
  return (data ?? []) as Brand[];
}

async function fetchSharedCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from("categories").select("*").order("sort_order").order("name");
  if (error) throw error;
  return (data ?? []) as Category[];
}

export type Catalog = { products: Product[]; brands: Brand[]; categories: Category[] };

// Everything this site shows: the shared catalog plus what was added on this site only.
export async function fetchCatalog(): Promise<Catalog> {
  const [products, brands, categories, own] = await Promise.all([fetchSharedProducts(), fetchSharedBrands(), fetchSharedCategories(), fetchOwnCatalog()]);
  return mergeCatalog({ products, brands, categories }, own);
}

export async function fetchAllProducts(): Promise<Product[]> {
  return (await fetchCatalog()).products;
}

export async function fetchBrands(): Promise<Brand[]> {
  const [brands, own] = await Promise.all([fetchSharedBrands(), fetchOwnCatalog()]);
  return mergeCatalog({ products: [], brands, categories: [] }, own).brands;
}

export async function fetchCategories(): Promise<Category[]> {
  const [categories, own] = await Promise.all([fetchSharedCategories(), fetchOwnCatalog()]);
  return mergeCatalog({ products: [], brands: [], categories }, own).categories;
}

export const catalogQuery = () =>
  queryOptions({
    queryKey: ["catalog"],
    queryFn: async (): Promise<Catalog> => {
      return fetchCatalog();
    },
    staleTime: 5 * 60_000,
  });

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["product", id],
    queryFn: async () => {
      const p = await fetchProduct(id);
      if (!p) throw notFound();
      return p;
    },
    staleTime: 5 * 60_000,
  });

export function defaultSizesFor(categoryName?: string | null): string[] {
  const g = groupForCategory(categoryName).slug;
  if (g === "sneakers") return ["39", "40", "41", "42", "43", "44", "45", "46"];
  if (["tops", "knitwear", "outerwear", "bottoms", "sets"].includes(g)) return ["XS", "S", "M", "L", "XL", "XXL"];
  return [];
}

// Brand names are typed by hand in the shared catalog ("new_balance", "THe north face").
// Tidy them for display only; the stored names and slugs are never changed.
const BRAND_LABELS: Record<string, string> = {
  cdg: "CDG",
  offwhite: "Off-White",
  pantagonia: "Patagonia",
  perfum: "Perfume",
  arcteryx: "Arc'teryx",
  "loro piano": "Loro Piana",
  "acne studio": "Acne Studios",
  "yves st laurent": "Yves Saint Laurent",
};

export function brandLabel(name: string): string {
  const clean = name.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const fixed = BRAND_LABELS[clean.toLowerCase()];
  if (fixed) return fixed;
  return clean
    .split(" ")
    .map((w) => (w.length <= 4 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
}

export type NavBrand = { slug: string; name: string; count: number };
export type NavGroup = { slug: string; name: string; count: number; brands: NavBrand[] };
type ProductRef = { brand_id: string; category_id: string };

// Menu structure: each category lists the brands that really have products in it.
export function buildNav(brands: Brand[], categories: Category[], products: ProductRef[]): NavGroup[] {
  const groupOfCategory = new Map(categories.map((c) => [c.id, groupForCategory(c.name).slug]));
  const brandById = new Map(brands.map((b) => [b.id, b]));
  const counts = new Map<string, Map<string, number>>();
  for (const p of products) {
    const group = groupOfCategory.get(p.category_id);
    if (!group || !brandById.has(p.brand_id)) continue;
    const perBrand = counts.get(group) ?? new Map<string, number>();
    perBrand.set(p.brand_id, (perBrand.get(p.brand_id) ?? 0) + 1);
    counts.set(group, perBrand);
  }
  return GROUPS.flatMap((g) => {
    const perBrand = counts.get(g.slug);
    if (!perBrand) return [];
    const list: NavBrand[] = [];
    perBrand.forEach((count, id) => {
      const b = brandById.get(id);
      if (b) list.push({ slug: b.slug, name: brandLabel(b.name), count });
    });
    list.sort((a, b) => a.name.localeCompare(b.name));
    return [{ slug: g.slug, name: g.name, count: list.reduce((n, b) => n + b.count, 0), brands: list }];
  });
}

async function fetchProductRefs(): Promise<ProductRef[]> {
  const pageSize = 1000;
  const out: ProductRef[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from("products").select("brand_id, category_id").range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = (data ?? []) as ProductRef[];
    out.push(...rows);
    if (rows.length < pageSize) break;
  }
  return out;
}

// The menu is on every page, so a catalog hiccup must not take the page down: fall back to no menu data.
export const navQuery = () =>
  queryOptions({
    queryKey: ["nav"],
    queryFn: async (): Promise<NavGroup[]> => {
      try {
        const [brands, categories, refs, own] = await Promise.all([fetchSharedBrands(), fetchSharedCategories(), fetchProductRefs(), fetchOwnCatalog()]);
        const all = mergeCatalog({ products: [], brands, categories }, own);
        return buildNav(all.brands, all.categories, [...refs, ...all.products]);
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60_000,
  });

export function latestArrivals(products: Product[]): Product[] {
  return [...products].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")).slice(0, 4);
}
