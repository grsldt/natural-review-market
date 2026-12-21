import { queryOptions } from "@tanstack/react-query";
import { supabase } from "./supabase";

// Reviews are files in the "product-images" bucket; the folder says which kind they are, so no table is needed.
// New reviews go to this site's own folders, which the owner's other storefronts never read.
// The older customer reviews sit in a folder shared with another storefront: they are still shown here,
// but nothing new is ever written there.
export const REVIEWS_PREFIX = "onikaze/reviews";
export const SHARED_REVIEWS_FOLDER = "shenlong-reviews";
export type ReviewKind = "customer" | "factory" | "proof" | "haul";
export type Review = { name: string; path: string; url: string; kind: ReviewKind; video: boolean; createdAt: string | null; shared: boolean };

export const REVIEW_KINDS: { kind: ReviewKind; title: string; blurb: string }[] = [
  { kind: "factory", title: "From our factory", blurb: "Photos and videos taken by our team at the factory and warehouse before shipping." },
  { kind: "proof", title: "Factory proof", blurb: "Our factory name, shown in photos taken on site." },
  { kind: "haul", title: "Customer hauls", blurb: "Customers sharing their unboxing and the items they received." },
  { kind: "customer", title: "Received by customers", blurb: "Photos and messages customers sent us after their parcel arrived." },
];

export function reviewFolder(kind: ReviewKind): string {
  return `${REVIEWS_PREFIX}/${kind}`;
}

export function isVideoFile(name: string): boolean {
  return /\.(mp4|webm|mov|m4v)$/i.test(name);
}

async function listFolder(folder: string, kind: ReviewKind, shared: boolean): Promise<Review[]> {
  const { data, error } = await supabase.storage
    .from("product-images")
    .list(folder, { limit: 500, sortBy: { column: "created_at", order: "desc" } });
  if (error) return [];
  return (data ?? [])
    .filter((f) => f.name && !f.name.startsWith(".") && f.id)
    .map((f) => {
      const path = `${folder}/${f.name}`;
      return {
        name: f.name,
        path,
        url: supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl,
        kind,
        video: isVideoFile(f.name),
        createdAt: f.created_at ?? null,
        shared,
      };
    });
}

export function newestReviewsFirst(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export async function fetchReviews(): Promise<Review[]> {
  const [customer, older, factory, haul, proof] = await Promise.all([
    listFolder(reviewFolder("customer"), "customer", false),
    listFolder(SHARED_REVIEWS_FOLDER, "customer", true),
    listFolder(reviewFolder("factory"), "factory", false),
    listFolder(reviewFolder("haul"), "haul", false),
    listFolder(reviewFolder("proof"), "proof", false),
  ]);
  return [...newestReviewsFirst([...customer, ...older]), ...factory, ...proof, ...haul];
}

export const reviewsQuery = () => queryOptions({ queryKey: ["reviews"], queryFn: fetchReviews, staleTime: 5 * 60_000 });

export function reviewsOfKind(reviews: Review[], kind: ReviewKind): Review[] {
  return reviews.filter((r) => r.kind === kind);
}

export async function uploadReview(file: File, kind: ReviewKind): Promise<void> {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${reviewFolder(kind)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { upsert: false, ...(file.type ? { contentType: file.type } : {}) });
  if (error) throw error;
}

export async function deleteReview(path: string): Promise<void> {
  const { error } = await supabase.storage.from("product-images").remove([path]);
  if (error) throw error;
}
