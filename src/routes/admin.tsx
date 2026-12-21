import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogOut, Plus, Search, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { brandLabel, catalogQuery, priceText, thumbUrl, type Product } from "@/lib/catalog";
import { pageMeta } from "@/lib/seo";
import { useAdmin } from "@/hooks/useAdmin";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { ReviewsPanel } from "@/components/admin/ReviewsPanel";
import { deleteOwnProduct } from "@/lib/own";
import { OffersPanel } from "@/components/admin/OffersPanel";
import { WatermarkedImage } from "@/components/site/WatermarkedImage";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: pageMeta("Admin", "Store admin", { noindex: true }) }),
  component: Admin,
});

type Tab = "products" | "reviews" | "offers" | "messages";

function Admin() {
  const auth = useAdmin();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("products");
  useEffect(() => {
    if (auth.status === "out") navigate({ to: "/login" });
  }, [auth.status, navigate]);

  if (auth.status === "loading" || auth.status === "out") return <div className="py-32 text-center text-muted-foreground">Loading…</div>;
  if (auth.status === "denied")
    return (
      <div className="py-32 text-center">
        <p className="font-display text-2xl">No admin access</p>
        <button onClick={() => supabase.auth.signOut()} className="mt-4 underline">Sign out</button>
      </div>
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Back office</p>
          <h1 className="font-display text-4xl">Admin</h1>
        </div>
        <button onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }} className="flex items-center gap-2 border border-border px-4 py-2 text-sm uppercase"><LogOut className="h-4 w-4" /> Sign out</button>
      </div>
      <div className="mb-8 grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {(["products", "reviews", "offers", "messages"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`flex-1 py-3 font-display text-base ${tab === t ? "bg-primary text-primary-foreground" : "bg-background"}`}>{t}</button>
        ))}
      </div>
      {tab === "products" && <ProductsPanel />}
      {tab === "reviews" && <ReviewsPanel />}
      {tab === "offers" && <OffersPanel />}
      {tab === "messages" && <MessagesPanel />}
    </div>
  );
}

function ProductsPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(catalogQuery());
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState("");
  const [editing, setEditing] = useState<Product | null | "new">(null);
  const [shown, setShown] = useState(60);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["catalog"] });
    void qc.invalidateQueries({ queryKey: ["product"] });
    void qc.invalidateQueries({ queryKey: ["brands"] });
    void qc.invalidateQueries({ queryKey: ["categories"] });
  };
  if (isLoading || !data) return <p className="text-muted-foreground">Loading products…</p>;
  const brandName = new Map(data.brands.map((b) => [b.id, brandLabel(b.name)]));
  const list = data.products.filter((p) => (!brand || p.brand_id === brand) && `${p.title} ${brandName.get(p.brand_id) ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  const remove = async (p: Product) => {
    if (!confirm(p.own ? `Delete "${p.title}"?` : `"${p.title}" is also shown on your other sites. Delete it everywhere?`)) return;
    if (p.own) {
      try {
        await deleteOwnProduct(p);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Delete failed");
        return;
      }
    } else {
      const { error } = await supabase.from("products").delete().eq("id", p.id);
      if (error) { toast.error(error.message); return; }
    }
    toast.success("Deleted");
    refresh();
  };

  return (
    <>
      <div className="mb-4 grid gap-2 md:grid-cols-[minmax(0,1fr)_220px_auto]">
        <div className="flex items-center gap-2 border border-border px-3"><Search className="h-4 w-4" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" className="w-full bg-transparent py-3 outline-hidden" /></div>
        <select value={brand} onChange={(e) => setBrand(e.target.value)} className="border border-border bg-background px-3 py-3" aria-label="Filter by brand">
          <option value="">All brands</option>
          {data.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button onClick={() => setEditing("new")} className="flex items-center justify-center gap-2 bg-primary px-5 py-3 font-display text-sm text-primary-foreground"><Plus className="h-5 w-5" /> New product</button>
      </div>
      <p className="mb-3 text-sm text-muted-foreground">{list.length} products · {list.filter((p) => p.own).length} only on this site. New products you create here never appear on your other sites.</p>
      <div className="divide-y divide-border border border-border">
        {list.slice(0, shown).map((p) => (
          <div key={p.id} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 p-3 hover:bg-card">
            <div className="h-14 w-14 bg-muted">{p.images[0] && <WatermarkedImage src={thumbUrl(p.images[0].url, 120)} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
            <button onClick={() => setEditing(p)} className="min-w-0 text-left">
              <p className="truncate font-semibold">{p.title}</p>
              <p className="text-xs text-muted-foreground">{brandName.get(p.brand_id)} · {priceText(p)} · {p.images.length} photos · {p.own ? <strong className="text-foreground">Only this site</strong> : "Shared with other sites"}</p>
            </button>
            <div className="flex gap-2">
              <button onClick={() => setEditing(p)} className="border border-border px-3 py-1.5 text-sm">Edit</button>
              <button onClick={() => remove(p)} aria-label="Delete product" className="border border-border px-2 hover:border-destructive"><Trash2 className="h-4 w-4 text-destructive" /></button>
            </div>
          </div>
        ))}
      </div>
      {shown < list.length && <button onClick={() => setShown((n) => n + 60)} className="mt-4 w-full border border-border py-3">Show more</button>}
      {editing && (
        <ProductEditor
          product={editing === "new" ? null : editing}
          brands={data.brands}
          categories={data.categories}
          onClose={() => setEditing(null)}
          onSaved={refresh}
        />
      )}
    </>
  );
}

type Msg = { id: string; name: string; email: string; phone: string | null; subject: string | null; message: string; read: boolean; created_at: string };

function MessagesPanel() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const load = () => supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(300).then(({ data }) => setMsgs((data ?? []) as Msg[]));
  useEffect(() => { void load(); }, []);
  const toggle = async (m: Msg) => { await supabase.from("contact_messages").update({ read: !m.read }).eq("id", m.id); void load(); };
  const del = async (m: Msg) => { if (confirm("Delete message?")) { await supabase.from("contact_messages").delete().eq("id", m.id); void load(); } };
  if (!msgs.length) return <p className="text-muted-foreground">No messages.</p>;
  return (
    <div className="space-y-3">
      {msgs.map((m) => (
        <div key={m.id} className={`border p-4 ${m.read ? "border-border" : "border-primary"}`}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <div className="min-w-0">
              <p className="truncate font-bold">{m.name} · <a href={`mailto:${m.email}`} className="text-primary">{m.email}</a></p>
              <p className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString()} {m.subject && `· ${m.subject}`}</p>
            </div>
            <div className="flex gap-2 text-sm">
              <button onClick={() => toggle(m)} className="border border-border px-2">{m.read ? "Unread" : "Read"}</button>
              <button onClick={() => del(m)} aria-label="Delete"><Trash2 className="h-4 w-4 text-destructive" /></button>
            </div>
          </div>
          <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
        </div>
      ))}
    </div>
  );
}
