import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarDays, CreditCard, Download, Search, Wallet } from "lucide-react";
import { PaginaInterna } from "@/components/pagina-interna";
import { btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { brl, dataBR, hojeISO } from "@/lib/cobranca";
import { q } from "@/lib/consultas";

export const Route = createFileRoute("/cobrancas/mensalidades/")({
  head: () => cabeca("Financeiro · Mensalidades"),
  component: () => (
    <PaginaInterna titulo="Financeiro" trilha={[{ label: "Financeiro" }, { label: "Mensalidades" }]} acao={<Link to="/cobrancas/mensalidades/nova" className={btnPrimario}>Nova mensalidade</Link>}>
      {(userId) => <FinanceiroMensalidades userId={userId} />}
    </PaginaInterna>
  ),
});

type Status = "Pago" | "Pendente" | "Atrasado";
type AlunoDemo = { id: number; nome: string; responsavel: string; email: string; telefone: string; turma: string; horario: string; valor: number; vencimento: string; pagamento: string; forma: string; status: Status };

const NOMES = [
  "Ana Clara Souza", "Arthur Oliveira", "Beatriz Santos", "Bernardo Lima", "Camila Ferreira",
  "Caio Rodrigues", "Clara Martins", "Daniel Costa", "Eduarda Alves", "Enzo Pereira",
  "Felipe Gomes", "Gabriela Ribeiro", "Gustavo Carvalho", "Helena Nunes", "Isabela Rocha",
  "João Pedro Melo", "Julia Barros", "Kauã Cardoso", "Laura Teixeira", "Lucas Mendes",
  "Manuela Freitas", "Miguel Azevedo", "Nicolas Moreira", "Olivia Castro", "Pedro Henrique",
  "Rafaela Dias", "Samuel Correia", "Sofia Monteiro", "Theo Batista", "Valentina Lopes",
];
const RESPONSAVEIS = ["Mariana Souza", "Roberto Oliveira", "Patrícia Santos", "André Lima", "Fernanda Ferreira", "Ricardo Rodrigues"];
const TURMAS = [
  { turma: "Turma A", horario: "08h às 09h30" },
  { turma: "Turma B", horario: "09h30 às 11h" },
  { turma: "Turma C", horario: "13h às 14h30" },
  { turma: "Turma D", horario: "14h30 às 16h" },
  { turma: "Turma E", horario: "16h às 17h30" },
];
const FORMAS = ["PIX", "Dinheiro", "Cartão", "Transferência"];
const HOJE = hojeISO();
const DATA_BASE = new Date(HOJE + "T12:00:00");
const ISO = (d: Date) => d.toLocaleDateString("sv-SE");
const DEMO_ALUNOS: AlunoDemo[] = NOMES.map((nome, i) => {
  const mes = new Date(DATA_BASE.getFullYear(), DATA_BASE.getMonth() - (i % 12), 1);
  const diaVencimento = [5, 10, 15, 20, 25][i % 5] ?? 5;
  const vencimento = ISO(new Date(mes.getFullYear(), mes.getMonth(), diaVencimento));
  const status: Status = vencimento > HOJE ? "Pendente" : vencimento < HOJE && i % 6 === 0 ? "Atrasado" : "Pago";
  const pagamento = status === "Pago" ? ISO(new Date(mes.getFullYear(), mes.getMonth(), Math.max(1, diaVencimento - (i % 3)))) : "—";
  const t = TURMAS[i % TURMAS.length] ?? { turma: "", horario: "" };
  return {
    id: i + 1, nome, responsavel: RESPONSAVEIS[i % RESPONSAVEIS.length] ?? "",
    email: "familia" + String(i + 1).padStart(2, "0") + "@exemplo.com",
    telefone: "(21) 9" + String(8100 + i).padStart(4, "0") + "-" + String(1000 + i * 7).slice(-4),
    turma: t.turma, horario: t.horario, valor: 130, vencimento,
    pagamento, forma: FORMAS[i % FORMAS.length] ?? "", status,
  };
});

type Periodo = "hoje" | "semana" | "mes" | "ano" | "data";
const inicioSemana = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ISO(x); };
const fimSemana = (d: Date) => { const x = new Date(inicioSemana(d) + "T12:00:00"); x.setDate(x.getDate() + 6); return ISO(x); };
const rotuloMes = (m: string) => new Date(m + "-15T12:00:00").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");

function FinanceiroMensalidades({ userId }: { userId: string }) {
  const { data: horarios = [] } = useQuery(q.turmas(userId));
  const [periodo, setPeriodo] = useState<Periodo>("ano");
  const [dataFiltro, setDataFiltro] = useState(HOJE);
  const [turma, setTurma] = useState("Todas");
  const [status, setStatus] = useState("Todos");
  const [busca, setBusca] = useState("");
  const [visaoGrafico, setVisaoGrafico] = useState<"dias" | "meses">("meses");
  const [pagina, setPagina] = useState(1);
  const porPagina = 10;
  const turmas = Array.from(new Set([...TURMAS.map((t) => t.turma), ...horarios.map((t) => t.rotulo)]));
  const intervalo = useMemo(() => {
    const d = new Date((periodo === "data" ? dataFiltro : HOJE) + "T12:00:00");
    if (periodo === "hoje" || periodo === "data") return { inicio: ISO(d), fim: ISO(d) };
    if (periodo === "semana") return { inicio: inicioSemana(d), fim: fimSemana(d) };
    if (periodo === "ano") return { inicio: d.getFullYear() + "-01-01", fim: d.getFullYear() + "-12-31" };
    return { inicio: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01", fim: ISO(new Date(d.getFullYear(), d.getMonth() + 1, 0)) };
  }, [periodo, dataFiltro]);
  const filtrados = DEMO_ALUNOS.filter((a) => {
    const dataMovimento = a.status === "Pago" ? a.pagamento : a.vencimento;
    return dataMovimento >= intervalo.inicio && dataMovimento <= intervalo.fim
      && (turma === "Todas" || a.turma === turma)
      && (status === "Todos" || a.status === status)
      && (a.nome + a.responsavel + a.email).toLowerCase().includes(busca.toLowerCase());
  });
  const recebidos = filtrados.filter((a) => a.status === "Pago").reduce((s, a) => s + a.valor, 0);
  const totalMensalidades = filtrados.reduce((s, a) => s + a.valor, 0);
  const grafico = useMemo(() => {
    if (visaoGrafico === "dias") {
      return Array.from({ length: 30 }, (_, i) => {
        const d = new Date(DATA_BASE);
        d.setDate(d.getDate() - 29 + i);
        const dia = ISO(d);
        const valor = DEMO_ALUNOS.filter((a) => a.status === "Pago" && a.pagamento === dia).reduce((s, a) => s + a.valor, 0);
        return { periodo: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), valor };
      });
    }
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(DATA_BASE.getFullYear(), DATA_BASE.getMonth() - 11 + i, 1);
      const mes = ISO(d).slice(0, 7);
      const valor = DEMO_ALUNOS.filter((a) => a.status === "Pago" && a.pagamento !== "—" && a.pagamento.startsWith(mes)).reduce((s, a) => s + a.valor, 0);
      return { periodo: rotuloMes(mes), valor };
    });
  }, [visaoGrafico]);
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  const linhas = filtrados.slice((pagina - 1) * porPagina, pagina * porPagina);
  const exportar = () => {
    const cabecalho = ["Aluno", "Responsável", "E-mail", "Telefone", "Turma", "Horário", "Mensalidade", "Vencimento", "Data do pagamento", "Forma de pagamento", "Status"];
    const linhasCsv = filtrados.map((a) => [a.nome, a.responsavel, a.email, a.telefone, a.turma, a.horario, a.valor.toFixed(2).replace(".", ","), a.vencimento, a.pagamento, a.forma, a.status]);
    const csv = [cabecalho, ...linhasCsv].map((l) => l.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "mensalidades-demonstracao.csv"; link.click(); URL.revokeObjectURL(url);
  };
  const cartoes = [
    { titulo: "Valor total recebido", valor: brl(recebidos), nota: "Mensalidades pagas no período", icon: Wallet },
    { titulo: "Total de mensalidades", valor: brl(totalMensalidades), nota: filtrados.length + " lançamentos filtrados", icon: CreditCard },
    { titulo: "Total de atividades", valor: brl(0), nota: "Sem lançamentos de atividades", icon: CalendarDays },
    { titulo: "Total de despesas diversas", valor: brl(0), nota: "Sem despesas nesta demonstração", icon: Wallet },
  ];
  return (
    <div className="space-y-5">
      <div className="max-w-sm">
        <label className="relative block">
          <span className="sr-only">Pesquisar mensalidades</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} placeholder="Pesquisar aluno ou responsável" className="w-full rounded-full border bg-card py-2.5 pl-9 pr-4 text-sm outline-hidden shadow-sm focus:ring-2 focus:ring-primary" />
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold text-foreground">Visão geral das mensalidades</h2><p className="mt-1 text-xs text-muted-foreground">Dados fictícios para demonstração · 30 estudantes · mensalidade de R$ 130,00</p></div>
        <button type="button" onClick={exportar} className="inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"><Download className="h-4 w-4" />Exportar planilha</button>
      </div>

      <section className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.9fr)]" aria-label="Gráfico de recebimentos e indicadores financeiros">
        <div className="rounded-3xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold text-foreground">Recebimentos</h3><p className="text-xs text-muted-foreground">Valores de mensalidades recebidos por dia ou por mês</p></div><div className="flex rounded-xl border bg-muted/50 p-1"><button type="button" onClick={() => setVisaoGrafico("dias")} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (visaoGrafico === "dias" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}>Por dia</button><button type="button" onClick={() => setVisaoGrafico("meses")} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (visaoGrafico === "meses" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}>Por mês</button></div></div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%"><AreaChart data={grafico} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}><defs><linearGradient id="corRecebimentos" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#facc15" stopOpacity={0.42} /><stop offset="100%" stopColor="#facc15" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.1} /><XAxis dataKey="periodo" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} interval={visaoGrafico === "dias" ? 4 : 0} /><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10 }} tickFormatter={(v) => "R$" + v} width={58} /><Tooltip formatter={(v) => brl(Number(v))} labelFormatter={(l) => (visaoGrafico === "dias" ? "Dia: " : "Mês: ") + l} /><Area type="monotone" dataKey="valor" name="Recebido" stroke="#eab308" strokeWidth={2.5} fill="url(#corRecebimentos)" /></AreaChart></ResponsiveContainer>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Indicadores financeiros">
          {cartoes.map(({ titulo, valor, nota, icon: Icon }) => <div key={titulo} className="flex min-h-36 flex-col justify-between rounded-2xl border border-sky-100 bg-sky-100/70 p-4 text-slate-800 shadow-sm dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-100"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold">{titulo}</span><Icon className="h-5 w-5 shrink-0 opacity-70" /></div><p className="mt-3 text-2xl font-bold tracking-tight">{valor}</p><p className="mt-1 text-xs opacity-70">{nota}</p></div>)}
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-5">
        <h3 className="font-bold text-foreground">Resumo dos status</h3><p className="text-xs text-muted-foreground">Distribuição dos 30 registros fictícios</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">{(["Pago", "Pendente", "Atrasado"] as Status[]).map((s) => { const n = DEMO_ALUNOS.filter((a) => a.status === s).length; const cls = s === "Pago" ? "bg-emerald-500" : s === "Pendente" ? "bg-amber-400" : "bg-rose-500"; return <div key={s}><div className="flex justify-between text-sm"><span className="font-medium text-foreground">{s}</span><span className="text-muted-foreground">{n} alunos</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className={cls + " h-full rounded-full"} style={{ width: (n / 30 * 100) + "%" }} /></div></div>; })}</div>
        <p className="mt-5 rounded-xl bg-muted/70 p-3 text-xs leading-relaxed text-muted-foreground">Os estudantes desta tela são temporários. Nenhum cadastro real ou lançamento financeiro foi criado ou alterado.</p>
      </section>

      <section className="rounded-3xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-foreground">Mensalidades</h3><p className="text-xs text-muted-foreground">Acompanhamento de vencimentos e pagamentos</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{filtrados.length} registros</span></div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(10rem,1.4fr)_repeat(3,minmax(8rem,1fr))]">
          <label className="relative"><span className="sr-only">Buscar estudante</span><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} placeholder="Buscar aluno ou responsável" className="w-full rounded-xl border bg-background py-2.5 pl-9 pr-3 text-sm outline-hidden focus:ring-2 focus:ring-primary" /></label>
          <select aria-label="Período" value={periodo} onChange={(e) => { setPeriodo(e.target.value as Periodo); setPagina(1); }} className="rounded-xl border bg-background px-3 py-2.5 text-sm"><option value="hoje">Hoje</option><option value="semana">Esta semana</option><option value="mes">Este mês</option><option value="ano">Este ano</option><option value="data">Data específica</option></select>
          {periodo === "data" && <input aria-label="Data específica" type="date" value={dataFiltro} onChange={(e) => { setDataFiltro(e.target.value); setPagina(1); }} className="rounded-xl border bg-background px-3 py-2.5 text-sm" />}
          <select aria-label="Filtrar por turma" value={turma} onChange={(e) => { setTurma(e.target.value); setPagina(1); }} className="rounded-xl border bg-background px-3 py-2.5 text-sm"><option value="Todas">Todas as turmas</option>{turmas.map((t) => <option key={t} value={t}>{t}</option>)}</select>
          <select aria-label="Filtrar por status" value={status} onChange={(e) => { setStatus(e.target.value); setPagina(1); }} className="rounded-xl border bg-background px-3 py-2.5 text-sm"><option value="Todos">Todos os status</option><option value="Pago">Pago</option><option value="Pendente">Pendente</option><option value="Atrasado">Atrasado</option></select>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[74rem] text-left text-xs">
            <thead><tr className="border-b bg-sky-50 text-slate-600 dark:bg-sky-950/40 dark:text-sky-100">{["Estudante / responsável","Turma e horário","Mensalidade","Vencimento","Data do pagamento","Forma de pagamento","Status"].map((h) => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{linhas.map((a) => <tr key={a.id} className="border-b last:border-0 hover:bg-muted/40"><td className="px-3 py-3"><p className="font-semibold text-foreground">{a.nome}</p><p className="mt-0.5 text-muted-foreground">{a.responsavel} · {a.email}</p><p className="text-muted-foreground">{a.telefone}</p></td><td className="px-3 py-3"><p className="font-medium text-foreground">{a.turma}</p><p className="text-muted-foreground">{a.horario}</p></td><td className="px-3 py-3 font-semibold text-foreground">{brl(a.valor)}</td><td className="px-3 py-3 text-muted-foreground">{dataBR(a.vencimento)}</td><td className="px-3 py-3 text-muted-foreground">{a.pagamento === "—" ? "—" : dataBR(a.pagamento)}</td><td className="px-3 py-3 text-muted-foreground">{a.forma}</td><td className="px-3 py-3"><span className={"inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold " + (a.status === "Pago" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : a.status === "Pendente" ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300")}>{a.status}</span></td></tr>)}</tbody>
          </table>
          {!linhas.length && <p className="py-10 text-center text-sm text-muted-foreground">Nenhuma mensalidade encontrada com esses filtros.</p>}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><span>Página {pagina} de {totalPaginas}</span><div className="flex gap-2"><button type="button" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Anterior</button><button type="button" disabled={pagina >= totalPaginas} onClick={() => setPagina((p) => p + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Próxima</button></div></div>
      </section>
      <p className="text-center text-[11px] text-muted-foreground">Tela demonstrativa inspirada na referência enviada. Para usar dados reais, cadastre as mensalidades na opção “Nova mensalidade”.</p>
    </div>
  );
}
