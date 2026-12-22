import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase, Profile } from "./lib/supabase";
interface Ctx { profile: Profile | null; loading: boolean; signOut: () => Promise<void> }
const AuthCtx = createContext<Ctx>({ profile: null, loading: true, signOut: async () => {} });
export const useAuth = () => useContext(AuthCtx);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  async function load(uid?: string) {
    if (!uid) { setProfile(null); setLoading(false); return; }
    let { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
    if (!data) {
      // conta do EVA entrando no Penedo pela 1ª vez: cria o pedido de acesso (inativo)
      await supabase.rpc("pedir_acesso");
      ({ data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle());
    }
    setProfile(data as Profile | null); setLoading(false);
  }
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => load(data.session?.user.id));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { load(s?.user.id); });
    return () => sub.subscription.unsubscribe();
  }, []);
  return <AuthCtx.Provider value={{ profile, loading, signOut: async () => { await supabase.auth.signOut(); } }}>{children}</AuthCtx.Provider>;
}
