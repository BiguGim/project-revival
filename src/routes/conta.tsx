import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/conta")({ head: () => cabeca("Meu perfil"), component: AccountPage });

function idadePorData(data: string) {
 if (!data) return "";
 const nascimento = new Date(data + "T12:00:00");
 if (Number.isNaN(nascimento.getTime())) return "";
 const hoje = new Date();
 let idade = hoje.getFullYear() - nascimento.getFullYear();
 const aniversarioAindaNaoChegou = hoje.getMonth() < nascimento.getMonth() || (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());
 if (aniversarioAindaNaoChegou) idade--;
 return idade >= 0 ? String(idade) : "";
}

function dataLocal(valor?: string | null) {
 if (!valor) return "Não disponível";
 const d = new Date(valor);
 return Number.isNaN(d.getTime()) ? "Não disponível" : d.toLocaleDateString("pt-BR");
}

function AccountPage() {
 const [nome, setNome] = useState("");
 const [email, setEmail] = useState("");
 const [telefone, setTelefone] = useState("");
 const [nascimento, setNascimento] = useState("");
 const [matricula, setMatricula] = useState("");
 const [password, setPassword] = useState("");
 const [message, setMessage] = useState("");
 const [busy, setBusy] = useState(false);
 const [loading, setLoading] = useState(true);

 useEffect(() => {
  let ativo = true;
  void supabase.auth.getUser().then(({ data, error }) => {
   if (!ativo) return;
   if (error || !data.user) {
    setMessage("Não foi possível carregar os dados da conta.");
    setLoading(false);
    return;
   }
   const user = data.user;
   const meta = user.user_metadata ?? {};
   setNome(String(meta["full_name"] ?? meta["name"] ?? ""));
   setEmail(user.email ?? "");
   setTelefone(String(meta["phone"] ?? meta["telefone"] ?? ""));
   setNascimento(String(meta["birth_date"] ?? meta["data_nascimento"] ?? ""));
   setMatricula(user.created_at ?? "");
   setLoading(false);
  });
  return () => { ativo = false; };
 }, []);

 async function salvarPerfil(e: FormEvent) {
  e.preventDefault();
  setBusy(true);
  setMessage("");
  const { error } = await supabase.auth.updateUser({
   data: { full_name: nome.trim(), phone: telefone.trim(), birth_date: nascimento || null },
  });
  setMessage(error ? "Não foi possível salvar seus dados. Tente novamente." : "Dados pessoais atualizados com sucesso.");
  setBusy(false);
 }

 async function salvarSenha(e: FormEvent) {
  e.preventDefault();
  setBusy(true);
  setMessage("");
  const { error } = await supabase.auth.updateUser({ password });
  setMessage(error ? "Não foi possível atualizar a senha. Tente novamente." : "Nova senha salva.");
  setBusy(false);
  if (!error) setPassword("");
 }

 const campo = "mt-1.5 w-full rounded-xl border bg-background px-4 py-3 text-foreground outline-none focus:ring-2 focus:ring-ring";
 return <PaginaInterna titulo="Meu perfil">{() => <div className="grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.7fr)]">
  <form className="rounded-2xl border bg-card p-6" onSubmit={salvarPerfil}>
   <h2 className="text-xl font-bold">Dados pessoais</h2>
   <p className="mt-1 text-sm text-muted-foreground">Consulte e atualize as informações básicas da sua conta.</p>
   {loading ? <p className="mt-6 text-sm text-muted-foreground">Carregando perfil…</p> : <>
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
     <label className="block text-sm font-medium sm:col-span-2">Nome completo<input required autoComplete="name" value={nome} onChange={e => setNome(e.target.value)} className={campo} placeholder="Seu nome completo" /></label>
     <label className="block text-sm font-medium sm:col-span-2">E-mail<input type="email" value={email} readOnly className={campo+" opacity-70"} /></label>
     <label className="block text-sm font-medium">Telefone<input type="tel" autoComplete="tel" value={telefone} onChange={e => setTelefone(e.target.value)} className={campo} placeholder="(00) 00000-0000" /></label>
     <label className="block text-sm font-medium">Data de nascimento<input type="date" value={nascimento} onChange={e => setNascimento(e.target.value)} className={campo} /></label>
     <div className="rounded-xl bg-muted/60 p-4"><p className="text-xs font-medium text-muted-foreground">Idade</p><p className="mt-1 text-lg font-semibold">{nascimento ? (idadePorData(nascimento) ? idadePorData(nascimento)+" anos" : "Data inválida") : "Não informada"}</p></div>
     <div className="rounded-xl bg-muted/60 p-4"><p className="text-xs font-medium text-muted-foreground">Data de matrícula / criação do login</p><p className="mt-1 text-lg font-semibold">{dataLocal(matricula)}</p></div>
    </div>
    <button type="submit" disabled={busy} className="mt-6 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-60">{busy ? "Salvando…" : "Salvar dados pessoais"}</button>
   </>}
  </form>
  <form className="h-fit rounded-2xl border bg-card p-6" onSubmit={salvarSenha}>
   <h2 className="text-xl font-bold">Segurança da conta</h2><p className="mt-2 text-sm text-muted-foreground">Altere sua senha de acesso.</p>
   <label className="mt-4 block text-sm font-medium">Nova senha<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className={campo} placeholder="Pelo menos 8 caracteres" /></label>
   <button disabled={busy || !password} className="mt-4 rounded-full border px-5 py-3 font-semibold disabled:opacity-60">{busy ? "Salvando…" : "Atualizar senha"}</button>
  </form>
  {message && <p role="status" className="text-sm text-muted-foreground lg:col-span-2">{message}</p>}
 </div>}</PaginaInterna>;
}
