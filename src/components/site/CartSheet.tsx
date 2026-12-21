import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/hooks/useCart";
import { catalogQuery, priceText, thumbUrl } from "@/lib/catalog";
import { whatsappUrl } from "@/lib/brand";
import { cartSubtotalUsd, offerLabel, qualifiesForShipping, type Offer } from "@/lib/offers";
import { WatermarkedImage } from "./WatermarkedImage";

export function CartButton({ offers = [] }: { offers?: Offer[] }) {
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ ...catalogQuery(), enabled: open });
  const byId = new Map((data?.products ?? []).map((p) => [p.id, p]));
  const subtotalUsd = cartSubtotalUsd(cart.items, byId);
  const activeOffers = offers.filter((offer) => offer.active);

  const checkout = () => {
    const lines = ["Hi ONIKAZE,", "", "I'd like to order:"];
    cart.items.forEach((it) => {
      const p = byId.get(it.id);
      lines.push(`• ${it.qty}x ${p?.title ?? it.id}${it.size ? ` / size ${it.size}` : ""}${it.color ? ` / ${it.color}` : ""}${p ? ` – ${priceText(p)}` : ""}`);
    });
    const shipping = activeOffers.find((offer) => qualifiesForShipping(offer, subtotalUsd));
    if (shipping) lines.push("", `Shipping offer: ${offerLabel(shipping)}`);
    lines.push("", "Thanks!");
    window.open(whatsappUrl(lines.join("\n")), "_blank", "noopener");
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="relative grid h-10 w-10 place-items-center border border-border hover:border-primary" aria-label="Open cart">
        <ShoppingBag className="h-5 w-5" />
        {cart.count > 0 && (
          <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center bg-secondary px-1 text-xs font-bold text-secondary-foreground">{cart.count}</span>
        )}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-background/70 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <aside className="flex h-full w-full max-w-md flex-col border-l border-border bg-card" onClick={(e) => e.stopPropagation()} aria-label="Cart">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h2 className="font-display text-xl">Your bag</h2>
              <button onClick={() => setOpen(false)} aria-label="Close cart"><X /></button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {cart.items.length === 0 && <p className="text-muted-foreground">Your bag is empty.</p>}
              {cart.items.map((it, i) => {
                const p = byId.get(it.id);
                return (
                  <div key={`${it.id}-${it.size}-${it.color}`} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3">
                    <div className="h-16 w-16 bg-muted">{p?.images[0] && <WatermarkedImage src={thumbUrl(p.images[0].url, 160)} alt={p.title} className="h-full w-full object-cover" />}</div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{p?.title ?? "…"}</p>
                      <p className="text-xs text-muted-foreground">{[it.size, it.color].filter(Boolean).join(" · ")}</p>
                      {p && <p className="text-sm text-primary">{priceText(p)}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => cart.setQty(i, it.qty - 1)} aria-label="Decrease"><Minus className="h-4 w-4" /></button>
                      <span className="w-5 text-center">{it.qty}</span>
                      <button onClick={() => cart.setQty(i, it.qty + 1)} aria-label="Increase"><Plus className="h-4 w-4" /></button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="space-y-2 border-t border-border p-5">
              {activeOffers.map((offer) => <div key={offer.id} className="rounded-md border border-border p-3 text-sm">
                <p className="font-semibold">{offerLabel(offer)}</p>
                {offer.description && <p className="mt-1 break-words text-xs text-muted-foreground">{offer.description}</p>}
                {offer.type === "free_shipping" && <p className="mt-1 text-xs text-muted-foreground">{qualifiesForShipping(offer, subtotalUsd) ? "Your order qualifies for free shipping." : subtotalUsd !== null ? `Add $${Math.max(0, offer.minimum - subtotalUsd).toFixed(2)} more for free shipping.` : <>Shipping eligibility is confirmed with your order on <span className="text-whatsapp">WhatsApp</span>.</>}</p>}
              </div>)}
              <button disabled={!cart.items.length} onClick={checkout} className="w-full bg-whatsapp py-4 font-display text-base text-white disabled:opacity-40">Order on WhatsApp</button>
              <p className="text-center text-xs text-muted-foreground">Ships from China · tracking on every order</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
