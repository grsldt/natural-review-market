<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Data comes from the shared external Supabase catalog (also used by other storefronts) via `src/lib/supabase.ts` with the publishable key in `.env`; never change its schema from here, since other sites depend on it.
- Navigation is category first, brand second: `buildNav` in `src/lib/catalog.ts` derives, per garment group (`src/lib/groups.ts`), the brands that have products; brand links are `/collections/<group>?brand=<slug>`. Why: the owner wants brand names as sub-categories.
- The header menu comes from the root route's loader data, not a client query, so server and browser render the same list.
- Product URLs are `/products/<title-slug>-<uuid>`; the id is parsed from the trailing UUID so titles can change without breaking links.
- `/sitemap.xml` is a server route built from the live catalog.
- Reviews are files (images or videos) in the `product-images` bucket; the folder is the type and uploads go only to this site's folders (`reviewFolder` in `src/lib/reviews.ts`); nothing new is written to the legacy folder shared with another storefront. Why: two review types without a schema change, and new reviews must not show on the other storefronts.
- Products, brands and categories created from this site's admin are never written to the shared tables: they live in a versioned JSON file in storage (`src/lib/own.ts`) and are merged into the catalog with `mergeCatalog`, flagged `own`. Why: the other storefronts read the shared tables unfiltered and their schema cannot be changed from here.
- Brand names are tidied for display only with `brandLabel`; stored names and slugs stay untouched.
- Offers live in the site's versioned own catalog, never shared tables; absent offers use the initial offer while an empty list stays empty. Why: admin-managed promotions must not affect other storefronts or reappear after deletion.
- Render product and review photos through WatermarkedImage, which rasterises Onikaze into a derived JPEG in the browser; exports use the same watermark helper. Never overwrite shared sources. Why: all current and future photos need this site's watermark without affecting other storefronts.
- No platform/vendor branding anywhere in source the visitor can reach, comments, meta tags or copy; the site is hosted elsewhere.
