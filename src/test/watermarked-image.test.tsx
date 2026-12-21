import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WatermarkedImage } from "@/components/site/WatermarkedImage";

const mark = vi.hoisted(() => vi.fn(async (source: string) => `data:image/jpeg;base64,${source.endsWith("a.jpg") ? "YQ==" : "Yg=="}`));
vi.mock("@/lib/watermark", () => ({ watermarkedPhoto: mark }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("watermarked photo source handling", () => {
  it("uses the rasterised copy as the actual displayed image source", async () => {
    render(<WatermarkedImage src="https://example.com/a.jpg" alt="Photo" />);
    const image = screen.getByRole("img", { name: "Photo" });
    Object.defineProperty(image, "naturalWidth", { value: 800 });
    fireEvent.load(image);
    await waitFor(() => expect(image).toHaveAttribute("src", "data:image/jpeg;base64,YQ=="));
    expect(image).toHaveAttribute("data-watermarked", "true");
  });
  it("does not show the previous product's marked photo when the source changes", async () => {
    const view = render(<WatermarkedImage src="https://example.com/a.jpg" alt="Photo" />);
    const image = screen.getByRole("img", { name: "Photo" });
    Object.defineProperty(image, "naturalWidth", { value: 800 });
    fireEvent.load(image);
    await waitFor(() => expect(image).toHaveAttribute("src", "data:image/jpeg;base64,YQ=="));
    view.rerender(<WatermarkedImage src="https://example.com/b.jpg" alt="Photo" />);
    expect(image).toHaveAttribute("src", "https://example.com/b.jpg");
    fireEvent.load(image);
    await waitFor(() => expect(image).toHaveAttribute("src", "data:image/jpeg;base64,Yg=="));
  });
});