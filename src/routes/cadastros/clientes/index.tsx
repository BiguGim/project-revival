import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnContorno, btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { FotoAluno } from "@/components/foto-aluno";
import type { Mensalidade } from "@/lib/mensalidade";

const dataAniversario = (v: string | null) => v ? new Date(v + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function resumoMensal(m: Mensalidade | null) {
  if (!m) return "—";
  return `${m.servico} · ${brl(m.valor)} · ${m.meses.length} ${m.meses.length === 1 ? "mês" : "meses"}`;
}

export const Route = createFileRoute("/cadastros/clientes/")({
  head: () => cabeca("Alunos"),
  component: () => (
    <PaginaInterna titulo="Alunos" trilha={[{ label: "Cadastros" }, { label: "Alunos" }]} acao={<Link to="/cadastros/clientes/novo" className={btnPrimario}>Novo aluno</Link>}>
      {(userId) => <Clientes userId={userId} />}
    </PaginaInterna>
  ),
});

function Clientes({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const { data: lista, isPending } = useQuery({
    queryKey: ["clientes", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const excluir = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir o aluno ${nome}?`)) return;
    await supabase.from("clientes").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["clientes"] });
  };
  const filtrados = useMemo(() => (lista ?? []).filter((c) => [c.nome, c.responsavel, c.data_nascimento, c.celular, c.telefone, c.email].filter(Boolean).join(" ").toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"))), [lista, busca]);
  if (isPending || !lista) return null;
  if (lista.length === 0)
    return (
      <Vazio titulo="Vamos cadastrar seus alunos?" acao={<Link to="/cadastros/clientes/novo" className={btnContorno}>Cadastrar</Link>}>
        <p>Para começar a emitir suas cobranças, primeiro precisamos cadastrar seus alunos, ok?</p>
        <p>Clique no botão abaixo para começar.</p>
      </Vazio>
    );
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-base font-bold text-foreground">Lista de Alunos</h2><p className="text-xs text-muted-foreground">{filtrados.length} aluno(s) encontrado(s)</p></div>
        <div className="relative w-full sm:max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar por nome, documento ou contato" className="h-10 w-full rounded-full border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
      </div>
      <div className="overflow-x-auto rounded-3xl border bg-card p-4 sm:p-6">
      <table className="w-full min-w-[54rem] text-sm">
        <thead><tr className="bg-sky-50 text-left text-slate-600 dark:bg-sky-950/50 dark:text-sky-100"><th className="rounded-l-lg px-3 py-3 font-semibold">Aluno</th><th className="px-3 py-3 font-semibold">Responsável</th><th className="px-3 py-3 font-semibold">Aniversário</th><th className="px-3 py-3 font-semibold">Contato</th><th className="px-3 py-3 font-semibold">Cobrança mensal</th><th className="rounded-r-lg px-3 py-3 text-right font-semibold">Ações</th></tr></thead>
        <tbody>
          {filtrados.map((c) => (
            <tr key={c.id} className="border-b last:border-0 text-muted-foreground hover:bg-muted/40">
              <td className="px-3 py-3 font-medium text-foreground"><Link to="/cadastros/clientes/$id" params={{ id: c.id }} className="flex items-center gap-2 hover:text-primary-foreground">{c.foto ? <FotoAluno path={c.foto} /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{c.nome.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span>}<span>{c.nome}</span></Link></td>
              <td className="px-3 py-3">{c.responsavel || "—"}</td>
              <td className="px-3 py-3">{dataAniversario(c.data_nascimento)}</td>
              <td className="px-3 py-3">{c.celular || c.telefone || c.email || "—"}</td>
              <td className="px-3 py-3">{resumoMensal(c.mensalidade as unknown as Mensalidade | null)}</td>
              <td className="px-3 py-3 text-right"><span className="inline-flex items-center gap-3"><Link to="/cadastros/clientes/$id" params={{ id: c.id }} className="inline-flex items-center gap-1 text-primary-foreground"><Pencil className="h-3.5 w-3.5" />Alterar</Link><button onClick={() => excluir(c.id, c.nome)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button></span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {filtrados.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Nenhum aluno encontrado para essa pesquisa.</p>}
      </div>
    </div>
  );
}
