import { supabase } from "./supabase";
import type { Brand, Catalog, Category, Product } from "./catalog";
import type { Offer } from "./offers";

// Products, brands and categories that belong to this storefront only.
// The shared tables are read by the owner's other storefronts with no filter, so anything added
// here is kept out of them: it lives in one JSON file in storage that only this site reads.
// Every save writes a new dated file (the newest one wins), so a save never overwrites data
// and the previous versions stay as backups.
export const OWN_PREFIX = "onikaze";
const BUCKET = "product-images";
const DIR = `${OWN_PREFIX}/catalog`;
const KEEP_VERSIONS = 10;

export type OwnCatalog = { brands: Brand[]; categories: Category[]; products: Product[]; offers?: Offer[] };

export function emptyOwnCatalog(): OwnCatalog {
  return { brands: [], categories: [], products: [] };
}

export function ownImagePath(productId: string, fileName: string): string {
  return `${OWN_PREFIX}/products/${productId}/${fileName}`;
}

async function versions(): Promise<string[]> {
  const { data, error } = await supabase.storage.from(BUCKET).list(DIR, { limit: 100, sortBy: { column: "name", order: "desc" } });
  if (error) throw error;
  return (data ?? [])
    .filter((f) => f.id && f.name.endsWith(".json"))
    .map((f) => f.name)
    .sort()
    .reverse();
}

function parse(raw: unknown): OwnCatalog {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<OwnCatalog>;
  return {
    brands: Array.isArray(o.brands) ? o.brands : [],
    categories: Array.isArray(o.categories) ? o.categories : [],
    products: Array.isArray(o.products) ? o.products : [],
    ...(Array.isArray(o.offers) ? { offers: o.offers } : {}),
  };
}

// Throws when the file cannot be read, so a save never starts from a wrongly empty list.
export async function readOwnCatalog(): Promise<OwnCatalog> {
  const [latest] = await versions();
  if (!latest) return emptyOwnCatalog();
  const url = supabase.storage.from(BUCKET).getPublicUrl(`${DIR}/${latest}`).data.publicUrl;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not read this site's own products (${res.status})`);
  return parse(await res.json());
}

// For visitors: a hiccup here must not take the shop down, the shared catalog still shows.
export async function fetchOwnCatalog(): Promise<OwnCatalog> {
  try {
    return await readOwnCatalog();
  } catch {
    return emptyOwnCatalog();
  }
}

async function write(catalog: OwnCatalog): Promise<void> {
  const body = new Blob([JSON.stringify(catalog)], { type: "application/json" });
  const { error } = await supabase.storage.from(BUCKET).upload(`${DIR}/${Date.now()}.json`, body, { contentType: "application/json", upsert: false });
  if (error) throw error;
  try {
    const old = (await versions()).slice(KEEP_VERSIONS);
    if (old.length) await supabase.storage.from(BUCKET).remove(old.map((n) => `${DIR}/${n}`));
  } catch {
    // Old versions are only backups; failing to tidy them is harmless.
  }
}

// Saves run one after another, each starting from the newest file, so quick clicks cannot lose a change.
let queue: Promise<unknown> = Promise.resolve();

export function updateOwnCatalog(change: (current: OwnCatalog) => OwnCatalog): Promise<OwnCatalog> {
  const run = queue.then(async () => {
    const next = change(await readOwnCatalog());
    await write(next);
    return next;
  });
  queue = run.catch(() => undefined);
  return run;
}

export function saveOwnProduct(product: Product): Promise<OwnCatalog> {
  return updateOwnCatalog((c) => ({ ...c, products: [product, ...c.products.filter((x) => x.id !== product.id)] }));
}

export async function deleteOwnProduct(product: Product): Promise<void> {
  await updateOwnCatalog((c) => ({ ...c, products: c.products.filter((x) => x.id !== product.id) }));
  const files = product.images.map((i) => i.url).filter((u) => u.startsWith(`storage://${OWN_PREFIX}/`)).map((u) => u.replace("storage://", ""));
  if (files.length) await supabase.storage.from(BUCKET).remove(files);
}

const newestFirst = (a: Product, b: Product) => (b.created_at ?? "").localeCompare(a.created_at ?? "");

// This site's own items are flagged and listed first (they are the newest); shared items are untouched.
export function mergeCatalog(shared: Catalog, own: OwnCatalog): Catalog {
  return {
    products: [...[...own.products].sort(newestFirst).map((p) => ({ ...p, own: true })), ...shared.products],
    brands: [...shared.brands, ...own.brands.map((b) => ({ ...b, own: true }))],
    categories: [...shared.categories, ...own.categories.map((c) => ({ ...c, own: true }))],
  };
}
