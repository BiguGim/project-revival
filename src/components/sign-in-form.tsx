import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";

type Mode = 'login' | 'signup' | 'reset';
export function SignInForm() {
 const [mode, setMode] = useState<Mode>('login');
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [message, setMessage] = useState('');
 const [busy, setBusy] = useState(false);
 const [ready, setReady] = useState(false);
 useEffect(() => setReady(true), []);
 async function submit(e: React.FormEvent) {
  e.preventDefault(); setBusy(true); setMessage('');
  try {
   if (mode === 'reset') {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/conta` });
    setMessage(error ? 'Não foi possível enviar o e-mail. Tente novamente.' : 'Confira seu e-mail para verificar sua conta e escolher uma nova senha.');
   } else if (mode === 'signup') {
    const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/` } });
    setMessage(error ? 'Não foi possível criar a conta. Confira os dados e tente novamente.' : 'Confira seu e-mail e confirme sua conta antes de entrar.');
   } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage('Não foi possível entrar. Confira seu e-mail, senha e confirmação de e-mail.');
   }
  } catch { setMessage('Não foi possível concluir agora. Tente novamente.'); }
  finally { setBusy(false); }
 }
 async function social(provider: 'google' | 'lovable') {
  setBusy(true); setMessage('');
  try {
   const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
   if (result.error) setMessage('Não foi possível entrar agora. Tente novamente.');
  } catch { setMessage('Não foi possível entrar agora. Tente novamente.'); }
  finally { setBusy(false); }
 }
 return <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
  <section className="w-full max-w-sm rounded-3xl border bg-card p-7 shadow-xl">
   <p className="text-sm font-medium text-primary-foreground">Instituto Passo a Passo</p>
   <h1 className="mt-1 text-2xl font-bold text-foreground">{mode === 'signup' ? 'Criar conta' : mode === 'reset' ? 'Escolher nova senha' : 'Entrar'}</h1>
   <p className="mt-2 text-sm text-muted-foreground">Seus pagamentos ficam salvos com segurança e acessíveis em qualquer aparelho.</p>
   <form onSubmit={submit} className="mt-5 space-y-4">
    <label className="block text-sm font-medium">E-mail<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border bg-background px-4 py-3" /></label>
    {mode !== 'reset' && <label className="block text-sm font-medium">Senha<input required type="password" minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border bg-background px-4 py-3" /></label>}
    <Button disabled={busy || !ready} className="h-12 w-full rounded-full">{busy ? 'Aguarde…' : mode === 'signup' ? 'Criar conta' : mode === 'reset' ? 'Enviar e-mail de verificação' : 'Entrar'}</Button>
   </form>
   {message && <p role="status" className="mt-3 text-sm text-primary-foreground">{message}</p>}
   {mode === 'login' && <button type="button" onClick={() => { setMode('reset'); setMessage(''); }} className="mt-3 text-sm font-medium text-primary-foreground">Esqueci minha senha / Primeiro acesso</button>}
   <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }} className="mt-3 w-full rounded-full border py-3 text-sm font-semibold">{mode === 'login' ? 'Criar conta' : 'Voltar para entrar'}</button>
   {mode !== 'reset' && <div className="mt-5 space-y-3 border-t pt-5">
    <Button type="button" variant="outline" disabled={busy || !ready} onClick={() => social('google')} className="h-12 w-full gap-2.5 rounded-full border-google-border bg-google-surface px-3 text-google-foreground hover:bg-google-surface [&_svg]:size-[18px]">
     <svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continuar com Google
    </Button>
    <Button type="button" variant="outline" disabled={busy || !ready} onClick={() => social('lovable')} className="h-12 w-full rounded-full [&_svg]:size-[18px]"><LovableMark />Continuar com Lovable</Button>
   </div>}
  </section>
 </div>;
}
