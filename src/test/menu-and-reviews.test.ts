import { describe, expect, it } from "vitest";
import { brandLabel, buildNav, latestArrivals, type Brand, type Category } from "@/lib/catalog";
import { REVIEW_KINDS, SHARED_REVIEWS_FOLDER, isVideoFile, reviewFolder, reviewsOfKind } from "@/lib/reviews";
import { OWN_PREFIX, mergeCatalog, ownImagePath } from "@/lib/own";

const brand = (id: string, name: string): Brand => ({ id, name, slug: id, sort_order: 0 });
const cat = (id: string, brand_id: string, name: string): Category => ({ id, brand_id, name, slug: id, sort_order: 0 });

describe("menu", () => {
  it("lists under each category only the brands that have products in it", () => {
    const nav = buildNav(
      [brand("nike", "nike"), brand("nb", "new_balance"), brand("gucci", "gucci")],
      [cat("c1", "nike", "shoes"), cat("c2", "nb", "shoes"), cat("c3", "gucci", "bag"), cat("c4", "gucci", "shoes")],
      [
        { brand_id: "nike", category_id: "c1" },
        { brand_id: "nike", category_id: "c1" },
        { brand_id: "nb", category_id: "c2" },
        { brand_id: "gucci", category_id: "c3" },
      ],
    );
    expect(nav.map((g) => g.slug)).toEqual(["sneakers", "bags"]);
    expect(nav[0]?.brands).toEqual([
      { slug: "nb", name: "New Balance", count: 1 },
      { slug: "nike", name: "Nike", count: 2 },
    ]);
    expect(nav[1]?.brands.map((b) => b.name)).toEqual(["Gucci"]);
  });

  it("tidies hand-typed brand names", () => {
    expect(brandLabel("THe north face")).toBe("The North Face");
    expect(brandLabel("UGG")).toBe("UGG");
  });
});

describe("reviews", () => {
  it("shows factory, then factory proof, then hauls and received customer reviews", () => {
    expect(REVIEW_KINDS.map((kind) => kind.kind)).toEqual(["factory", "proof", "haul", "customer"]);
  });
  it("keeps factory proof separate from all other reviews", () => {
    const reviews = REVIEW_KINDS.map(({ kind }) => ({ name: kind, path: reviewFolder(kind), url: kind, kind, video: false, createdAt: null, shared: false }));
    expect(reviewFolder("proof")).toBe("onikaze/reviews/proof");
    expect(reviewsOfKind(reviews, "proof").map((review) => review.kind)).toEqual(["proof"]);
    expect(reviewsOfKind(reviews, "factory").map((review) => review.kind)).toEqual(["factory"]);
    expect(new Set(reviews.map((review) => review.path)).size).toBe(4);
  });
  it("keeps customer hauls separate from factory and customer reviews", () => {
    expect(REVIEW_KINDS.map((k) => k.kind)).toContain("haul");
    expect(reviewFolder("haul")).toBe("onikaze/reviews/haul");
    expect(reviewFolder("haul")).not.toBe(reviewFolder("customer"));
    const reviews = ["haul", "factory", "customer"].map((kind) => ({ name: kind, path: kind, url: kind, kind: kind as "haul" | "factory" | "customer", video: true, createdAt: null, shared: false }));
    expect(reviewsOfKind(reviews, "haul").map((r) => r.path)).toEqual(["haul"]);
  });
  it("keeps factory and customer reviews in separate folders", () => {
    expect(reviewFolder("customer")).not.toBe(reviewFolder("factory"));
  });

  it("recognises videos by file name", () => {
    expect(isVideoFile("clip.MP4")).toBe(true);
    expect(isVideoFile("photo.png")).toBe(false);
  });
});

describe("content added on this site stays on this site", () => {
  it("never puts a new review in the folder the other sites read", () => {
    for (const kind of ["customer", "factory", "proof", "haul"] as const) {
      expect(reviewFolder(kind).startsWith(SHARED_REVIEWS_FOLDER)).toBe(false);
      expect(reviewFolder(kind).startsWith(`${OWN_PREFIX}/`)).toBe(true);
    }
  });

  it("stores photos of a new product in this site's own folder", () => {
    expect(ownImagePath("p1", "a.jpg").startsWith(`${OWN_PREFIX}/`)).toBe(true);
  });

  it("shows this site's own products first, next to the shared ones, and flags them", () => {
    const product = (id: string, created_at: string) => ({
      id, brand_id: "nike", category_id: "c1", title: id, description: null, price: 50, price_label: null,
      currency: "USD", whatsapp_only: false, sort_order: 0, created_at, images: [], sizes: [], colors: [],
    });
    const merged = mergeCatalog(
      { products: [product("shared", "2026-01-01")], brands: [brand("nike", "nike")], categories: [cat("c1", "nike", "shoes")] },
      { products: [product("old-own", "2026-02-01"), product("new-own", "2026-03-01")], brands: [brand("mine", "mine")], categories: [] },
    );
    expect(merged.products.map((p) => p.id)).toEqual(["new-own", "old-own", "shared"]);
    expect(merged.products.map((p) => p.own === true)).toEqual([true, true, false]);
    expect(merged.brands.find((b) => b.id === "mine")?.own).toBe(true);
    expect(merged.brands.find((b) => b.id === "nike")?.own).toBeUndefined();
  });
});


describe("new arrivals", () => {
  it("shows only the four newest added products regardless of catalog order or photos", () => {
    const products = [2, 5, 1, 4, 3, 6].map((day) => ({ id: String(day), brand_id: "b", category_id: "c", title: String(day), description: null, price: null, price_label: null, currency: "USD", whatsapp_only: false, sort_order: 0, created_at: `2026-01-0${day}`, images: [], sizes: [], colors: [] }));
    expect(latestArrivals(products).map((p) => p.id)).toEqual(["6", "5", "4", "3"]);
    expect(products.map((p) => p.id)).toEqual(["2", "5", "1", "4", "3", "6"]);
  });
});
