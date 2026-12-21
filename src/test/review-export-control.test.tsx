import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewPhotoExport } from "@/components/admin/ReviewPhotoExport";
import type { Review } from "@/lib/reviews";

const exportPhotos = vi.hoisted(() => vi.fn(async () => new Blob(["test archive"], { type: "application/zip" })));
vi.mock("@/lib/review-export", () => ({ exportReviewPhotos: exportPhotos }));
const review: Review = { name: "photo.jpg", url: "https://example.com/a.jpg", path: "shared/a.jpg", kind: "customer", video: false, shared: true, createdAt: null };
beforeEach(() => {
  vi.stubGlobal("URL", class extends URL { static override createObjectURL() { return "blob:test-archive"; } static override revokeObjectURL() {} });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
describe("admin review photo download", () => {
  it("prepares first, then offers a separate direct download click", async () => {
    render(<ReviewPhotoExport reviews={[review]} kind="customer" />);
    expect(screen.queryByRole("link", { name: "Download watermarked photos" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Prepare watermarked photos (1)" }));
    const download = await screen.findByRole("link", { name: "Download watermarked photos" });
    expect(download).toHaveAttribute("href", "blob:test-archive");
    expect(download).toHaveAttribute("download", "onikaze-customer-photos.zip");
    expect(exportPhotos).toHaveBeenCalledWith([review], expect.any(Function));
  });
  it("does not offer an old archive for a changed review selection", async () => {
    const view = render(<ReviewPhotoExport reviews={[review]} kind="customer" />);
    fireEvent.click(screen.getByRole("button", { name: "Prepare watermarked photos (1)" }));
    await screen.findByRole("link", { name: "Download watermarked photos" });
    view.rerender(<ReviewPhotoExport reviews={[{ ...review, url: "https://example.com/b.jpg" }]} kind="customer" />);
    expect(screen.queryByRole("link", { name: "Download watermarked photos" })).not.toBeInTheDocument();
  });
});