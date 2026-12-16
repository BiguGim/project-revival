import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, Download, Wallet, CreditCard, CalendarDays, X, Receipt, Hash, Clock3, Building2, UserRound } from "lucide-react";
import { PaginaInterna } from "@/components/pagina-interna";
import { btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { brl, dataBR, hojeISO } from "@/lib/cobranca";
import { q } from "@/lib/consultas";
import { nomeMes } from "@/lib/mensalidade";
import { normalizarDadosPix } from "@/lib/pix";

export const Route = createFileRoute("/cobrancas/mensalidades/")({
  head: () => cabeca("Financeiro · Mensalidades"),
  component: () => (
    <PaginaInterna titulo="Financeiro" trilha={[{ label: "Financeiro" }, { label: "Mensalidades" }]} acao={<Link to="/cobrancas/mensalidades/nova" className={btnPrimario}>Nova mensalidade</Link>}>
      {(userId) => <FinanceiroMensalidades userId={userId} />}
    </PaginaInterna>
  ),
});

type Status = "Pago" | "Pendente" | "Atrasado";
type Linha = {
  id: string; clienteId: string; nome: string; responsavel: string; email: string; telefone: string;
  turma: string; horario: string; valor: number; mes: string; vencimento: string; status: Status;
  pagamento: any | null;
};
const HOJE = hojeISO();
const isoMes = (d: string) => (d || "").slice(0, 7);
const fmtData = (d?: string | null) => d ? dataBR(d.slice(0, 10)) : "—";

function FinanceiroMensalidades({ userId }: { userId: string }) {
  const { data: clientes = [], isLoading: carregandoClientes } = useQuery(q.clientes(userId));
  const { data: pagamentos = [], isLoading: carregandoPagamentos } = useQuery(q.pagamentos(userId));
  const { data: carteiras = [] } = useQuery(q.carteiras(userId));
  const [busca, setBusca] = useState("");
  const [turma, setTurma] = useState("Todas");
  const [statusFiltro, setStatusFiltro] = useState("Todos");
  const [mesFiltro, setMesFiltro] = useState("Todos");
  const [pagina, setPagina] = useState(1);
  const [selecionada, setSelecionada] = useState<Linha | null>(null);
  const [mostrarDesativados, setMostrarDesativados] = useState(false);
  const porPagina = 10;

  const linhasBase = useMemo<Linha[]>(() => {
    const linhas: Linha[] = [];
    for (const cliente of clientes as any[]) {
      if (cliente.matricula_ativa === false || cliente.excluido_em) continue;
      const mensalidade = cliente.mensalidade && typeof cliente.mensalidade === "object" ? cliente.mensalidade : null;
      if (!mensalidade || !Array.isArray(mensalidade.meses)) continue;
      for (const item of mensalidade.meses) {
        if (!item?.mes || !item?.vencimento) continue;
        const pagamento = (pagamentos as any[]).find((p) =>
          isoMes(p.data) === item.mes &&
          (String(p.aluno || "").trim().toLocaleLowerCase() === String(cliente.nome || "").trim().toLocaleLowerCase()
            || String(p.cliente || "").trim().toLocaleLowerCase() === String(cliente.nome || "").trim().toLocaleLowerCase())
          && p.status === "pago"
        ) ?? null;
        const status: Status = pagamento ? "Pago" : item.vencimento < HOJE ? "Atrasado" : "Pendente";
        linhas.push({
          id: cliente.id + ":" + item.mes, clienteId: cliente.id, nome: cliente.nome,
          responsavel: cliente.responsavel || "", email: cliente.email || "",
          telefone: cliente.telefone || cliente.celular || "", turma: cliente.turma || "—",
          horario: "", valor: Number(mensalidade.valor || cliente.valor_mensalidade || 0),
          mes: item.mes, vencimento: item.vencimento, status, pagamento,
        });
      }
    }
    return linhas.sort((a, b) => b.mes.localeCompare(a.mes) || a.nome.localeCompare(b.nome));
  }, [clientes, pagamentos]);

  const alunosDesativados = (clientes as any[]).filter((c) => c.matricula_ativa === false && !c.excluido_em);
  const resumoDesativados = alunosDesativados.map((c) => {
    const pagamentosAluno = (pagamentos as any[]).filter((p) =>
      p.status === "pago" &&
      (String(p.aluno || "").trim().toLocaleLowerCase() === String(c.nome || "").trim().toLocaleLowerCase()
       || String(p.cliente || "").trim().toLocaleLowerCase() === String(c.nome || "").trim().toLocaleLowerCase())
    );
    return { cliente: c, quantidade: pagamentosAluno.length, recebido: pagamentosAluno.reduce((s, p) => s + Number(p.valor || 0), 0) };
  });
  const turmas = Array.from(new Set(linhasBase.map((l) => l.turma).filter((t) => t && t !== "—")));
  const meses = Array.from(new Set(linhasBase.map((l) => l.mes))).sort((a,b) => b.localeCompare(a));
  const filtrados = linhasBase.filter((l) =>
    (turma === "Todas" || l.turma === turma) &&
    (statusFiltro === "Todos" || l.status === statusFiltro) &&
    (mesFiltro === "Todos" || l.mes === mesFiltro) &&
    (l.nome + l.responsavel + l.email).toLocaleLowerCase().includes(busca.toLocaleLowerCase())
  );
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  const linhas = filtrados.slice((pagina - 1) * porPagina, pagina * porPagina);
  const recebidos = filtrados.filter((l) => l.status === "Pago").reduce((s,l) => s + l.valor, 0);
  const total = filtrados.reduce((s,l) => s + l.valor, 0);
  const exportar = () => {
    const cabecalho = ["Aluno", "Responsável", "Turma", "Mês", "Valor", "Vencimento", "Status", "Data pagamento", "Forma", "ID transação"];
    const dados = filtrados.map((l) => [l.nome,l.responsavel,l.turma,nomeMes(l.mes),l.valor.toFixed(2).replace(".",","),l.vencimento,l.status,l.pagamento?.data || "",l.pagamento?.tipo || "",normalizarDadosPix(l.pagamento?.dados_pix).transacao]);
    const csv = [cabecalho,...dados].map((linha) => linha.map((v) => '"' + String(v ?? "").replaceAll('"','""') + '"').join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));
    const a = document.createElement("a"); a.href=url; a.download="mensalidades.csv"; a.click(); URL.revokeObjectURL(url);
  };
  const carteiraNome = (id?: string | null) => (carteiras as any[]).find((c) => c.id === id)?.nome || "Não informado";
  const pix = normalizarDadosPix(selecionada?.pagamento?.dados_pix);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold text-foreground">Mensalidades</h2><p className="mt-1 text-xs text-muted-foreground">Acompanhamento dos meses cadastrados para cada aluno e dos pagamentos registrados.</p></div>
        <button type="button" onClick={exportar} className="inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"><Download className="h-4 w-4" />Exportar planilha</button>
      </div>
      <section className="rounded-2xl border bg-card p-4">
        <button type="button" onClick={() => setMostrarDesativados((v) => !v)} className="flex w-full items-center justify-between text-left">
          <span><strong className="text-foreground">Alunos desativados</strong><span className="ml-2 rounded-full bg-muted px-2 py-1 text-xs">{alunosDesativados.length}</span><span className="mt-1 block text-xs text-muted-foreground">Veja o motivo da desativação e quanto já foi recebido de cada aluno.</span></span>
          <span className="text-sm font-semibold text-primary-foreground">{mostrarDesativados ? "Ocultar" : "Abrir aba"}</span>
        </button>
        {mostrarDesativados && <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[40rem] text-left text-sm"><thead><tr className="border-b text-muted-foreground"><th className="px-3 py-2">Aluno</th><th className="px-3 py-2">Motivo da desativação</th><th className="px-3 py-2">Mensalidades recebidas</th><th className="px-3 py-2">Total recebido</th></tr></thead><tbody>{resumoDesativados.map(({cliente,quantidade,recebido})=><tr key={cliente.id} className="border-b last:border-0"><td className="px-3 py-3 font-semibold text-foreground">{cliente.nome}</td><td className="px-3 py-3 text-muted-foreground">{cliente.motivo_desativacao || "Não informado"}</td><td className="px-3 py-3">{quantidade}</td><td className="px-3 py-3 font-semibold">{brl(recebido)}</td></tr>)}</tbody></table>{!resumoDesativados.length&&<p className="py-6 text-center text-sm text-muted-foreground">Nenhum aluno desativado.</p>}</div>}
      </section>
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border bg-card p-4"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Wallet className="h-4 w-4"/>Valor recebido</div><p className="mt-2 text-2xl font-bold text-foreground">{brl(recebidos)}</p></div>
        <div className="rounded-2xl border bg-card p-4"><div className="flex items-center gap-2 text-sm text-muted-foreground"><CreditCard className="h-4 w-4"/>Total dos meses filtrados</div><p className="mt-2 text-2xl font-bold text-foreground">{brl(total)}</p></div>
      </section>
      <section className="rounded-3xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-foreground">Lista de mensalidades</h3><p className="text-xs text-muted-foreground">Clique no status de cada mês para abrir os dados correspondentes.</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{filtrados.length} registros</span></div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative"><span className="sr-only">Buscar aluno</span><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={busca} onChange={(e)=>{setBusca(e.target.value);setPagina(1);}} placeholder="Buscar aluno ou responsável" className="w-full rounded-xl border bg-background py-2.5 pl-9 pr-3 text-sm"/></label>
          <select aria-label="Filtrar mês" value={mesFiltro} onChange={(e)=>{setMesFiltro(e.target.value);setPagina(1);}} className="rounded-xl border bg-background px-3 py-2.5 text-sm"><option value="Todos">Todos os meses</option>{meses.map((m)=><option key={m} value={m}>{nomeMes(m)}</option>)}</select>
          <select aria-label="Filtrar turma" value={turma} onChange={(e)=>{setTurma(e.target.value);setPagina(1);}} className="rounded-xl border bg-background px-3 py-2.5 text-sm"><option value="Todas">Todas as turmas</option>{turmas.map((t)=><option key={t} value={t}>{t}</option>)}</select>
          <select aria-label="Filtrar status" value={statusFiltro} onChange={(e)=>{setStatusFiltro(e.target.value);setPagina(1);}} className="rounded-xl border bg-background px-3 py-2.5 text-sm"><option value="Todos">Todos os status</option><option value="Pago">Pago</option><option value="Pendente">Pendente</option><option value="Atrasado">Atrasado</option></select>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[65rem] text-left text-xs">
            <thead><tr className="border-b bg-muted/60 text-muted-foreground">{["Estudante / responsável","Turma","Mês de referência","Mensalidade","Vencimento","Data do pagamento","Forma de pagamento","Status"].map((h)=><th key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {linhas.map((l)=><tr key={l.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="px-3 py-3"><p className="font-semibold text-foreground">{l.nome}</p><p className="mt-0.5 text-muted-foreground">{l.responsavel || "Responsável não informado"}</p></td>
                <td className="px-3 py-3 text-foreground">{l.turma}</td><td className="px-3 py-3 text-foreground">{nomeMes(l.mes)}</td>
                <td className="px-3 py-3 font-semibold text-foreground">{brl(l.valor)}</td><td className="px-3 py-3 text-muted-foreground">{fmtData(l.vencimento)}</td>
                <td className="px-3 py-3 text-muted-foreground">{fmtData(l.pagamento?.data)}</td><td className="px-3 py-3 text-muted-foreground">{l.pagamento?.tipo ? String(l.pagamento.tipo).toUpperCase() : "—"}</td>
                <td className="px-3 py-3"><button type="button" onClick={()=>setSelecionada(l)} className={"inline-flex cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold transition hover:ring-2 hover:ring-primary/40 "+(l.status==="Pago"?"bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300":l.status==="Pendente"?"bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300":"bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300")}>{l.status}</button></td>
              </tr>)}
            </tbody>
          </table>
          {!carregandoClientes && !carregandoPagamentos && !linhas.length && <p className="py-10 text-center text-sm text-muted-foreground">{linhasBase.length ? "Nenhuma mensalidade encontrada com esses filtros." : "Nenhuma mensalidade cadastrada para os alunos."}</p>}
          {(carregandoClientes || carregandoPagamentos) && <p className="py-10 text-center text-sm text-muted-foreground">Carregando mensalidades…</p>}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><span>Página {pagina} de {totalPaginas}</span><div className="flex gap-2"><button type="button" disabled={pagina<=1} onClick={()=>setPagina((p)=>p-1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Anterior</button><button type="button" disabled={pagina>=totalPaginas} onClick={()=>setPagina((p)=>p+1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Próxima</button></div></div>
      </section>

      {selecionada && <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 p-3 sm:p-6" onMouseDown={(e)=>{if(e.target===e.currentTarget)setSelecionada(null);}}>
        <section role="dialog" aria-modal="true" aria-labelledby="detalhe-mensalidade-titulo" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border bg-card p-5 shadow-2xl sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Detalhes da mensalidade</p><h3 id="detalhe-mensalidade-titulo" className="mt-1 text-xl font-bold text-foreground">{selecionada.nome}</h3><p className="mt-1 text-sm text-muted-foreground">{nomeMes(selecionada.mes)} · vencimento {fmtData(selecionada.vencimento)}</p></div><button type="button" aria-label="Fechar detalhes" onClick={()=>setSelecionada(null)} className="rounded-xl p-2 text-muted-foreground hover:bg-muted"><X className="h-5 w-5"/></button></div>
          <div className="mt-4 rounded-2xl bg-muted/60 p-4"><p className="text-xs text-muted-foreground">Status</p><p className="mt-1 text-lg font-bold text-foreground">{selecionada.status}</p><p className="mt-1 text-sm text-muted-foreground">Valor: {brl(selecionada.valor)}</p></div>
          {selecionada.pagamento ? <>
            <h4 className="mt-5 font-bold text-foreground">Registro do pagamento</h4>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <Info label="Data do pagamento" value={fmtData(selecionada.pagamento.data)}/>
              <Info label="Forma de pagamento" value={String(selecionada.pagamento.tipo || "—").toUpperCase()}/>
              <Info label="Pagador cadastrado" value={selecionada.pagamento.cliente || selecionada.responsavel || "—"}/>
              <Info label="Quem recebeu" value={carteiraNome(selecionada.pagamento.carteira_id)}/>
              <Info label="Banco de quem pagou" value={pix.pagador.banco}/>
              <Info label="Titular de quem pagou" value={pix.pagador.titular}/>
              <Info label="Banco de quem recebeu" value={pix.recebedor.banco}/>
              <Info label="Titular de quem recebeu" value={pix.recebedor.titular}/>
              <Info label="Hora da transferência" value={pix.hora}/>
              <Info label="ID da transação" value={pix.transacao}/>
              <Info label="Observações" value={selecionada.pagamento.obs}/>
            </dl>
            {Array.isArray(selecionada.pagamento.anexos) && selecionada.pagamento.anexos.length>0 && <div className="mt-4 rounded-xl border p-3"><p className="text-sm font-semibold text-foreground">Comprovantes anexados</p>{selecionada.pagamento.anexos.map((a:any,i:number)=><p key={i} className="mt-1 text-sm text-muted-foreground">{a.nome}</p>)}</div>}
          </> : <div className="mt-5 rounded-2xl border border-dashed p-4"><p className="font-semibold text-foreground">Nenhum pagamento registrado para este mês.</p><p className="mt-1 text-sm text-muted-foreground">Este status está vinculado ao aluno e ao mês selecionado. Quando o pagamento for lançado no Dashboard com o nome do aluno e a data deste mês, os detalhes aparecerão aqui.</p></div>}
        </section>
      </div>}
    </div>
  );
}

function Info({label,value}:{label:string;value?:string|null}) {
  return <div className="min-w-0 rounded-xl bg-muted/40 p-3"><dt className="text-[11px] font-medium text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-foreground">{value || "Não informado"}</dd></div>;
}
