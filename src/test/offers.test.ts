import { describe, expect, it } from "vitest";
import { cartSubtotalUsd, catalogOffers, defaultOffers, offerLabel, offerSchema, qualifiesForShipping } from "@/lib/offers";
import type { Product } from "@/lib/catalog";

describe("ONIKAZE offers", () => {
  it("counts quantities and only promises free shipping for fully priced USD carts", () => {
    const product: Product = { id: "p", title: "Test", price: 35, currency: "USD", whatsapp_only: false, brand_id: "b", category_id: "c", description: null, price_label: null, created_at: "2026-12-01", sort_order: 0, images: [], sizes: [], colors: [] };
    const items = [{ id: "p", qty: 2 }];
    expect(cartSubtotalUsd(items, new Map([["p", product]]))).toBe(70);
    for (const modified of [{ ...product, currency: "EUR" }, { ...product, price: null }, { ...product, whatsapp_only: true }]) {
      expect(cartSubtotalUsd(items, new Map([["p", modified]]))).toBeNull();
    }
    expect(cartSubtotalUsd(items, new Map())).toBeNull();
    expect(cartSubtotalUsd([], new Map([["p", product]]))).toBeNull();
  });
  it("introduces the owner's free shipping offer at 70 USD", () => {
    expect(catalogOffers({})).toEqual(defaultOffers());
    expect(defaultOffers()[0]?.minimum).toBe(70);
    expect(offerLabel(defaultOffers()[0]!)).toBe("Free shipping on orders $70+");
  });
  it("qualifies at 70 USD or more, not below or with an unknown total", () => {
    const offer = defaultOffers()[0]!;
    expect(qualifiesForShipping(offer, 69.99)).toBe(false);
    expect(qualifiesForShipping(offer, 70)).toBe(true);
    expect(qualifiesForShipping(offer, 80)).toBe(true);
    expect(qualifiesForShipping(offer, null)).toBe(false);
  });
  it("uses the admin's updated threshold and hides deactivated offers", () => {
    const offer = { ...defaultOffers()[0]!, minimum: 100 };
    expect(qualifiesForShipping(offer, 70)).toBe(false);
    expect(qualifiesForShipping(offer, 100)).toBe(true);
    expect(qualifiesForShipping({ ...offer, active: false }, 100)).toBe(false);
  });
  it("does not recreate deleted offers on reload", () => {
    expect(catalogOffers({ offers: [] })).toEqual([]);
  });
  it("keeps announcements distinct from shipping rules", () => {
    const offer = { ...defaultOffers()[0]!, title: "New collection", type: "announcement" as const };
    expect(offerLabel(offer)).toBe("New collection");
    expect(qualifiesForShipping(offer, 100)).toBe(false);
  });
  it("rejects invalid thresholds", () => {
    expect(offerSchema.safeParse({ ...defaultOffers()[0]!, minimum: -1 }).success).toBe(false);
    expect(offerSchema.safeParse({ ...defaultOffers()[0]!, minimum: NaN }).success).toBe(false);
  });
});