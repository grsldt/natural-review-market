import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu, X } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { offerLabel, offersQuery, type Offer } from "@/lib/offers";
import type { NavGroup } from "@/lib/catalog";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/brand";
import { GROUPS } from "@/lib/groups";
import { Logo } from "./Logo";
import { CartButton } from "./CartSheet";

const PAGES = [
  ["/reviews", "Reviews"],
  ["/brands", "All brands"],
  ["/shipping", "Shipping & 1:1 quality"],
  ["/contact", "Contact"],
] as const;

export function Header({ nav, initialOffers }: { nav: NavGroup[]; initialOffers: Offer[] }) {
  const { data: offers = initialOffers } = useQuery(offersQuery());
  const [open, setOpen] = useState(false);
  const groups: NavGroup[] = nav.length ? nav : GROUPS.map((g) => ({ slug: g.slug, name: g.name, count: 0, brands: [] }));
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      {offers.some((offer) => offer.active) && <div aria-label="Current offers" className="bg-primary px-4 py-2 text-center text-xs text-primary-foreground">
        {offers.filter((offer) => offer.active).map((offer) => <p key={offer.id} className="break-words py-0.5 font-medium">{offerLabel(offer)}{offer.description && <span className="font-normal"> · {offer.description}</span>}</p>)}
      </div>}
      <p className="bg-muted px-4 py-1.5 text-center text-xs text-muted-foreground">
        Shipped worldwide from China · Tracking on every parcel · Order on <span className="text-whatsapp">WhatsApp</span>
      </p>
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Logo />
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-whatsapp" aria-label={`WhatsApp ${WHATSAPP_DISPLAY}`}>{WHATSAPP_DISPLAY}</a>
        </div>
        <nav className="hidden items-center justify-end gap-6 text-sm font-medium lg:flex" aria-label="Pages">
          {PAGES.map(([to, label]) => (
            <Link key={to} to={to} className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground" }}>{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <CartButton offers={offers} />
          <button className="grid h-10 w-10 place-items-center rounded-md border border-border lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop: one entry per category, brands underneath */}
      <nav className="hidden border-t border-border lg:block" aria-label="Categories">
        <ul className="mx-auto flex max-w-7xl items-stretch gap-1 px-2">
          <li><Link to="/shop" className="block px-3 py-3 text-sm font-semibold hover:underline">All products</Link></li>
          {groups.map((g, i) => (
            <li key={g.slug} className="group relative">
              <Link to="/collections/$type" params={{ type: g.slug }} className="flex items-center gap-1 px-3 py-3 text-sm font-semibold hover:underline">
                {g.name}
                {g.brands.length > 0 && <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />}
              </Link>
              {g.brands.length > 0 && (
                <div className={`invisible absolute top-full z-50 w-max max-w-[36rem] opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 ${i > groups.length / 2 ? "right-0" : "left-0"}`}>
                  <div className="rounded-b-md border border-border bg-popover p-5 shadow-lg">
                    <p className="mb-3 text-xs font-medium tracking-wide text-muted-foreground">{g.name} by brand</p>
                    <ul className={`gap-x-8 text-sm ${g.brands.length > 16 ? "columns-3" : g.brands.length > 7 ? "columns-2" : ""}`}>
                      {g.brands.map((b) => (
                        <li key={b.slug} className="break-inside-avoid">
                          <Link to="/collections/$type" params={{ type: g.slug }} search={{ brand: b.slug }} onClick={(e) => e.currentTarget.blur()} className="block py-1 hover:underline">
                            {b.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link to="/collections/$type" params={{ type: g.slug }} onClick={(e) => e.currentTarget.blur()} className="mt-3 block border-t border-border pt-3 text-sm font-semibold hover:underline">
                      See all {g.name.toLowerCase()} ({g.count})
                    </Link>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {/* Phone: categories open to show their brands */}
      {open && (
        <nav className="max-h-[75vh] overflow-y-auto border-t border-border px-4 pb-6 lg:hidden" aria-label="Mobile">
          <Link to="/reviews" onClick={close} className="block border-b border-border py-3 font-semibold">Customer reviews</Link>
          <p className="pt-4 text-xs font-medium tracking-wide text-muted-foreground">Shop by category</p>
          <Link to="/shop" onClick={close} className="block border-b border-border py-3 font-semibold">All products</Link>
          {groups.map((g) => (
            <details key={g.slug} className="group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-semibold">
                {g.name}
                <ChevronDown className="h-4 w-4 text-muted-foreground transition group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="grid grid-cols-2 gap-x-4 pb-3 text-sm">
                <li className="col-span-2">
                  <Link to="/collections/$type" params={{ type: g.slug }} onClick={close} className="block py-2 font-medium underline">See all {g.name.toLowerCase()}</Link>
                </li>
                {g.brands.map((b) => (
                  <li key={b.slug} className="min-w-0">
                    <Link to="/collections/$type" params={{ type: g.slug }} search={{ brand: b.slug }} onClick={close} className="block truncate py-2">{b.name}</Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          {PAGES.slice(1).map(([to, label]) => (
            <Link key={to} to={to} onClick={close} className="block border-b border-border py-3 font-semibold">{label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
