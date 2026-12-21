import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/brand";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: pageMeta("Contact Us – WhatsApp & Email", "Questions about sizes, 1:1 quality or shipping from China? Message us on WhatsApp or send us a message.") }),
  component: Contact,
});

function Contact() {
  const [f, setF] = useState({ name: "", email: "", message: "" });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email.trim() || !f.message.trim()) { toast.error("Please fill in every field"); return; }
    setBusy(true);
    const { error } = await supabase.from("contact_messages").insert({ name: f.name.trim(), email: f.email.trim(), message: f.message.trim(), subject: "ONIKAZE" });
    setBusy(false);
    if (error) { toast.error("Message not sent, please use WhatsApp"); return; }
    setF({ name: "", email: "", message: "" });
    toast.success("Message sent. We'll reply soon.");
  };
  const input = "w-full border border-border bg-transparent px-4 py-3 outline-hidden focus:border-primary";
  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-4 py-10 md:grid-cols-2">
      <div>
        <h1 className="font-display text-4xl md:text-5xl">Contact</h1>
        <p className="mt-4 text-muted-foreground">The fastest way to reach us is <span className="text-whatsapp">WhatsApp</span>. We reply 7 days a week.</p>
        <a href={whatsappUrl("Hi ONIKAZE!")} target="_blank" rel="noopener noreferrer" className="mt-8 inline-block bg-whatsapp px-8 py-5 font-display text-xl text-white">{WHATSAPP_DISPLAY}</a>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <input className={input} placeholder="Name" aria-label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className={input} type="email" placeholder="Email" aria-label="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <textarea className={input} rows={6} placeholder="Your message" aria-label="Message" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        <button disabled={busy} className="w-full bg-foreground py-4 font-display text-base text-background disabled:opacity-50">{busy ? "Sending…" : "Send message"}</button>
      </form>
    </div>
  );
}
