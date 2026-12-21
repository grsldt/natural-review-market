import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Review, ReviewKind } from "@/lib/reviews";
import { exportReviewPhotos } from "@/lib/review-export";

export function ReviewPhotoExport({ reviews, kind }: { reviews: Review[]; kind: ReviewKind }) {
  const total = reviews.filter((review) => !review.video).length;
  const signature = reviews.filter((review) => !review.video).map((review) => review.url).join("|");
  const [progress, setProgress] = useState<number | null>(null);
  const [archive, setArchive] = useState<{ blob: Blob; signature: string } | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!archive) return;
    const next = URL.createObjectURL(archive.blob);
    setUrl(next);
    return () => { URL.revokeObjectURL(next); };
  }, [archive]);
  if (!total) return null;
  const ready = archive?.signature === signature && url;
  return <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
    <button disabled={progress !== null} onClick={async () => {
      setProgress(0); setArchive(null);
      try {
        const blob = await exportReviewPhotos(reviews, (done) => setProgress(done));
        setArchive({ blob, signature });
      } catch (error) { toast.error(error instanceof Error ? error.message : "Photo export failed. Please try again."); }
      finally { setProgress(null); }
    }} className="rounded-md border border-border px-3 py-2 disabled:opacity-50">{progress !== null ? `Preparing photos ${progress}/${total}…` : `Prepare watermarked photos (${total})`}</button>
    {ready && <a href={url} download={`onikaze-${kind}-photos.zip`} className="rounded-md bg-primary px-3 py-2 text-primary-foreground">Download watermarked photos</a>}
    <p className="text-xs text-muted-foreground">Onikaze is embedded in each exported photo. Videos are not included. Shared originals stay unchanged.</p>
  </div>;
}