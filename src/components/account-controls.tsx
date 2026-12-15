import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { LogOut, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";

export function AccountControls({ perfil = false }: { perfil?: boolean }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [error, setError] = useState("");
  if (!session) return null;
  return <div className="flex flex-wrap items-center gap-2">
    {perfil ? <div className="flex min-w-0 flex-1 items-center gap-2">
      {session.user.image ? <img src={session.user.image} alt="" width={36} height={36} className="size-9 shrink-0 rounded-full object-cover" /> : <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">{(session.user.name || session.user.email || "C").slice(0, 1).toUpperCase()}</span>}
      <div className="min-w-0"><p className="max-w-32 truncate text-xs font-semibold">{session.user.name || session.user.email || "Minha conta"}</p><p className="mt-0.5 text-[10px] text-muted-foreground">Conta conectada</p></div>
    </div> : <span className="hidden max-w-32 truncate text-xs text-muted-foreground xl:block">{session.user.name || session.user.email || "Minha conta"}</span>}
    <Link to="/conta" aria-label="Gerenciar conta" className="rounded-full border bg-card p-3 text-muted-foreground"><Settings className="h-5 w-5" /></Link>
    <button aria-label="Sair" className="rounded-full border bg-card p-3 text-muted-foreground" onClick={async () => {
      await router.options.context.queryClient.cancelQueries();
      router.options.context.queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) setError("Não foi possível sair.");
      else await router.navigate({ to: "/", replace: true });
    }}><LogOut className="h-5 w-5" /></button>
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
  </div>;
}
