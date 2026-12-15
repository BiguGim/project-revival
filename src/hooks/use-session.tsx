import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppSession = { user: { id: string; email: string; name: string; image: string } };
const SessionContext = createContext<{ data: AppSession | null; isPending: boolean }>({ data: null, isPending: true });
function displaySession(session: Session | null): AppSession | null {
 if (!session) return null;
 const meta = session.user.user_metadata;
 return { user: { id: session.user.id, email: session.user.email ?? "", name: typeof meta['full_name'] === 'string' ? meta['full_name'] : '', image: typeof meta['avatar_url'] === 'string' ? meta['avatar_url'] : '' } };
}
export function AppSessionProvider({ children }: { children: ReactNode }) {
 const [state, setState] = useState<{ data: AppSession | null; isPending: boolean }>({ data: null, isPending: true });
 const qc = useQueryClient();
 const router = useRouter();
 useEffect(() => {
  let active = true;
  async function restore(session: Session | null) {
   if (session) {
    const { error } = await supabase.rpc('claim_migrated_identity');
    if (error) { console.error('Could not link imported records. Existing ownership was not changed.'); }
   }
   if (active) setState({ data: displaySession(session), isPending: false });
  }
  void supabase.auth.getSession().then(({ data }) => restore(data.session));
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
   if (!active) return;
   if (event === 'SIGNED_IN') { setState({ data: null, isPending: true }); queueMicrotask(() => void restore(session)); }
   else setState({ data: displaySession(session), isPending: false });
   if (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED') return;
   void router.invalidate();
   if (event !== 'SIGNED_OUT') void qc.invalidateQueries();
  });
  return () => { active = false; data.subscription.unsubscribe(); };
 }, [qc, router]);
 return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}
export const useSession = () => useContext(SessionContext);
