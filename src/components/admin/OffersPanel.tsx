import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { deleteOffer, offerLabel, offersQuery, saveOffer, type Offer } from "@/lib/offers";

export function OffersPanel() {
  const queryClient = useQueryClient();
  const query = useQuery(offersQuery());
  const [editing, setEditing] = useState<Offer | null>(null);
  const [formError, setFormError] = useState("");
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["offers"] }); };
  const save = useMutation({
    mutationFn: saveOffer,
    onSuccess: async () => { await refresh(); setEditing(null); toast.success("Offer saved"); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save offer"),
  });
  const remove = useMutation({
    mutationFn: deleteOffer,
    onSuccess: async () => { await refresh(); toast.success("Offer deleted"); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not delete offer"),
  });
  const busy = save.isPending || remove.isPending;
  if (query.isPending) return <p>Loading offers…</p>;
  if (query.isError) return <div role="alert">Offers could not be loaded. <button onClick={() => void query.refetch()} className="underline">Try again</button></div>;

  return (
    <section aria-label="Manage offers" className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div><h2 className="font-display text-2xl">Offers</h2><p className="mt-1 text-sm text-muted-foreground">Only on ONIKAZE. Active offers appear above the menu and in the bag. Shipping thresholds are in USD.</p></div>
        <button disabled={busy} onClick={() => { setFormError(""); setEditing({ id: crypto.randomUUID(), title: "", description: "", type: "announcement", minimum: 0, active: true }); }} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">New offer</button>
      </div>
      {editing && <form className="space-y-4 rounded-md border border-border p-4" onSubmit={(event) => {
        event.preventDefault();
        if (!Number.isFinite(editing.minimum) || editing.minimum < 0) { setFormError("Enter a valid minimum order amount."); return; }
        setFormError(""); save.mutate(editing);
      }}>
        <h3 className="font-semibold">Edit offer</h3>
        <label className="block text-sm">Offer title<input required maxLength={100} value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
        <label className="block text-sm">Offer type<select value={editing.type} onChange={(event) => setEditing({ ...editing, type: event.target.value === "free_shipping" ? "free_shipping" : "announcement" })} className="mt-1 w-full rounded-md border border-border bg-background p-2"><option value="announcement">Announcement</option><option value="free_shipping">Free shipping</option></select></label>
        {editing.type === "free_shipping" && <label className="block text-sm">Minimum order (USD)<input required type="number" min="0" max="1000000" step="0.01" value={Number.isNaN(editing.minimum) ? "" : editing.minimum} onChange={(event) => setEditing({ ...editing, minimum: event.target.valueAsNumber })} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>}
        <label className="block text-sm">Details (optional)<textarea maxLength={500} value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editing.active} onChange={(event) => setEditing({ ...editing, active: event.target.checked })} /> Active</label>
        {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
        <div className="flex gap-2"><button disabled={busy} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">{save.isPending ? "Saving…" : "Save offer"}</button><button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button></div>
      </form>}
      {!query.data.length && <p className="text-muted-foreground">No offers. Create one to show it to your customers.</p>}
      {query.data.map((offer) => <div key={offer.id} className="grid gap-3 rounded-md border border-border p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0"><p className="break-words font-semibold">{offerLabel(offer)}</p>{offer.description && <p className="mt-1 whitespace-pre-line break-words text-sm text-muted-foreground">{offer.description}</p>}<p className="mt-2 text-xs text-muted-foreground">{offer.active ? "Active · visible to customers" : "Inactive · hidden from customers"}</p></div>
        <div className="flex items-start gap-2"><button disabled={busy} onClick={() => { setFormError(""); setEditing({ ...offer }); }} className="rounded-md border border-border px-3 py-2 text-sm" aria-label={`Edit ${offer.title}`}>Edit</button><button disabled={busy} onClick={() => { if (confirm(`Delete "${offer.title}"? It will no longer appear on ONIKAZE.`)) remove.mutate(offer.id); }} className="rounded-md border border-border px-3 py-2 text-sm" aria-label={`Delete ${offer.title}`}>Delete</button></div>
      </div>)}
    </section>
  );
}