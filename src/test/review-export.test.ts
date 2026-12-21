import { describe, expect, it, vi } from "vitest";
import { unzipSync } from "fflate";
import { exportReviewPhotos } from "@/lib/review-export";
import type { Review } from "@/lib/reviews";

const mark = vi.hoisted(() => vi.fn(async () => "data:image/jpeg;base64,AQID"));
vi.mock("@/lib/watermark", () => ({ watermarkedPhoto: mark, photoBytes: () => new Uint8Array([1, 2, 3]) }));

const review = (name: string, video = false): Review => ({ name, video, path: `shared/${name}`, url: `https://example.com/${name}`, kind: "customer", shared: true, createdAt: null });
describe("review photo ZIP export", () => {
  it("exports all photos with unique filenames and no videos", async () => {
    const progress = vi.fn();
    const archive = await exportReviewPhotos([review("same.jpg"), review("same.jpg"), review("clip.mp4", true)], progress);
    const bytes = await new Promise<Uint8Array>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer)); reader.onerror = reject; reader.readAsArrayBuffer(archive); });
    const files = unzipSync(bytes);
    expect(Object.keys(files)).toEqual(["001-onikaze-same.jpg", "002-onikaze-same.jpg"]);
    expect(Array.from(files["001-onikaze-same.jpg"]!)).toEqual([1, 2, 3]);
    expect(mark).toHaveBeenCalledWith("https://example.com/same.jpg", undefined, 2400);
    expect(progress).toHaveBeenLastCalledWith(2, 2);
    expect(archive.type).toBe("application/zip");
  });
  it("does not offer an empty ZIP when there are no photos", async () => {
    await expect(exportReviewPhotos([review("video.mp4", true)], vi.fn())).rejects.toThrow("No review photos");
  });
});