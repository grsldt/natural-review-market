import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { thumbUrl } from "@/lib/catalog";
import type { Review } from "@/lib/reviews";
import { WatermarkedImage } from "./WatermarkedImage";

type Props = { reviews: Review[]; limit?: number; layout?: "grid" | "strip"; empty?: string; compact?: boolean };

function InlineVideo({ review, frame, playing }: { review: Review; frame: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && playing && !document.hidden) {
        video.src = review.url;
        void video.play().catch(() => {});
      } else video.pause();
    }, { threshold: 0.5 });
    const onVisibility = () => { if (document.hidden) video.pause(); };
    document.addEventListener("visibilitychange", onVisibility);
    observer.observe(video);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); video.pause(); };
  }, [review.url, playing]);
  return <video ref={ref} aria-label="Review video" controls muted loop playsInline preload="none" className={`${frame} aspect-[9/16] rounded-md border border-border bg-foreground object-contain`} onPlay={(e) => { if (!e.currentTarget.getAttribute("src")) e.currentTarget.src = review.url; }} onPointerDown={(e) => { if (!e.currentTarget.getAttribute("src")) e.currentTarget.src = review.url; }} />;
}

function Tile({ review, layout, eager, onOpen, playing, compact }: { review: Review; layout: "grid" | "strip"; eager: boolean; onOpen: () => void; playing: boolean; compact: boolean }) {
  const frame = layout === "strip" ? compact ? "h-40 w-36 shrink-0 snap-start md:h-48 md:w-44" : "h-72 min-w-36 shrink-0 snap-start md:h-96 md:min-w-48" : "mb-3 block w-full break-inside-avoid";
  if (review.video) {
    return <InlineVideo review={review} frame={frame} playing={playing} />;
  }
  return (
    <button onClick={onOpen} aria-label="Enlarge review" className={`${frame} overflow-hidden rounded-md border border-border bg-card transition hover:border-foreground`}>
      <WatermarkedImage src={thumbUrl(review.url, 800)} alt={review.kind === "proof" ? "Factory proof" : "Review"} loading={eager ? "eager" : "lazy"} decoding="async" className={layout === "strip" ? compact ? "h-full w-full object-contain" : "h-full w-auto max-w-none" : "w-full"} />
    </button>
  );
}

export function ReviewsWall({ reviews, limit, layout = "grid", empty = "Reviews coming soon.", compact = false }: Props) {
  const [zoom, setZoom] = useState<Review | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!motion.matches);
    const change = () => setPlaying(!motion.matches);
    motion.addEventListener("change", change);
    return () => motion.removeEventListener("change", change);
  }, []);
  const list = limit ? reviews.slice(0, limit) : reviews;
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setZoom(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);
  if (!list.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <>
      <div role="region" aria-label="Review gallery" tabIndex={0} className={layout === "strip" ? "flex snap-x gap-3 overflow-x-auto pb-3" : "columns-2 gap-3 md:columns-3 lg:columns-4"}>
        {list.map((r, i) => <Tile key={r.path} review={r} layout={layout} compact={compact} eager={layout === "strip" && i < 4} playing={playing && !zoom} onOpen={() => setZoom(r)} />)}
      </div>
      {zoom && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/85 p-4" onClick={() => setZoom(null)} role="dialog" aria-modal="true" aria-label="Review">
          <button className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-background" aria-label="Close"><X /></button>
          {zoom.video ? (
            <video src={zoom.url} controls autoPlay playsInline className="max-h-[90vh] max-w-full rounded-md" onClick={(e) => e.stopPropagation()} />
          ) : (
            <WatermarkedImage src={zoom.url} alt="Review" className="max-h-[90vh] max-w-full rounded-md" />
          )}
        </div>
      )}
    </>
  );
}
