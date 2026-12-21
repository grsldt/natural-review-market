import { zipSync } from "fflate";
import type { Review } from "./reviews";
import { photoBytes, watermarkedPhoto } from "./watermark";

export async function exportReviewPhotos(reviews: Review[], onProgress: (done: number, total: number) => void): Promise<Blob> {
  const photos = reviews.filter((review) => !review.video);
  if (!photos.length) throw new Error("No review photos to export");
  const files: Record<string, Uint8Array> = {};
  // Sequential: keep canvas memory bounded, especially on phones.
  for (const [index, photo] of photos.entries()) {
    const marked = await watermarkedPhoto(photo.url, undefined, 2400);
    const name = photo.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 60);
    files[`${String(index + 1).padStart(3, "0")}-onikaze-${name}.jpg`] = photoBytes(marked);
    onProgress(index + 1, photos.length);
  }
  return new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: "application/zip" });
}