import { Link } from "@tanstack/react-router";
import { GROUPS } from "@/lib/groups";
import { SITE_NAME, WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-muted">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-4">
        <div>
          <p className="font-display text-2xl tracking-[0.12em]">{SITE_NAME}</p>
          <p className="mt-3 text-sm text-muted-foreground">1:1 premium streetwear and sneakers. Quality-checked and shipped worldwide from our warehouse in China.</p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Shop</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">{GROUPS.map((g) => <li key={g.slug}><Link to="/collections/$type" params={{ type: g.slug }} className="hover:text-foreground">{g.name}</Link></li>)}</ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Help</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/reviews" className="hover:text-foreground">Reviews</Link></li>
            <li><Link to="/shipping" className="hover:text-foreground">Shipping & 1:1 quality</Link></li>
            <li><Link to="/brands" className="hover:text-foreground">All brands</Link></li>
            <li><Link to="/policies/$policy" params={{ policy: "privacy" }} className="hover:text-foreground">Privacy policy</Link></li>
            <li><Link to="/policies/$policy" params={{ policy: "terms" }} className="hover:text-foreground">Terms of service</Link></li>
            <li><Link to="/policies/$policy" params={{ policy: "returns" }} className="hover:text-foreground">Returns & refunds</Link></li>
            <li><Link to="/policies/$policy" params={{ policy: "customs" }} className="hover:text-foreground">Customs & import policy</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Contact</h3>
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="font-display text-lg text-whatsapp hover:underline">{WHATSAPP_DISPLAY}</a>
          <p className="mt-1 text-sm text-muted-foreground"><span className="text-whatsapp">WhatsApp</span> · 7 days a week</p>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">© 2022 {SITE_NAME}. All rights reserved.</div>
    </footer>
  );
}
