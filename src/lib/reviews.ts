import { queryOptions } from "@tanstack/react-query";
import { supabase } from "./supabase";

// Reviews are files in the shared "product-images" bucket. The folder says which kind they are,
// so no table or schema change is needed: customer reviews at the root, factory ones in a subfolder.
export const REVIEWS_PREFIX = "shenlong-reviews";
export type ReviewKind = "customer" | "factory";
export type Review = { name: string; path: string; url: string; kind: ReviewKind; video: boolean; createdAt: string | null };

export const REVIEW_KINDS: { kind: ReviewKind; title: string; blurb: string }[] = [
  { kind: "customer", title: "Received by customers", blurb: "Photos and messages customers sent us after their parcel arrived." },
  { kind: "factory", title: "From our factory", blurb: "Photos and videos taken by our team at the factory and warehouse before shipping." },
];

export function reviewFolder(kind: ReviewKind): string {
  return kind === "factory" ? `${REVIEWS_PREFIX}/factory` : REVIEWS_PREFIX;
}

export function isVideoFile(name: string): boolean {
  return /\.(mp4|webm|mov|m4v)$/i.test(name);
}

async function listKind(kind: ReviewKind): Promise<Review[]> {
  const folder = reviewFolder(kind);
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
      };
    });
}

export async function fetchReviews(): Promise<Review[]> {
  const [customer, factory] = await Promise.all([listKind("customer"), listKind("factory")]);
  return [...customer, ...factory];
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
