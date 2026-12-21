import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Upload } from "lucide-react";
import { REVIEW_KINDS, deleteReview, reviewsOfKind, reviewsQuery, uploadReview, type ReviewKind } from "@/lib/reviews";
import { WatermarkedImage } from "@/components/site/WatermarkedImage";
import { ReviewPhotoExport } from "./ReviewPhotoExport";

const ADMIN_LABEL: Record<ReviewKind, { name: string; hint: string }> = {
  customer: { name: "Customer reviews", hint: "Screenshots, photos or videos sent by customers after delivery." },
  haul: { name: "Customer hauls", hint: "Customer unboxing videos and photos of their full order." },
  factory: { name: "Factory", hint: "Photos or videos from the factory and warehouse." },
  proof: { name: "Factory proof", hint: "Photos showing your phone with the factory name. Keep the full photo so customers can enlarge it and read the name." },
};

export function ReviewsPanel() {
  const qc = useQueryClient();
  const { data = [] } = useQuery(reviewsQuery());
  const [busy, setBusy] = useState<ReviewKind | null>(null);

  const upload = async (kind: ReviewKind, files: FileList | null) => {
    if (!files?.length) return;
    setBusy(kind);
    let ok = 0;
    for (const f of Array.from(files)) {
      try {
        await uploadReview(f, kind);
        ok++;
      } catch (e) {
        toast.error(`${f.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
    }
    if (ok) toast.success(`${ok} file${ok > 1 ? "s" : ""} added to ${ADMIN_LABEL[kind].name}`);
    setBusy(null);
    void qc.invalidateQueries({ queryKey: ["reviews"] });
  };
  const remove = async (path: string, shared: boolean) => {
    if (!confirm(shared ? "This review is also shown on Shenlong. Delete it from both sites?" : "Delete this review?")) return;
    try {
      await deleteReview(path);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
    void qc.invalidateQueries({ queryKey: ["reviews"] });
  };

  return (
    <div className="space-y-12">
      <p className="rounded-md border border-border bg-card p-3 text-sm">Reviews you add here are shown on this site only. Older ones marked “Also on Shenlong” are shared: deleting one removes it there too.</p>
      <p className="text-sm text-muted-foreground">The four types are shown separately on the home page and on <Link to="/reviews" className="underline">Reviews</Link>. Photos and videos (MP4 works everywhere) are both accepted.</p>
      {REVIEW_KINDS.map(({ kind }) => {
        const items = reviewsOfKind(data, kind);
        return (
          <section key={kind} aria-labelledby={`admin-reviews-${kind}`}>
            <h2 id={`admin-reviews-${kind}`} className="font-display text-2xl">{ADMIN_LABEL[kind].name} <span className="font-sans text-base font-normal text-muted-foreground">({items.length})</span></h2>
            <p className="mb-4 text-sm text-muted-foreground">{ADMIN_LABEL[kind].hint}</p>
            <label className="mb-5 flex cursor-pointer items-center justify-center gap-3 rounded-md border-2 border-dashed border-border bg-card py-8 hover:border-foreground">
              <Upload className="h-5 w-5" />
              <span className="font-semibold">{busy === kind ? "Uploading…" : `Add photos or videos to ${ADMIN_LABEL[kind].name}`}</span>
              <input type="file" accept="image/*,video/*" multiple hidden disabled={busy !== null} onChange={(e) => { void upload(kind, e.target.files); e.target.value = ""; }} />
            </label>
            <ReviewPhotoExport reviews={items} kind={kind} />
            {items.length === 0 && <p className="text-sm text-muted-foreground">Nothing here yet.</p>}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {items.map((r) => (
                <div key={r.path} className="relative overflow-hidden rounded-md border border-border bg-card">
                  {r.video ? <video src={r.url} controls preload="metadata" playsInline className="w-full" /> : <WatermarkedImage src={r.url} alt="Review" loading="lazy" className="w-full" />}
                  {r.shared && <span className="absolute left-1 top-1 rounded-sm bg-background px-1.5 py-0.5 text-[11px] font-medium">Also on Shenlong</span>}
                  <button onClick={() => remove(r.path, r.shared)} aria-label="Delete review" className="absolute right-1 top-1 rounded-sm bg-background p-1.5"><Trash2 className="h-4 w-4 text-destructive" /></button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
