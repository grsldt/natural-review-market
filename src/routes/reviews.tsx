import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { REVIEW_KINDS, reviewsOfKind, reviewsQuery } from "@/lib/reviews";
import { pageMeta } from "@/lib/seo";
import { ReviewsWall } from "@/components/site/ReviewsWall";

const searchSchema = z.object({ type: z.string().optional().catch(undefined) });

export const Route = createFileRoute("/reviews")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(reviewsQuery()),
  head: () => ({ meta: pageMeta("Reviews – Customer Photos & Factory Videos", "What customers received and what our factory ships: real photos and videos of 1:1 sneakers and streetwear sent from China.") }),
  errorComponent: () => <div className="py-32 text-center">Reviews didn't load. Please refresh.</div>,
  notFoundComponent: () => <div className="py-32 text-center">Page not found.</div>,
  component: ReviewsPage,
});

function ReviewsPage() {
  const { data } = useSuspenseQuery(reviewsQuery());
  const { type } = Route.useSearch();
  const active = REVIEW_KINDS.find((k) => k.kind === type) ?? REVIEW_KINDS[0];
  if (!active) return null;
  const items = reviewsOfKind(data, active.kind);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-3xl md:text-4xl">Reviews</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">Factory footage, factory proof, customer hauls and received orders, kept separate.</p>
      <div className="mt-6 grid grid-cols-2 gap-2 sm:flex" role="tablist" aria-label="Review type">
        {REVIEW_KINDS.map((k) => {
          const on = k.kind === active.kind;
          return (
            <Link key={k.kind} to="/reviews" search={{ type: k.kind }} role="tab" aria-selected={on} className={`rounded-md border px-4 py-3 text-center text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-foreground"}`}>
              {k.title} ({reviewsOfKind(data, k.kind).length})
            </Link>
          );
        })}
      </div>
      <p className="mb-6 mt-4 text-sm text-muted-foreground">{active.blurb} Tap any review to enlarge it.</p>
      <ReviewsWall key={active.kind} reviews={items} compact={active.kind === "proof"} layout={active.kind === "proof" ? "strip" : "grid"} empty={active.kind === "proof" ? "Factory proof photos coming soon." : active.kind === "factory" ? "Factory photos and videos are coming soon." : "Reviews coming soon."} />
    </div>
  );
}
