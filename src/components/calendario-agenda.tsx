import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, CalendarDays, Cake, Clock, Search, Plus, X, Calendar as CalendarIcon } from "lucide-react";
import { agendaAniversarios, dataAgenda, eventosDoDia, type EventoAgenda } from "@/lib/agenda";

type Aluno = { id: string; nome: string; data_nascimento: string | null };
type CorEvento = "lilas" | "azul" | "amarelo" | "rosa" | "verde" | "laranja";
type EventoSalvo = { id: string; data: string; hora: string; titulo: string; detalhe: string; tipo: "personalizado"; cor: CorEvento };
type Visualizacao = "mes" | "semana" | "dia";
const STORAGE_KEY = "instituto-passo-a-passo-eventos-calendario-v1";
const CORES: Record<CorEvento, { nome: string; classe: string; marcador: string }> = {
  lilas: { nome: "Lilás", classe: "border-l-violet-400 bg-violet-50 text-violet-950", marcador: "bg-violet-400" },
  azul: { nome: "Azul", classe: "border-l-sky-400 bg-sky-50 text-sky-950", marcador: "bg-sky-400" },
  amarelo: { nome: "Amarelo", classe: "border-l-amber-400 bg-amber-50 text-amber-950", marcador: "bg-amber-400" },
  rosa: { nome: "Rosa", classe: "border-l-pink-400 bg-pink-50 text-pink-950", marcador: "bg-pink-400" },
  verde: { nome: "Verde", classe: "border-l-emerald-400 bg-emerald-50 text-emerald-950", marcador: "bg-emerald-400" },
  laranja: { nome: "Laranja", classe: "border-l-orange-400 bg-orange-50 text-orange-950", marcador: "bg-orange-400" },
};
const iso = (d: Date) => dataAgenda(d);
const demoEventos = (ano: number, mes: number): EventoSalvo[] => {
  const ultimo = new Date(ano, mes + 1, 0).getDate();
  const exemplos = [
    [3, "Dia da família", "Comunidade escolar", "lilas", "08:00"],
    [6, "Reunião pedagógica", "Equipe docente", "rosa", "09:00"],
    [9, "Feira de ciências", "Todas as turmas", "azul", "10:30"],
    [13, "Oficina de leitura", "Atividade escolar", "verde", "14:00"],
    [17, "Encontro com responsáveis", "Reunião", "amarelo", "18:00"],
    [21, "Apresentação cultural", "Evento escolar", "laranja", "15:00"],
    [25, "Encerramento de atividade", "Todas as turmas", "lilas", "11:00"],
  ] as const;
  return exemplos.filter(([dia]) => dia <= ultimo).map(([dia, titulo, detalhe, cor, hora], i) => ({
    id: `demo-${ano}-${mes}-${i}`, data: iso(new Date(ano, mes, dia)), hora, titulo, detalhe, tipo: "personalizado" as const, cor,
  }));
};

export function CalendarioAgenda({ alunos = [], eventos = [], conta, demonstracao = true, completo = false }: { alunos?: Aluno[]; eventos?: EventoAgenda[]; conta?: ReactNode; demonstracao?: boolean; completo?: boolean }) {
  const [dia, setDia] = useState(() => new Date());
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [visualizacao, setVisualizacao] = useState<Visualizacao>("mes");
  const [busca, setBusca] = useState("");
  const [salvos, setSalvos] = useState<EventoSalvo[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [formAberto, setFormAberto] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [assunto, setAssunto] = useState("Evento escolar");
  const [data, setData] = useState(() => iso(new Date()));
  const [hora, setHora] = useState("08:00");
  const [cor, setCor] = useState<CorEvento>("lilas");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setSalvos(parsed as EventoSalvo[]);
      }
    } catch { /* armazenamento local indisponível: a agenda continua utilizável nesta sessão */ }
    setCarregado(true);
  }, []);
  useEffect(() => {
    if (!carregado) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(salvos)); } catch { /* não interrompe a agenda */ }
  }, [salvos, carregado]);

  const modelos = useMemo(() => demonstracao ? demoEventos(mes.getFullYear(), mes.getMonth()) : [], [demonstracao, mes]);
  const aniversarios = useMemo(() => agendaAniversarios(alunos, mes.getFullYear()), [alunos, mes]);
  const todos = useMemo(() => [...eventos, ...aniversarios, ...modelos, ...salvos], [eventos, aniversarios, modelos, salvos]);
  const selecionado = iso(dia);
  const buscaNormalizada = busca.trim().toLocaleLowerCase("pt-BR");
  const eventosVisiveis = todos.filter((e) => !buscaNormalizada || `${e.titulo} ${e.detalhe}`.toLocaleLowerCase("pt-BR").includes(buscaNormalizada));
  const agenda = eventosDoDia(eventosVisiveis, selecionado);
  const inicioMes = new Date(mes.getFullYear(), mes.getMonth(), 1);
  const inicio = visualizacao === "mes"
    ? new Date(mes.getFullYear(), mes.getMonth(), 1 - inicioMes.getDay())
    : visualizacao === "semana"
      ? new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - dia.getDay())
      : new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
  const quantidade = visualizacao === "mes" ? Math.ceil((inicioMes.getDay() + new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()) / 7) * 7 : visualizacao === "semana" ? 7 : 1;
  const dias = Array.from({ length: quantidade }, (_, i) => new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i));
  const mover = (delta: number) => {
    const proximo = visualizacao === "dia"
      ? new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + delta)
      : visualizacao === "semana"
        ? new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + delta * 7)
        : new Date(mes.getFullYear(), mes.getMonth() + delta, 1);
    setDia(proximo); setMes(new Date(proximo.getFullYear(), proximo.getMonth(), 1));
  };
  const hoje = () => { const agora = new Date(); setDia(agora); setMes(new Date(agora.getFullYear(), agora.getMonth(), 1)); };
  const criarEvento = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!titulo.trim() || !data) return;
    const novo: EventoSalvo = { id: `evento-${Date.now()}`, data, hora, titulo: titulo.trim(), detalhe: assunto.trim() || "Evento", tipo: "personalizado", cor };
    setSalvos((atuais) => [...atuais, novo]);
    const escolhida = new Date(`${data}T12:00:00`);
    setDia(escolhida); setMes(new Date(escolhida.getFullYear(), escolhida.getMonth(), 1));
    setTitulo(""); setAssunto("Evento escolar"); setFormAberto(false);
  };
  const excluirEvento = (id: string) => setSalvos((atuais) => atuais.filter((e) => e.id !== id));
  const corDoEvento = (e: EventoAgenda | EventoSalvo) => "cor" in e ? CORES[e.cor] : e.tipo === "aniversario" ? CORES.rosa : e.tipo === "vencimento" ? CORES.amarelo : CORES.azul;

  return <div className="w-full min-w-0">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="relative min-w-[220px] flex-1 sm:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Pesquisar eventos" placeholder="Pesquisar eventos..." value={busca} onChange={(e) => setBusca(e.target.value)} className="w-full rounded-full border bg-card py-2.5 pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/30" /></div>
      <button type="button" onClick={() => setFormAberto(!formAberto)} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90"><Plus className="size-4" />Novo evento</button>
    </div>
    {formAberto && <form onSubmit={criarEvento} className="mb-5 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Programar evento</h2><button type="button" aria-label="Fechar formulário" onClick={() => setFormAberto(false)} className="rounded-lg p-1.5 hover:bg-muted"><X className="size-4" /></button></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-xs font-medium sm:col-span-2">Nome do evento<input required value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Reunião de pais" className="rounded-lg border bg-background px-3 py-2.5 text-sm font-normal" /></label>
        <label className="grid gap-1 text-xs font-medium">Assunto<input value={assunto} onChange={(e) => setAssunto(e.target.value)} placeholder="Ex.: Reunião" className="rounded-lg border bg-background px-3 py-2.5 text-sm font-normal" /></label>
        <label className="grid gap-1 text-xs font-medium">Data<input required type="date" value={data} onChange={(e) => setData(e.target.value)} className="rounded-lg border bg-background px-3 py-2.5 text-sm font-normal" /></label>
        <label className="grid gap-1 text-xs font-medium">Horário<input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className="rounded-lg border bg-background px-3 py-2.5 text-sm font-normal" /></label>
        <fieldset className="sm:col-span-2 lg:col-span-3"><legend className="mb-2 text-xs font-medium">Cor do evento</legend><div className="flex flex-wrap gap-2">{(Object.keys(CORES) as CorEvento[]).map((c) => <button key={c} type="button" onClick={() => setCor(c)} aria-pressed={cor === c} className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs ${cor === c ? "border-foreground ring-2 ring-primary/20" : "border-border"}`}><span className={`size-3 rounded-full ${CORES[c].marcador}`} />{CORES[c].nome}</button>)}</div></fieldset>
      </div>
      <div className="mt-4 flex justify-end"><button type="submit" className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Salvar evento</button></div>
    </form>}
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5" aria-label="Calendário">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl bg-muted p-1">{(["mes", "semana", "dia"] as Visualizacao[]).map((v) => <button key={v} type="button" onClick={() => setVisualizacao(v)} className={`rounded-lg px-3 py-2 text-xs font-medium ${visualizacao === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{v === "mes" ? "Mês" : v === "semana" ? "Semana" : "Dia"}</button>)}</div>
          <div className="flex items-center gap-2"><button type="button" onClick={hoje} className="rounded-lg border px-3 py-2 text-xs font-medium">Hoje</button><button type="button" aria-label="Período anterior" onClick={() => mover(-1)} className="rounded-lg border p-2 hover:bg-muted"><ChevronLeft className="size-4" /></button><h2 className="min-w-32 text-center text-sm font-bold capitalize">{visualizacao === "dia" ? dia.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }) : mes.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h2><button type="button" aria-label="Próximo período" onClick={() => mover(1)} className="rounded-lg border p-2 hover:bg-muted"><ChevronRight className="size-4" /></button></div>
        </div>
        <div className="grid grid-cols-7 border-l border-t">{["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => <div key={d} className="border-b border-r bg-sky-50/70 px-2 py-3 text-[11px] font-medium text-muted-foreground">{d}</div>)}
          {dias.map((d) => { const dataDia = iso(d); const doDia = eventosVisiveis.filter((e) => e.data === dataDia); const selecionadoDia = dataDia === selecionado; return <button key={dataDia} type="button" onClick={() => { setDia(d); setMes(new Date(d.getFullYear(), d.getMonth(), 1)); }} className={`min-h-28 min-w-0 border-b border-r p-1.5 text-left transition hover:bg-muted/40 sm:min-h-32 sm:p-2 ${selecionadoDia ? "bg-sky-50/70 ring-1 ring-inset ring-sky-300" : "bg-card"} ${visualizacao === "mes" && d.getMonth() !== mes.getMonth() ? "opacity-45" : ""}`}>
            <span className={`mb-1 inline-flex size-6 items-center justify-center rounded-full text-xs ${selecionadoDia ? "bg-sky-500 font-bold text-white" : ""}`}>{d.getDate()}</span>
            <div className="grid gap-1">{doDia.slice(0, 3).map((e) => <span key={e.id} className={`block truncate rounded-md border-l-2 px-1.5 py-1 text-[9px] leading-tight sm:text-[10px] ${corDoEvento(e).classe}`}>{e.hora ? `${e.hora} ` : ""}{e.titulo}</span>)}{doDia.length > 3 && <span className="text-[9px] text-muted-foreground">+{doDia.length - 3} mais</span>}</div>
          </button>; })}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-muted-foreground">{Object.entries(CORES).map(([key, value]) => <span key={key} className="inline-flex items-center gap-1.5"><i className={`size-2.5 rounded-full ${value.marcador}`} />{value.nome}</span>)}</div>
      </section>
      <aside className="rounded-2xl border bg-card p-4 sm:p-5" aria-label="Agenda do dia">
        {conta && <div className="mb-5 flex justify-end border-b pb-4">{conta}</div>}
        <div className="flex items-center justify-between"><h2 className="text-base font-bold">Agenda</h2><button type="button" onClick={hoje} className="text-xs text-muted-foreground hover:text-foreground">Hoje</button></div>
        <p className="mt-1 text-xs text-muted-foreground">{dia.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}</p>
        <div className="mt-4 grid gap-2">{agenda.map((e) => <div key={e.id} className={`group grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center rounded-lg border-l-[3px] p-3 ${corDoEvento(e).classe}`}>
          <span className="border-r border-current/15 pr-2 text-[10px] font-semibold">{e.hora ?? (e.tipo === "aniversario" ? <Cake className="size-4" /> : <CalendarIcon className="size-4" />)}</span><div className="min-w-0 pl-3"><p className="truncate text-[10px] opacity-75">{e.detalhe}</p><p className="mt-0.5 text-xs font-semibold">{e.titulo}</p></div>{"cor" in e && <button type="button" aria-label={`Excluir ${e.titulo}`} onClick={() => excluirEvento(e.id)} className="rounded p-1 opacity-60 hover:bg-white/60 hover:opacity-100"><X className="size-3.5" /></button>}
        </div>)}{!agenda.length && <div className="rounded-xl bg-muted/60 px-4 py-8 text-center"><Clock className="mx-auto size-5 text-muted-foreground" /><p className="mt-2 text-xs text-muted-foreground">Nenhum evento neste dia.</p></div>}</div>
        <div className="mt-5 border-t pt-4"><p className="mb-2 text-xs font-semibold">Tipos de evento</p><div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground"><span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-pink-400" />Aniversários</span><span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-amber-400" />Mensalidades</span><span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-sky-400" />Atividades</span><span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-violet-400" />Eventos</span></div></div>
        <p className="mt-5 text-[10px] text-muted-foreground">Eventos de exemplo são demonstrativos. Seus eventos ficam salvos neste navegador.</p>
      </aside>
    </div>
  </div>;
}
