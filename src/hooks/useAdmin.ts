import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type AdminState = { status: "loading" | "out" | "denied" | "ok"; session: Session | null };

export function useAdmin(): AdminState {
  const [state, setState] = useState<AdminState>({ status: "loading", session: null });
  useEffect(() => {
    let alive = true;
    const check = async (session: Session | null) => {
      if (!session) return alive && setState({ status: "out", session: null });
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      const ok = (data ?? []).some((r: { role: string }) => r.role === "admin");
      if (alive) setState({ status: ok ? "ok" : "denied", session });
    };
    supabase.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { void check(s); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);
  return state;
}
