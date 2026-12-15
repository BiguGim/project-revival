import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, CalendarRange, CalendarDays, ChevronDown } from "lucide-react";
import type { resumoTurmas } from "@/lib/turmas";
import { FiguraEstudante } from "@/components/figuras-estudantes";
import { supabase } from "@/integrations/supabase/client";
import { diaAtivo, diasDoMes } from "@/lib/diario";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
type Periodo = "semana" | "quinze" | "mes" | "trimestre" | "personalizado";
type Aluno = { id: string; nome: string; turma: string; genero: string | null };
type Diario = { turma: string; mes: string; faltas: Record<string, number[]>; sextas_ativas: number[] };
type Ponto = { label: string; presentes: number; ausentes: number };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const somarDias = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const fmtDia = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function faixa(periodo: Periodo, inicio: string, fim: string) {
  const hoje = inicioDoDia(new Date());
  if (periodo === "personalizado") return { inicio: inicio ? new Date(inicio+"T12:00:00") : somarDias(hoje,-6), fim: fim ? new Date(fim+"T12:00:00") : hoje };
  if (periodo === "semana") return { inicio: somarDias(hoje,-6), fim: hoje };
  if (periodo === "quinze") return { inicio: somarDias(hoje,-14), fim: hoje };
  if (periodo === "mes") return { inicio: new Date(hoje.getFullYear(),hoje.getMonth(),1), fim: hoje };
  return { inicio: new Date(hoje.getFullYear(),Math.floor(hoje.getMonth()/3)*3,1), fim: hoje };
}

function agrupar(pontos: { data: string; presentes: number; ausentes: number }[], periodo: Periodo, inicio: Date, fim: Date): Ponto[] {
  const dias = Math.round((inicioDoDia(fim).getTime()-inicioDoDia(inicio).getTime())/86400000)+1;
  const modo = periodo === "semana" || periodo === "quinze" || (periodo === "personalizado" && dias <= 15) ? "dia" : periodo === "mes" || (periodo === "personalizado" && dias <= 45) ? "semana" : "mes";
  const map = new Map<string, Ponto>();
  for (const p of pontos) {
    const d = new Date(p.data+"T12:00:00");
    const key = modo === "dia" ? p.data : modo === "semana" ? `${d.getFullYear()}-${d.getMonth()}-S${Math.ceil(d.getDate()/7)}` : `${d.getFullYear()}-${d.getMonth()}`;
    const label = modo === "dia" ? d.toLocaleDateString("pt-BR",{weekday:"short"}).replace(".","") : modo === "semana" ? `Sem. ${Math.ceil(d.getDate()/7)}` : d.toLocaleDateString("pt-BR",{month:"short"}).replace(".","");
    const atual = map.get(key) ?? { label, presentes: 0, ausentes: 0 };
    atual.presentes += p.presentes; atual.ausentes += p.ausentes; map.set(key, atual);
  }
  return [...map.values()];
}

export function ResumoTurmas({ r, userId }: { r: ReturnType<typeof resumoTurmas>; userId: string }) {
  const [periodo, setPeriodo] = useState<Periodo>("semana");
  const [inicioCustom, setInicioCustom] = useState(iso(somarDias(new Date(),-6)));
  const [fimCustom, setFimCustom] = useState(iso(new Date()));
  const [turmaFiltro, setTurmaFiltro] = useState("todas");
  const [tooltip, setTooltip] = useState<number | null>(null);
  const { data: alunos = [] } = useQuery({
    queryKey: ["presencas-dashboard-alunos", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("id,nome,turma,genero").order("nome");
      if (error) throw error;
      return data as Aluno[];
    },
  });
  const { data: diarios = [], isPending } = useQuery({
    queryKey: ["presencas-dashboard-diarios", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("diarios").select("turma,mes,faltas,sextas_ativas");
      if (error) throw error;
      return data as Diario[];
    },
  });
  const periodoAtual = faixa(periodo,inicioCustom,fimCustom);
  const inicio = periodoAtual.inicio <= periodoAtual.fim ? periodoAtual.inicio : periodoAtual.fim;
  const fim = periodoAtual.inicio <= periodoAtual.fim ? periodoAtual.fim : periodoAtual.inicio;
  const turmasDisponiveis = [...new Set(alunos.map(a=>a.turma).filter(Boolean))].sort();
  const pontos = useMemo(() => {
    const porDia: { data: string; presentes: number; ausentes: number }[] = [];
    for(let d=inicioDoDia(inicio); d<=inicioDoDia(fim); d=somarDias(d,1)) {
      const data=iso(d), mes=data.slice(0,7), dia=d.getDate();
      let presentes=0, ausentes=0;
      const grupos = new Map<string, Aluno[]>();
      for(const a of alunos) {
        if(!a.turma || (turmaFiltro!=="todas" && a.turma!==turmaFiltro)) continue;
        const g=grupos.get(a.turma) ?? []; g.push(a); grupos.set(a.turma,g);
      }
      for(const [nomeTurma, estudantes] of grupos) {
        const diario=diarios.find(x=>x.turma===nomeTurma && x.mes===mes);
        if(!diario) continue;
        const diaMes=diasDoMes(mes).find(x=>x.dia===dia);
        if(!diaMes || !diaAtivo(diaMes,diario.sextas_ativas ?? [])) continue;
        for(const a of estudantes) {
          if((diario.faltas?.[a.id] ?? []).includes(dia)) ausentes++;
          else presentes++;
        }
      }
      porDia.push({data,presentes,ausentes});
    }
    return porDia;
  },[alunos,diarios,inicio,fim,turmaFiltro]);
  const chart = useMemo(()=>agrupar(pontos,periodo,inicio,fim),[pontos,periodo,inicio,fim]);
  const totalPresente=chart.reduce((a,p)=>a+p.presentes,0), totalAusente=chart.reduce((a,p)=>a+p.ausentes,0);
  const max=Math.max(10,Math.ceil(Math.max(...chart.map(p=>Math.max(p.presentes,p.ausentes)),0)/10)*10);
  const linhas=[0,0.25,0.5,0.75,1];
  const largura=chart.length>10?34:Math.max(42,Math.min(64,500/Math.max(chart.length,1)));
  const linhasResumo = r.semTurma.alunos ? [...r.turmas, r.semTurma] : r.turmas;
  const masculinoMaior = r.alunos >= r.alunas;
  const raioAzul = masculinoMaior ? 74 : 54;
  const raioAmarelo = masculinoMaior ? 54 : 74;
  const circ=(raio:number)=>2*Math.PI*raio;
  const pct=(n:number)=>r.total?Math.round(n/r.total*100):0;
  const periodoLabel: Record<Periodo,string> = {semana:"Semana",quinze:"15 dias",mes:"Mês",trimestre:"Trimestre",personalizado:"Personalizado"};
  return (
    <div>
      <div className="grid items-stretch gap-4 xl:grid-cols-[minmax(15rem,0.78fr)_minmax(0,1.55fr)]">
        <section className="rounded-3xl border bg-card p-5 sm:p-6" aria-label="Quantidade de alunos e alunas">
          <div className="flex items-center justify-between"><h3 className="text-lg font-bold text-foreground">Alunos</h3><span className="text-xs text-muted-foreground">Total: {r.total}</span></div>
          <div className="mx-auto mt-3 flex max-w-[19rem] items-center justify-center">
            <div className="relative w-full max-w-[17rem]">
              <svg viewBox="0 0 180 180" className="w-full" role="img" aria-label={`Alunos: ${r.alunos}; alunas: ${r.alunas}`}>
                <circle cx="90" cy="90" r="74" fill="none" stroke="var(--muted)" strokeWidth="13"/>
                <circle cx="90" cy="90" r="54" fill="none" stroke="var(--muted)" strokeWidth="13"/>
                <circle cx="90" cy="90" r={raioAzul} fill="none" stroke="var(--student-boy)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${r.total?circ(raioAzul)*r.alunos/r.total:0} ${circ(raioAzul)}`} transform="rotate(-90 90 90)"/>
                <circle cx="90" cy="90" r={raioAmarelo} fill="none" stroke="var(--student-girl)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${r.total?circ(raioAmarelo)*r.alunas/r.total:0} ${circ(raioAmarelo)}`} transform="rotate(-90 90 90)"/>
                <circle cx="90" cy="90" r="38" fill="var(--card)"/>
                <g transform="translate(65 70)"><FiguraEstudante className="h-12 w-7 text-student-boy"/><g transform="translate(27 0)"><FiguraEstudante feminino className="h-12 w-7 text-student-girl"/></g></g>
              </svg>
            </div>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-4">
            <div><span className="mb-2 block h-3.5 w-3.5 rounded-full bg-student-boy"/><p className="text-2xl font-bold text-foreground">{r.alunos.toLocaleString("pt-BR")}</p><p className="text-xs text-muted-foreground">Alunos ({pct(r.alunos)}%)</p></div>
            <div><span className="mb-2 block h-3.5 w-3.5 rounded-full bg-student-girl"/><p className="text-2xl font-bold text-foreground">{r.alunas.toLocaleString("pt-BR")}</p><p className="text-xs text-muted-foreground">Alunas ({pct(r.alunas)}%)</p></div>
          </div>
          {r.outros>0 && <p className="mt-3 text-xs text-muted-foreground">{r.outros} sem gênero informado ou classificado como outro.</p>}
        </section>

        <section className="min-w-0 rounded-3xl border bg-card p-5 sm:p-6" aria-label="Gráfico de frequência">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-foreground">Presenças</h3>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Período de frequência" value={periodo} onChange={e=>setPeriodo(e.target.value as Periodo)} className="rounded-xl border bg-background px-3 py-2 text-sm">{Object.entries(periodoLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
              <select aria-label="Filtrar turma" value={turmaFiltro} onChange={e=>setTurmaFiltro(e.target.value)} className="max-w-36 rounded-xl border bg-background px-3 py-2 text-sm"><option value="todas">Todas as turmas</option>{turmasDisponiveis.map(t=><option key={t} value={t}>{t}</option>)}</select>
            </div>
          </div>
          {periodo==="personalizado" && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><label>De <input type="date" value={inicioCustom} onChange={e=>setInicioCustom(e.target.value)} className="rounded-lg border bg-background px-2 py-1.5 text-foreground"/></label><label>Até <input type="date" value={fimCustom} onChange={e=>setFimCustom(e.target.value)} className="rounded-lg border bg-background px-2 py-1.5 text-foreground"/></label></div>}
          <div className="mt-4 flex flex-wrap gap-5 text-sm"><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-student-girl"/><span className="text-muted-foreground">Total Presentes</span></span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-student-boy"/><span className="text-muted-foreground">Total Ausentes</span></span></div>
          {isPending ? <p className="py-16 text-center text-sm text-muted-foreground">Carregando frequência…</p> : chart.length===0 || (!totalPresente && !totalAusente) ? <p className="py-16 text-center text-sm text-muted-foreground">Ainda não há frequência registrada para este período.</p> : <div className="mt-4 overflow-x-auto">
            <div className="min-w-[32rem]">
              <div className="relative h-56 pl-9">
                {linhas.map((v,i)=><div key={i} className="absolute left-9 right-0 border-t border-dashed border-border" style={{top:`${v*100}%`}}><span className="absolute -left-9 -top-2 text-xs text-muted-foreground">{Math.round(max*(1-v))}</span></div>)}
                <svg viewBox={`0 0 ${Math.max(500,chart.length*largura)} 224`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" onMouseLeave={()=>setTooltip(null)}>
                  {chart.map((p,i)=>{const x=i*largura+largura*.18;const bw=Math.min(18,largura*.28);const hp=p.presentes/max*200;const ha=p.ausentes/max*200;return <g key={i} onMouseEnter={()=>setTooltip(i)}><rect x={x} y={200-hp} width={bw} height={hp} rx="6" fill="var(--student-girl)" opacity=".95"/><rect x={x+bw+4} y={200-ha} width={bw} height={ha} rx="6" fill="var(--student-boy)" opacity=".95"/><text x={x+bw+2} y="219" textAnchor="middle" fontSize="11" fill="currentColor">{p.label}</text></g>})}
                </svg>
                {tooltip!==null && chart[tooltip] && <div className="absolute right-3 top-2 rounded-xl border bg-card px-3 py-2 text-xs shadow-lg"><strong>{chart[tooltip].label}</strong><p>Presentes: {chart[tooltip].presentes}</p><p>Ausentes: {chart[tooltip].ausentes}</p></div>}
              </div>
            </div>
          </div>}
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>{periodoLabel[periodo]} · {fmtDia(inicio)} a {fmtDia(fim)}</span><span>{totalPresente.toLocaleString("pt-BR")} presenças · {totalAusente.toLocaleString("pt-BR")} faltas</span></div>
        </section>
      </div>

      <section className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-2xl bg-secondary p-5 text-secondary-foreground"><Users className="h-5 w-5"/><p className="mt-3 text-xs uppercase tracking-wider">Estudantes</p><p className="mt-1 text-2xl font-bold">{r.total}</p><p className="mt-1 text-sm opacity-80">{r.alunos} alunos · {r.alunas} alunas{r.outros? ` · ${r.outros} sem gênero`:""}</p></div>
        <div className="rounded-2xl bg-accent p-5 text-accent-foreground"><Users className="h-5 w-5"/><p className="mt-3 text-xs uppercase tracking-wider">Horários</p><p className="mt-1 text-2xl font-bold">{r.turmas.length}</p><p className="mt-1 text-xs">Turmas cadastradas</p></div>
        <div className="rounded-2xl bg-secondary p-5 text-secondary-foreground"><CalendarDays className="h-5 w-5"/><p className="mt-3 text-xs uppercase tracking-wider">Esperado por mês</p><p className="mt-1 text-2xl font-bold">{brl(r.mensal)}</p></div>
        <div className="rounded-2xl bg-accent p-5 text-accent-foreground"><CalendarRange className="h-5 w-5"/><p className="mt-3 text-xs uppercase tracking-wider">Esperado no ano</p><p className="mt-1 text-2xl font-bold">{brl(r.anual)}</p></div>
      </section>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {linhasResumo.map((t)=><div key={t.turma} className="rounded-2xl border bg-card p-4"><p className="text-sm font-semibold text-primary-foreground">{t.turma}</p><p className="mt-2 text-xl font-bold text-foreground">{t.alunos} {t.alunos===1?"aluno":"alunos"}</p><p className="text-sm text-muted-foreground">{brl(t.mensal)} / mês</p></div>)}
      </div>
    </div>
  );
}
