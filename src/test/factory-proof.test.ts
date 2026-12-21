import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchReviews, reviewsOfKind, uploadReview } from "@/lib/reviews";

const storage = vi.hoisted(() => ({
  list: vi.fn(),
  upload: vi.fn(),
  getPublicUrl: vi.fn((path: string) => ({ data: { publicUrl: `https://example.com/${path}` } })),
  from: vi.fn(),
}));
vi.mock("@/lib/supabase", () => ({ supabase: { storage: { from: storage.from } } }));

beforeEach(() => {
  vi.clearAllMocks();
  storage.from.mockReturnValue(storage);
  storage.upload.mockResolvedValue({ error: null });
  storage.list.mockImplementation(async () => ({ data: [{ id: "test", name: "photo.jpg", created_at: "2026-12-21T17:00:00Z" }], error: null }));
});

describe("factory proof storage", () => {
  it("loads proof from its own folder without mixing it with factory or customer reviews", async () => {
    const reviews = await fetchReviews();
    expect(storage.list).toHaveBeenCalledWith("onikaze/reviews/proof", expect.any(Object));
    expect(reviewsOfKind(reviews, "proof")).toHaveLength(1);
    expect(reviewsOfKind(reviews, "proof")[0]).toMatchObject({ path: "onikaze/reviews/proof/photo.jpg", kind: "proof", shared: false });
    expect(reviewsOfKind(reviews, "factory").some((review) => review.path.includes("/proof/"))).toBe(false);
    expect(reviewsOfKind(reviews, "customer").some((review) => review.path.includes("/proof/"))).toBe(false);
  });
  it("uploads proof only to this site's dedicated folder", async () => {
    await uploadReview(new File(["test photo"], "proof.jpg", { type: "image/jpeg" }), "proof");
    expect(storage.from).toHaveBeenCalledWith("product-images");
    expect(storage.upload).toHaveBeenCalledTimes(1);
    expect(storage.upload).toHaveBeenCalledWith(expect.stringMatching(/^onikaze\/reviews\/proof\/.+\.jpg$/), expect.any(File), { upsert: false, contentType: "image/jpeg" });
  });
});