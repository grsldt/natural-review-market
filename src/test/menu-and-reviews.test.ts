import { describe, expect, it } from "vitest";
import { brandLabel, buildNav, type Brand, type Category } from "@/lib/catalog";
import { isVideoFile, reviewFolder } from "@/lib/reviews";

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
  it("keeps factory and customer reviews in separate folders", () => {
    expect(reviewFolder("customer")).not.toBe(reviewFolder("factory"));
  });

  it("recognises videos by file name", () => {
    expect(isVideoFile("clip.MP4")).toBe(true);
    expect(isVideoFile("photo.png")).toBe(false);
  });
});
