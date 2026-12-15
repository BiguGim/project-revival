import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { cabeca } from "@/lib/cabeca";
export const Route = createFileRoute('/conta')({ head: () => cabeca('Minha conta'), component: AccountPage });
function AccountPage() {
 const [password, setPassword] = useState('');
 const [message, setMessage] = useState('');
 const [busy, setBusy] = useState(false);
 return <PaginaInterna titulo="Minha conta">{() => <form className="max-w-md rounded-2xl border bg-card p-6" onSubmit={async e => {
  e.preventDefault(); setBusy(true);
  const { error } = await supabase.auth.updateUser({ password });
  setMessage(error ? 'Não foi possível atualizar a senha. Tente novamente.' : 'Nova senha salva.');
  setBusy(false); if (!error) setPassword('');
 }}><h2 className="text-xl font-bold">Escolher nova senha</h2><p className="mt-2 text-sm text-muted-foreground">Use pelo menos 8 caracteres.</p><label className="mt-4 block text-sm font-medium">Nova senha<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border bg-background px-4 py-3" /></label><button disabled={busy} className="mt-4 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground">{busy ? 'Salvando…' : 'Salvar senha'}</button>{message && <p role="status" className="mt-3 text-sm">{message}</p>}</form>}</PaginaInterna>;
}
