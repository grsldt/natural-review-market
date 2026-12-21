import { act, fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewsWall } from "@/components/site/ReviewsWall";

const review = { name: "clip.mp4", path: "onikaze/reviews/haul/clip.mp4", url: "https://example.com/clip.mp4", kind: "haul" as const, video: true, createdAt: null, shared: false };
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("review video playback", () => {
  it("plays a visible video without opening it and lets visitors pause", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.stubGlobal("IntersectionObserver", class {
      constructor(private cb: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() { this.cb([{ isIntersecting: true }]); }
      disconnect() {}
    });
    render(<ReviewsWall reviews={[review]} layout="strip" />);
    expect(play).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Pause videos" }));
    expect(screen.getByRole("button", { name: "Play videos" })).toBeInTheDocument();
    expect(pause).toHaveBeenCalled();
  });
  it("does not autoplay for a visitor who prefers reduced motion", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as MediaQueryList);
    vi.stubGlobal("IntersectionObserver", class {
      constructor(private cb: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() { this.cb([{ isIntersecting: true }]); }
      disconnect() {}
    });
    act(() => { render(<ReviewsWall reviews={[review]} />); });
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Play videos" })).toBeInTheDocument();
  });
});
