import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, CalendarDays, Cake, Clock } from "lucide-react";
import { agendaAniversarios, dataAgenda, eventosDoDia, type EventoAgenda } from "@/lib/agenda";

type Aluno = { id: string; nome: string; data_nascimento: string | null };
export function CalendarioAgenda({ alunos = [], eventos = [], conta, demonstracao = false, completo = false }: { alunos?: Aluno[]; eventos?: EventoAgenda[]; conta?: ReactNode; demonstracao?: boolean; completo?: boolean }) {
  const [dia, setDia] = useState(() => new Date());
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [expandido, setExpandido] = useState(completo);
  const selecionado = dataAgenda(dia);
  const modelos: EventoAgenda[] = demonstracao ? [
    { id: "demo-aula", data: selecionado, hora: "08:00", titulo: "Acolhimento dos estudantes", detalhe: "Turma de demonstração", tipo: "aula" },
    { id: "demo-matematica", data: selecionado, hora: "10:00", titulo: "Atividade de Matemática", detalhe: "Estudantes de teste", tipo: "vencimento" },
    { id: "demo-leitura", data: selecionado, hora: "14:00", titulo: "Oficina de leitura", detalhe: "Agenda de demonstração", tipo: "aniversario" },
  ] : [];
  const todos = [...eventos, ...agendaAniversarios(alunos, mes.getFullYear()), ...modelos];
  const agenda = eventosDoDia(todos, selecionado);
  const inicio = expandido ? new Date(mes.getFullYear(), mes.getMonth(), 1 - mes.getDay()) : new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - dia.getDay());
  const dias = Array.from({ length: expandido ? Math.ceil((mes.getDay() + new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()) / 7) * 7 : 7 }, (_, i) => new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i));
  const mover = (delta: number) => {
    const proximo = new Date(mes.getFullYear(), mes.getMonth() + delta, 1);
    setMes(proximo); setDia(proximo);
  };
  return <aside aria-label="Calendário e agenda" className="rounded-2xl border bg-card p-4 sm:p-5">
    {conta && <div className="mb-6 flex justify-end border-b pb-4">{conta}</div>}
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label="Mês anterior" onClick={() => mover(-1)} className="rounded-lg border p-1.5 text-muted-foreground hover:bg-muted"><ChevronLeft className="size-4" /></button>
      <h2 className="text-sm font-bold capitalize">{mes.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h2>
      <button type="button" aria-label="Próximo mês" onClick={() => mover(1)} className="rounded-lg border p-1.5 text-muted-foreground hover:bg-muted"><ChevronRight className="size-4" /></button>
    </div>
    <div className="mt-5 grid grid-cols-7 gap-1 text-center">
      {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => <span key={d} className="pb-2 text-[10px] text-muted-foreground">{d}</span>)}
      {dias.map((d) => {
        const data = dataAgenda(d), ativo = data === selecionado, marcado = todos.some((e) => e.data === data);
        return <button key={data} type="button" aria-label={d.toLocaleDateString("pt-BR", { dateStyle: "full" })} aria-pressed={ativo} onClick={() => { setDia(d); setMes(new Date(d.getFullYear(), d.getMonth(), 1)); }} className={`relative flex min-h-9 flex-col items-center justify-center rounded-lg text-xs transition ${ativo ? "bg-primary font-bold text-primary-foreground" : d.getMonth() !== mes.getMonth() ? "text-muted-foreground/60 hover:bg-muted" : "text-foreground hover:bg-muted"}`}>
          {d.getDate()}{marcado && <span className="absolute bottom-1 size-1 rounded-full bg-secondary-foreground" />}
        </button>;
      })}
    </div>
    {!completo && <button type="button" onClick={() => setExpandido(!expandido)} className="mt-3 w-full text-xs font-medium text-primary-foreground">{expandido ? "Mostrar semana" : "Mostrar mês completo"}</button>}
    <div className="mt-6 flex items-center justify-between"><h3 className="text-sm font-bold">Agenda</h3><button type="button" onClick={() => { const hoje = new Date(); setDia(hoje); setMes(new Date(hoje.getFullYear(), hoje.getMonth(), 1)); }} className="text-xs text-muted-foreground hover:text-foreground">Hoje</button></div>
    <p className="mt-1 text-[11px] text-muted-foreground">{dia.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}{demonstracao ? " · demonstração" : ""}</p>
    <div className="mt-3 grid gap-2">
      {agenda.map((e, i) => <div key={e.id} className={`grid grid-cols-[3.25rem_minmax(0,1fr)] items-center rounded-lg p-3 ${i % 3 === 0 ? "bg-secondary/30 text-secondary-foreground" : i % 3 === 1 ? "bg-accent/30 text-accent-foreground" : "bg-primary/30 text-primary-foreground"}`}>
        <span className="border-r border-current/10 pr-2 text-[10px] font-semibold">{e.hora ?? (e.tipo === "aniversario" ? <Cake className="size-4" /> : <CalendarDays className="size-4" />)}</span>
        <div className="min-w-0 pl-3"><p className="text-[10px] opacity-80">{e.detalhe}</p><p className="mt-0.5 text-xs font-semibold">{e.titulo}</p></div>
      </div>)}
      {!agenda.length && <div className="rounded-xl bg-muted/60 px-4 py-6 text-center"><Clock className="mx-auto size-5 text-muted-foreground" /><p className="mt-2 text-xs text-muted-foreground">Nenhum evento neste dia.</p></div>}
    </div>
    {!completo && <Link to="/calendario" className="mt-5 flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-semibold text-primary-foreground"><CalendarDays className="size-4" />Abrir calendário</Link>}
  </aside>;
}