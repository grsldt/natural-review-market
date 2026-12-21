import { createFileRoute } from "@tanstack/react-router";
import { fetchAllProducts, fetchBrands, productHandle } from "@/lib/catalog";
import { GROUPS } from "@/lib/groups";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const [products, brands] = await Promise.all([fetchAllProducts(), fetchBrands()]);
        const urls: string[] = [];
        const add = (path: string, extra = "") => urls.push(`  <url><loc>${esc(origin + path)}</loc>${extra}</url>`);
        ["/", "/shop", "/brands", "/reviews", "/shipping", "/contact"].forEach((p) => add(p));
        GROUPS.forEach((g) => add(`/collections/${g.slug}`));
        const used = new Set(products.map((p) => p.brand_id));
        brands.filter((b) => used.has(b.id)).forEach((b) => add(`/brands/${b.slug}`));
        products.forEach((p) => add(`/products/${productHandle(p)}`, p.updated_at ? `<lastmod>${p.updated_at.slice(0, 10)}</lastmod>` : ""));
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
