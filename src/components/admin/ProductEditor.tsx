import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Upload, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { type Brand, type Category, type Product, brandLabel, defaultSizesFor, slugify, thumbUrl } from "@/lib/catalog";
import { ownImagePath, saveOwnProduct, updateOwnCatalog } from "@/lib/own";
import { WatermarkedImage } from "@/components/site/WatermarkedImage";

type Props = { product: Product | null; brands: Brand[]; categories: Category[]; onClose: () => void; onSaved: () => void };

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export function ProductEditor({ product, brands, categories, onClose, onSaved }: Props) {
  // New products, and products created on this site, are saved for this site only.
  // Products that already existed are shared with the other storefronts and keep saving to the shared catalog.
  const own = !product || product.own === true;
  const [p, setP] = useState<Product | null>(product);
  const [extraBrands, setExtraBrands] = useState<Brand[]>([]);
  const [extraCats, setExtraCats] = useState<Category[]>([]);
  // A shared product can only point at shared brands and categories.
  const brandList = [...brands, ...extraBrands.filter((b) => !brands.some((x) => x.id === b.id))].filter((b) => own || !b.own);
  const catList = [...categories, ...extraCats.filter((c) => !categories.some((x) => x.id === c.id))].filter((c) => own || !c.own);
  const [form, setForm] = useState({
    title: product?.title ?? "",
    description: product?.description ?? "",
    price: product?.price != null ? String(product.price) : "",
    price_label: product?.price_label ?? "",
    whatsapp_only: product?.whatsapp_only ?? false,
    brand_id: product?.brand_id ?? brands[0]?.id ?? "",
    category_id: product?.category_id ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [newSize, setNewSize] = useState("");
  const [newColor, setNewColor] = useState({ name: "", hex: "#000000" });
  const [newCat, setNewCat] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const cats = catList.filter((c) => c.brand_id === form.brand_id);
  const input = "w-full border border-border bg-transparent px-3 py-2 outline-hidden focus:border-primary";

  // Saves a change to a product that lives on this site only.
  const keepOwn = async (next: Product): Promise<boolean> => {
    try {
      await saveOwnProduct(next);
    } catch (e) {
      toast.error(message(e));
      return false;
    }
    setP(next);
    onSaved();
    return true;
  };

  const save = async () => {
    if (!form.title.trim() || !form.brand_id || !form.category_id) { toast.error("Title, brand and category are required"); return; }
    setBusy(true);
    const row = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      price: form.price ? Number(form.price) : null,
      price_label: form.price_label.trim() || null,
      whatsapp_only: form.whatsapp_only,
      brand_id: form.brand_id,
      category_id: form.category_id,
      updated_at: new Date().toISOString(),
    };
    if (own) {
      const defaults = p ? [] : defaultSizesFor(catList.find((c) => c.id === form.category_id)?.name);
      const next: Product = p
        ? { ...p, ...row }
        : { ...row, id: crypto.randomUUID(), currency: "USD", sort_order: 0, created_at: row.updated_at, own: true, images: [], colors: [], sizes: defaults.map((size, i) => ({ id: crypto.randomUUID(), size, sort_order: i })) };
      const ok = await keepOwn(next);
      setBusy(false);
      if (ok) toast.success(p ? "Saved" : "Product created – now add photos");
      return;
    }
    if (!p) { setBusy(false); return; }
    const { error } = await supabase.from("products").update(row).eq("id", p.id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Saved");
    onSaved();
  };

  const upload = async (files: FileList | null) => {
    if (!p || !files) return;
    setBusy(true);
    let next = p.images.length;
    const added: Product["images"] = [];
    for (const file of Array.from(files)) {
      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
      const path = own ? ownImagePath(p.id, name) : `products/${p.id}/${name}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file);
      if (error) { toast.error(error.message); continue; }
      if (own) {
        added.push({ id: crypto.randomUUID(), product_id: p.id, url: `storage://${path}`, sort_order: next++ });
      } else {
        const { data } = await supabase.from("product_images").insert({ product_id: p.id, url: `storage://${path}`, sort_order: next++ }).select().single();
        if (data) added.push(data as Product["images"][number]);
      }
    }
    const withPhotos = { ...p, images: [...p.images, ...added] };
    if (own) await keepOwn(withPhotos);
    else { setP(withPhotos); onSaved(); }
    setBusy(false);
  };

  const delImage = async (id: string) => {
    if (!p) return;
    const next = { ...p, images: p.images.filter((i) => i.id !== id) };
    if (own) { await keepOwn(next); return; }
    await supabase.from("product_images").delete().eq("id", id);
    setP(next);
    onSaved();
  };
  const makeCover = async (id: string) => {
    if (!p) return;
    const imgs = [...p.images].sort((a, b) => (a.id === id ? -1 : b.id === id ? 1 : 0)).map((im, i) => ({ ...im, sort_order: i }));
    if (own) { await keepOwn({ ...p, images: imgs }); return; }
    await Promise.all(imgs.map((im) => supabase.from("product_images").update({ sort_order: im.sort_order }).eq("id", im.id)));
    setP({ ...p, images: imgs });
    onSaved();
  };
  const addSize = async () => {
    if (!p || !newSize.trim()) return;
    if (own) {
      if (await keepOwn({ ...p, sizes: [...p.sizes, { id: crypto.randomUUID(), size: newSize.trim(), sort_order: p.sizes.length }] })) setNewSize("");
      return;
    }
    const { data } = await supabase.from("product_sizes").insert({ product_id: p.id, size: newSize.trim(), sort_order: p.sizes.length }).select().single();
    if (data) setP({ ...p, sizes: [...p.sizes, data as Product["sizes"][number]] });
    setNewSize("");
    onSaved();
  };
  const delSize = async (id: string) => {
    if (!p) return;
    const next = { ...p, sizes: p.sizes.filter((s) => s.id !== id) };
    if (own) { await keepOwn(next); return; }
    await supabase.from("product_sizes").delete().eq("id", id);
    setP(next);
    onSaved();
  };
  const addColor = async () => {
    if (!p || !newColor.name.trim()) return;
    if (own) {
      if (await keepOwn({ ...p, colors: [...p.colors, { id: crypto.randomUUID(), name: newColor.name.trim(), hex: newColor.hex, sort_order: p.colors.length }] })) setNewColor({ name: "", hex: "#000000" });
      return;
    }
    const { data } = await supabase.from("product_colors").insert({ product_id: p.id, name: newColor.name.trim(), hex: newColor.hex, sort_order: p.colors.length }).select().single();
    if (data) setP({ ...p, colors: [...p.colors, data as Product["colors"][number]] });
    setNewColor({ name: "", hex: "#000000" });
    onSaved();
  };
  const delColor = async (id: string) => {
    if (!p) return;
    const next = { ...p, colors: p.colors.filter((c) => c.id !== id) };
    if (own) { await keepOwn(next); return; }
    await supabase.from("product_colors").delete().eq("id", id);
    setP(next);
    onSaved();
  };
  const addCategory = async () => {
    const name = newCat.trim();
    if (!name || !form.brand_id) return;
    const existing = cats.find((c) => c.slug === slugify(name));
    if (existing) { setForm({ ...form, category_id: existing.id }); setNewCat(""); return; }
    if (own) {
      const created: Category = { id: crypto.randomUUID(), brand_id: form.brand_id, name, slug: slugify(name), sort_order: 0, own: true };
      try {
        await updateOwnCatalog((c) => ({ ...c, categories: [...c.categories, created] }));
      } catch (e) { toast.error(message(e)); return; }
      setExtraCats((list) => [...list, created]);
      setForm({ ...form, category_id: created.id });
    } else {
      const { data, error } = await supabase.from("categories").insert({ brand_id: form.brand_id, name, slug: slugify(name) }).select().single();
      if (error) { toast.error(error.message); return; }
      setExtraCats((list) => [...list, data as Category]);
      setForm({ ...form, category_id: (data as Category).id });
    }
    setNewCat("");
    onSaved();
  };
  const addBrand = async () => {
    const name = newBrand.trim();
    if (!name) return;
    const existing = brandList.find((b) => b.slug === slugify(name));
    if (existing) { setForm({ ...form, brand_id: existing.id, category_id: "" }); setNewBrand(""); return; }
    if (own) {
      const created: Brand = { id: crypto.randomUUID(), name, slug: slugify(name), sort_order: 0, own: true };
      try {
        await updateOwnCatalog((c) => ({ ...c, brands: [...c.brands, created] }));
      } catch (e) { toast.error(message(e)); return; }
      setExtraBrands((list) => [...list, created]);
      setForm({ ...form, brand_id: created.id, category_id: "" });
    } else {
      const { data, error } = await supabase.from("brands").insert({ name, slug: slugify(name) }).select().single();
      if (error) { toast.error(error.message); return; }
      setExtraBrands((list) => [...list, data as Brand]);
      setForm({ ...form, brand_id: (data as Brand).id, category_id: "" });
    }
    setNewBrand("");
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-background/70 backdrop-blur-sm" onClick={onClose}>
      <div className="h-full w-full max-w-2xl overflow-y-auto border-l border-border bg-card p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit product">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl">{p ? "Edit product" : "New product"}</h2>
          <button onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <p className="mb-5 rounded-md border border-border bg-background p-3 text-sm">
          {own ? "This product is shown on this site only. It never appears on your other sites." : "This product already existed and is shared: changes here also show on your other sites."}
        </p>
        <div className="space-y-4">
          <label className="block text-sm font-semibold">Title<input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Brand
              <select className={input + " bg-card"} value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value, category_id: "" })}>
                {brandList.map((b) => <option key={b.id} value={b.id}>{brandLabel(b.name)}{own && b.own ? " (this site)" : ""}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Category
              <select className={input + " bg-card"} value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                <option value="">Choose…</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex gap-2"><input className={input} placeholder="New brand" value={newBrand} onChange={(e) => setNewBrand(e.target.value)} /><button onClick={addBrand} className="border border-border px-3 text-sm">Add</button></div>
            <div className="flex gap-2"><input className={input} placeholder="New category" value={newCat} onChange={(e) => setNewCat(e.target.value)} /><button onClick={addCategory} className="border border-border px-3 text-sm">Add</button></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Price (USD)<input className={input} type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Price label (optional)<input className={input} placeholder="e.g. From $45" value={form.price_label} onChange={(e) => setForm({ ...form, price_label: e.target.value })} /></label>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.whatsapp_only} onChange={(e) => setForm({ ...form, whatsapp_only: e.target.checked })} /> Price on WhatsApp only</label>
          <label className="block text-sm font-semibold">Description (helps Google)<textarea className={input} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <button disabled={busy} onClick={save} className="w-full bg-primary py-3 font-display text-base text-primary-foreground disabled:opacity-50">{p ? "Save changes" : "Create product"}</button>
        </div>

        {p && (
          <div className="mt-10 space-y-8">
            <section>
              <h3 className="mb-3 font-display text-lg">Photos</h3>
              <div className="grid grid-cols-4 gap-2">
                {p.images.map((im, i) => (
                  <div key={im.id} className="group relative aspect-square bg-muted">
                    <WatermarkedImage src={thumbUrl(im.url, 200)} alt="" className="h-full w-full object-cover" />
                    {i === 0 && <span className="absolute left-1 top-1 bg-primary px-1 text-[10px] font-bold text-primary-foreground">COVER</span>}
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-background/80 p-1 text-xs">
                      {i > 0 ? <button onClick={() => makeCover(im.id)}>Cover</button> : <span />}
                      <button onClick={() => delImage(im.id)} aria-label="Delete photo"><Trash2 className="h-4 w-4 text-destructive" /></button>
                    </div>
                  </div>
                ))}
                <label className="grid aspect-square cursor-pointer place-items-center border border-dashed border-border hover:border-primary">
                  <Upload />
                  <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
                </label>
              </div>
            </section>
            <section>
              <h3 className="mb-3 font-display text-lg">Sizes</h3>
              <div className="flex flex-wrap gap-2">
                {p.sizes.map((s) => <button key={s.id} onClick={() => delSize(s.id)} className="border border-border px-3 py-1 text-sm hover:border-destructive">{s.size} ✕</button>)}
              </div>
              <div className="mt-2 flex gap-2"><input className={input} placeholder="Add size" value={newSize} onChange={(e) => setNewSize(e.target.value)} /><button onClick={addSize} className="border border-border px-4">Add</button></div>
            </section>
            <section>
              <h3 className="mb-3 font-display text-lg">Colors</h3>
              <div className="flex flex-wrap gap-2">
                {p.colors.map((c) => (
                  <button key={c.id} onClick={() => delColor(c.id)} className="flex items-center gap-2 border border-border px-3 py-1 text-sm hover:border-destructive">
                    {c.hex && <span className="h-3 w-3" style={{ backgroundColor: c.hex }} />}{c.name} ✕
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input className={input} placeholder="Color name" value={newColor.name} onChange={(e) => setNewColor({ ...newColor, name: e.target.value })} />
                <input type="color" value={newColor.hex} onChange={(e) => setNewColor({ ...newColor, hex: e.target.value })} className="h-10 w-12 bg-transparent" aria-label="Color" />
                <button onClick={addColor} className="border border-border px-4">Add</button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
