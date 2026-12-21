import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: pageMeta("Staff sign in", "Staff area", { noindex: true }) }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    if (error) { toast.error("Wrong email or password"); return; }
    navigate({ to: "/admin" });
  };
  const input = "w-full border border-border bg-transparent px-4 py-3 outline-hidden focus:border-primary";
  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <h1 className="font-display text-4xl">Staff</h1>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <input className={input} type="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" placeholder="Password" aria-label="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button disabled={busy} className="w-full bg-primary py-4 font-display text-base text-primary-foreground disabled:opacity-50">{busy ? "…" : "Sign in"}</button>
      </form>
    </div>
  );
}
