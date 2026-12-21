import { afterEach, describe, expect, it, vi } from "vitest";
import { drawWatermark, photoBytes, watermarkDimensions, watermarkedPhoto } from "@/lib/watermark";

afterEach(() => vi.restoreAllMocks());
describe("Onikaze photo watermark", () => {
  it("keeps aspect ratio and never enlarges a source photo", () => {
    expect(watermarkDimensions(3200, 1600)).toEqual({ width: 1600, height: 800 });
    expect(watermarkDimensions(800, 1600)).toEqual({ width: 800, height: 1600 });
    expect(watermarkDimensions(300, 200)).toEqual({ width: 300, height: 200 });
    expect(() => watermarkDimensions(0, 200)).toThrow();
  });
  it("draws the exact owner's text into the photo pixels", () => {
    const context = { save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), strokeText: vi.fn(), fillText: vi.fn() };
    drawWatermark(context as unknown as CanvasRenderingContext2D, 800, 600);
    expect(context.fillText).toHaveBeenCalledWith("Onikaze", 0, 0, 640);
    expect(context.strokeText).toHaveBeenCalledWith("Onikaze", 0, 0, 640);
    expect(context.translate).toHaveBeenCalledWith(400, 300);
    expect(context.restore).toHaveBeenCalledTimes(1);
  });
  it("returns an encoded marked JPEG, not an overlay, and reuses the generated copy", async () => {
    const context = { save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), strokeText: vi.fn(), fillText: vi.fn(), fillRect: vi.fn(), drawImage: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const encode = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/jpeg;base64,SGVsbG8=");
    const image = { naturalWidth: 800, naturalHeight: 600 } as HTMLImageElement;
    const result = await watermarkedPhoto("https://example.com/watermark-test.jpg", image);
    expect(result).toBe("data:image/jpeg;base64,SGVsbG8=");
    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, 800, 600);
    expect(context.fillText).toHaveBeenCalledWith("Onikaze", 0, 0, 640);
    expect(encode).toHaveBeenCalledWith("image/jpeg", 0.92);
    await watermarkedPhoto("https://example.com/watermark-test.jpg", image);
    expect(encode).toHaveBeenCalledTimes(1);
  });
  it("exports bytes from the encoded copy", () => {
    expect(Array.from(photoBytes("data:image/jpeg;base64,AQID"))).toEqual([1, 2, 3]);
    expect(() => photoBytes("invalid")).toThrow();
  });
});