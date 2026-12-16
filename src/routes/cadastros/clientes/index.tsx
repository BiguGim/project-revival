import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, Pencil, Trash2, Copy, RotateCcw, PauseCircle, PlayCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { FotoAluno } from "@/components/foto-aluno";
import type { Mensalidade } from "@/lib/mensalidade";

const PIN_PADRAO = "2006";
const dataAniversario = (v: string | null) => v ? new Date(v + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function resumoMensal(m: Mensalidade | null) { if (!m) return "—"; return `${m.servico} · ${brl(m.valor)} · ${m.meses.length} ${m.meses.length === 1 ? "mês" : "meses"}`; }

export const Route = createFileRoute("/cadastros/clientes/")({
  head: () => cabeca("Alunos"),
  component: () => <PaginaInterna titulo="Alunos" trilha={[{ label: "Cadastros" }, { label: "Alunos" }]} acao={<Link to="/cadastros/clientes/novo" className={btnPrimario}>Novo aluno</Link>}>{(userId) => <Clientes userId={userId} />}</PaginaInterna>,
});

function Clientes({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [aba, setAba] = useState<"ativos"|"desativados"|"excluidos">("ativos");
  const { data: lista = [], isPending } = useQuery({
    queryKey: ["clientes", userId],
    queryFn: async () => { const { data, error } = await supabase.from("clientes").select("*").order("nome"); if (error) throw error; return data as any[]; },
  });
  const atualizar = async () => { await qc.invalidateQueries({ queryKey: ["clientes"] }); await qc.invalidateQueries({ queryKey: ["pagamentos"] }); };
  const pedirPin = () => window.prompt("Digite o PIN para confirmar:") === PIN_PADRAO;
  const excluir = async (c: any) => {
    if (!window.confirm(`Arquivar o cadastro de ${c.nome}? Ele poderá ser restaurado depois.`)) return;
    if (!pedirPin()) { window.alert("PIN incorreto. Nenhuma alteração foi feita."); return; }
    const { error } = await supabase.from("clientes").update({ excluido_em: new Date().toISOString() } as never).eq("id", c.id);
    if (error) window.alert("Não foi possível arquivar o aluno."); else await atualizar();
  };
  const duplicar = async (c: any) => {
    const { id, created_at, updated_at, ...dados } = c;
    const { error } = await supabase.from("clientes").insert({ ...dados, nome: `${c.nome} (cópia)`, matricula_ativa: true, desativado_em: null, motivo_desativacao: null, excluido_em: null } as never);
    if (error) window.alert("Não foi possível duplicar o cadastro."); else { await atualizar(); window.alert("Cadastro duplicado. Revise os dados e a cobrança antes de usar."); }
  };
  const alternarMatricula = async (c: any) => {
    const ativar = c.matricula_ativa === false;
    let motivo = "";
    if (!ativar) { motivo = window.prompt(`Informe o motivo da desativação de ${c.nome}:`)?.trim() || ""; if (!motivo) { window.alert("Informe o motivo para desativar a matrícula."); return; } }
    if (!pedirPin()) { window.alert("PIN incorreto. Nenhuma alteração foi feita."); return; }
    const { error } = await supabase.from("clientes").update(ativar ? { matricula_ativa: true, desativado_em: null, motivo_desativacao: null } as never : { matricula_ativa: false, desativado_em: new Date().toISOString(), motivo_desativacao: motivo } as never).eq("id", c.id);
    if (error) window.alert("Não foi possível atualizar a matrícula."); else await atualizar();
  };
  const restaurar = async (c: any) => {
    if (!window.confirm(`Restaurar o cadastro de ${c.nome}?`)) return;
    if (!pedirPin()) { window.alert("PIN incorreto."); return; }
    const { error } = await supabase.from("clientes").update({ excluido_em: null } as never).eq("id", c.id);
    if (error) window.alert("Não foi possível restaurar o aluno."); else await atualizar();
  };
  const exibidos = lista.filter((c) => aba === "excluidos" ? !!c.excluido_em : !c.excluido_em && (aba === "desativados" ? c.matricula_ativa === false : c.matricula_ativa !== false));
  const filtrados = useMemo(() => exibidos.filter((c) => [c.nome,c.responsavel,c.data_nascimento,c.celular,c.telefone,c.email].filter(Boolean).join(" ").toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"))), [exibidos,busca]);
  if (isPending) return null;
  return <div className="space-y-4">
    <div className="rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-foreground">Lista de alunos</h2><p className="text-xs text-muted-foreground">{filtrados.length} registro(s)</p></div><div className="relative w-full sm:max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Pesquisar aluno" className="h-10 w-full rounded-full border bg-background pl-9 pr-4 text-sm"/></div></div>
      <div className="mt-4 flex flex-wrap gap-2">{([{id:"ativos",label:"Matrículas ativas"},{id:"desativados",label:"Matrículas desativadas"},{id:"excluidos",label:"Cadastros excluídos"}] as const).map(x=><button key={x.id} onClick={()=>setAba(x.id)} className={`rounded-full px-4 py-2 text-sm font-semibold ${aba===x.id?"bg-foreground text-background":"bg-muted text-muted-foreground"}`}>{x.label}</button>)}</div>
    </div>
    <div className="overflow-x-auto rounded-3xl border bg-card p-4 sm:p-6"><table className="w-full min-w-[62rem] text-sm">
      <thead><tr className="bg-sky-50 text-left text-slate-600 dark:bg-sky-950/50 dark:text-sky-100"><th className="px-3 py-3">Aluno</th><th className="px-3 py-3">Responsável</th><th className="px-3 py-3">Aniversário</th><th className="px-3 py-3">Contato</th><th className="px-3 py-3">Cobrança mensal</th><th className="px-3 py-3 text-right">Ações</th></tr></thead>
      <tbody>{filtrados.map(c=><tr key={c.id} className="border-b text-muted-foreground last:border-0">
        <td className="px-3 py-3 font-medium text-foreground"><Link to="/cadastros/clientes/$id" params={{id:c.id}} className="flex items-center gap-2 hover:text-primary-foreground">{c.foto?<FotoAluno path={c.foto}/>:<span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{String(c.nome||"?").split(" ").map((p:string)=>p[0]).slice(0,2).join("").toUpperCase()}</span>}<span>{c.nome}</span></Link>{aba==="desativados"&&<p className="mt-1 text-xs text-amber-700">Motivo: {c.motivo_desativacao||"Não informado"}</p>}</td>
        <td className="px-3 py-3">{c.responsavel||"—"}</td><td className="px-3 py-3">{dataAniversario(c.data_nascimento)}</td><td className="px-3 py-3">{c.celular||c.telefone||c.email||"—"}</td><td className="px-3 py-3">{resumoMensal(c.mensalidade as Mensalidade|null)}</td>
        <td className="px-3 py-3 text-right"><span className="inline-flex flex-wrap justify-end gap-3">
          {aba==="excluidos"?<button onClick={()=>restaurar(c)} className="inline-flex items-center gap-1 text-primary-foreground"><RotateCcw className="h-3.5 w-3.5"/>Restaurar</button>:<><button onClick={()=>duplicar(c)} title="Duplicar cadastro" className="text-primary-foreground"><Copy className="h-4 w-4"/></button>{aba==="ativos"&&<button onClick={()=>alternarMatricula(c)} title="Desativar matrícula" className="text-amber-600"><PauseCircle className="h-4 w-4"/></button>}{aba==="desativados"&&<button onClick={()=>alternarMatricula(c)} title="Reativar matrícula" className="text-emerald-600"><PlayCircle className="h-4 w-4"/></button>}<Link to="/cadastros/clientes/$id" params={{id:c.id}} className="inline-flex items-center gap-1 text-primary-foreground"><Pencil className="h-3.5 w-3.5"/>Alterar</Link><button onClick={()=>excluir(c)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5"/>Excluir</button></>}
        </span></td>
      </tr>)}</tbody></table>{!filtrados.length&&<p className="py-10 text-center text-sm text-muted-foreground">Nenhum aluno nesta aba.</p>}</div>
  </div>;
}
