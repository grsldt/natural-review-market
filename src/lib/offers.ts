import { queryOptions } from "@tanstack/react-query";
import { readOwnCatalog, updateOwnCatalog } from "./own";
import { supabase } from "./supabase";
import { z } from "zod";
import type { Product } from "./catalog";

export const offerSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500),
  type: z.enum(["free_shipping", "announcement"]),
  minimum: z.number().finite().min(0).max(1_000_000),
  active: z.boolean(),
});
export type Offer = z.infer<typeof offerSchema>;

export function defaultOffers(): Offer[] {
  return [{ id: "free-shipping-70", title: "Free shipping", description: "", type: "free_shipping", minimum: 70, active: true }];
}

// Missing means an older catalog; an explicitly empty list means the owner deleted all offers.
export function catalogOffers(catalog: { offers?: Offer[] }): Offer[] {
  if (!catalog.offers) return defaultOffers();
  return catalog.offers.flatMap((raw) => {
    const parsed = offerSchema.safeParse(raw);
    return parsed.success ? [parsed.data] : [];
  });
}

export function offerLabel(offer: Offer): string {
  return offer.type === "free_shipping" ? `${offer.title} on orders $${offer.minimum}+` : offer.title;
}

export function qualifiesForShipping(offer: Offer, subtotalUsd: number | null): boolean {
  return offer.active && offer.type === "free_shipping" && subtotalUsd !== null && subtotalUsd >= offer.minimum;
}

export function cartSubtotalUsd(items: { id: string; qty: number }[], products: Map<string, Product>): number | null {
  if (!items.length) return null;
  let cents = 0;
  for (const item of items) {
    const product = products.get(item.id);
    if (!product || product.currency !== "USD" || product.price === null || product.whatsapp_only || !Number.isFinite(product.price) || product.price < 0 || !Number.isInteger(item.qty) || item.qty < 1) return null;
    cents += Math.round(product.price * 100) * item.qty;
  }
  return cents / 100;
}

export async function fetchOffers(): Promise<Offer[]> {
  return catalogOffers(await readOwnCatalog());
}
export const offersQuery = () => queryOptions({ queryKey: ["offers"], queryFn: fetchOffers, staleTime: 30_000 });

async function requireAdmin() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Please sign in as an admin to manage offers.");
  const roles = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  if (roles.error || !roles.data?.some((row: { role: string }) => row.role === "admin")) throw new Error("Admin access required.");
  // Storage permissions also enforce access on each write, as for the own product catalog.
}

export async function saveOffer(input: Offer): Promise<void> {
  const offer = offerSchema.parse(input);
  await requireAdmin();
  await updateOwnCatalog((catalog) => {
    const offers = catalogOffers(catalog);
    const exists = offers.some((item) => item.id === offer.id);
    return { ...catalog, offers: exists ? offers.map((item) => item.id === offer.id ? offer : item) : [...offers, offer] };
  });
}

export async function deleteOffer(id: string): Promise<void> {
  await requireAdmin();
  await updateOwnCatalog((catalog) => ({ ...catalog, offers: catalogOffers(catalog).filter((item) => item.id !== id) }));
}