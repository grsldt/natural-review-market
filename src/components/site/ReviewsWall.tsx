import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";
import { thumbUrl } from "@/lib/catalog";
import type { Review } from "@/lib/reviews";

type Props = { reviews: Review[]; limit?: number; layout?: "grid" | "strip"; empty?: string };

function Tile({ review, layout, eager, onOpen }: { review: Review; layout: "grid" | "strip"; eager: boolean; onOpen: () => void }) {
  const frame = layout === "strip" ? "h-72 min-w-36 shrink-0 snap-start md:h-96 md:min-w-48" : "mb-3 block w-full break-inside-avoid";
  if (review.video) {
    return (
      <button onClick={onOpen} aria-label="Play review video" className={`${frame} aspect-[9/16] grid place-items-center overflow-hidden rounded-md border border-border bg-foreground text-background transition hover:opacity-90`}>
        <span className="flex flex-col items-center gap-2 text-sm font-semibold">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-background text-foreground"><Play className="h-6 w-6 translate-x-0.5" /></span>
          Play video
        </span>
      </button>
    );
  }
  return (
    <button onClick={onOpen} aria-label="Enlarge review" className={`${frame} overflow-hidden rounded-md border border-border bg-card transition hover:border-foreground`}>
      <img src={thumbUrl(review.url, 800)} alt="Review" loading={eager ? "eager" : "lazy"} decoding="async" className={layout === "strip" ? "h-full w-auto max-w-none" : "w-full"} />
    </button>
  );
}

export function ReviewsWall({ reviews, limit, layout = "grid", empty = "Reviews coming soon." }: Props) {
  const [zoom, setZoom] = useState<Review | null>(null);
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
      <div className={layout === "strip" ? "flex snap-x gap-3 overflow-x-auto pb-3" : "columns-2 gap-3 md:columns-3 lg:columns-4"}>
        {list.map((r, i) => <Tile key={r.path} review={r} layout={layout} eager={layout === "strip" && i < 4} onOpen={() => setZoom(r)} />)}
      </div>
      {zoom && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/85 p-4" onClick={() => setZoom(null)} role="dialog" aria-modal="true" aria-label="Review">
          <button className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-background" aria-label="Close"><X /></button>
          {zoom.video ? (
            <video src={zoom.url} controls autoPlay playsInline className="max-h-[90vh] max-w-full rounded-md" onClick={(e) => e.stopPropagation()} />
          ) : (
            <img src={zoom.url} alt="Review" className="max-h-[90vh] max-w-full rounded-md" />
          )}
        </div>
      )}
    </>
  );
}
