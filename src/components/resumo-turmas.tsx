import { useMemo, useState } from "react";
import { Users } from "lucide-react";
import type { resumoTurmas } from "@/lib/turmas";
import { FiguraEstudante } from "@/components/figuras-estudantes";
import { diaAtivo, diasDoMes } from "@/lib/diario";

type AlunoPainel = { id: string; turma: string | null };
type DiarioPainel = { turma: string; mes: string; faltas: unknown; sextas_ativas: number[] | null };
type Periodo = "semana" | "quinze" | "mes" | "trimestre" | "personalizado";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dataCurta = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function intervalo(periodo: Periodo, inicio: string, fim: string) {
  const hoje = new Date();
  const ate = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  let de = new Date(ate);
  if (periodo === "semana") { de.setDate(ate.getDate() - ((ate.getDay() + 6) % 7)); }
  if (periodo === "quinze") de.setDate(ate.getDate() - 14);
  if (periodo === "mes") de = new Date(ate.getFullYear(), ate.getMonth(), 1);
  if (periodo === "trimestre") de = new Date(ate.getFullYear(), ate.getMonth() - 2, 1);
  if (periodo === "personalizado") {
    const aInformada = inicio ? new Date(`${inicio}T12:00:00`) : de;
    const a = aInformada > ate ? ate : aInformada;
    const bInformada = fim ? new Date(`${fim}T12:00:00`) : ate;
    const b = bInformada > ate ? ate : bInformada;
    return { de: a <= b ? a : b, ate: a <= b ? b : a };
  }
  return { de, ate };
}

export function ResumoTurmas({ r, alunos, diarios, valoresVisiveis }: { r: ReturnType<typeof resumoTurmas>; alunos: AlunoPainel[]; diarios: DiarioPainel[]; valoresVisiveis: boolean }) {
  const linhas = r.semTurma.alunos ? [...r.turmas, r.semTurma] : r.turmas;
  const [periodo, setPeriodo] = useState<Periodo>("semana");
  const [turma, setTurma] = useState("todas");
  const [inicio, setInicio] = useState(iso(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - 6)));
  const [fim, setFim] = useState(iso(new Date()));
  const dados = useMemo(() => {
    const { de, ate } = intervalo(periodo, inicio, fim);
    const mapa = new Map(diarios.map((d) => [`${d.turma}|${d.mes}`, d]));
    const dias: { data: string; presentes: number; ausentes: number }[] = [];
    for (const cursor = new Date(de); cursor <= ate; cursor.setDate(cursor.getDate() + 1)) {
      const data = iso(cursor), mes = data.slice(0, 7), dia = cursor.getDate();
      const diaSemana = cursor.getDay();
      if (diaSemana === 0 || diaSemana === 6) continue;
      let presentes = 0, ausentes = 0;
      const grupos = new Map<string, AlunoPainel[]>();
      for (const a of alunos) {
        const nomeTurma = a.turma || "Sem turma";
        if (turma !== "todas" && nomeTurma !== turma) continue;
        const grupo = grupos.get(nomeTurma) ?? [];
        grupo.push(a); grupos.set(nomeTurma, grupo);
      }
      for (const [nomeTurma, estudantes] of grupos) {
        const diario = mapa.get(`${nomeTurma}|${mes}`);
        if (!diario) continue;
        const infoDia = diasDoMes(mes).find((d) => d.dia === dia);
        if (!infoDia || !diaAtivo(infoDia, diario.sextas_ativas ?? [])) continue;
        const faltas = (diario.faltas ?? {}) as Record<string, number[]>;
        for (const estudante of estudantes) {
          if ((faltas[estudante.id] ?? []).includes(dia)) ausentes++;
          else presentes++;
        }
      }
      if (presentes + ausentes > 0) dias.push({ data, presentes, ausentes });
    }
    const tamanho = (ate.getTime() - de.getTime()) / 86400000 + 1;
    const passo = tamanho <= 15 ? 1 : tamanho <= 60 ? 7 : 30;
    const barras: { label: string; presentes: number; ausentes: number }[] = [];
    for (let i = 0; i < dias.length; i += passo) {
      const fatia = dias.slice(i, i + passo);
      barras.push({ label: dataCurta(fatia[0]?.data ?? ""), presentes: fatia.reduce((s, d) => s + d.presentes, 0), ausentes: fatia.reduce((s, d) => s + d.ausentes, 0) });
    }
    return { barras, presentes: dias.reduce((s, d) => s + d.presentes, 0), ausentes: dias.reduce((s, d) => s + d.ausentes, 0), de: iso(de), ate: iso(ate) };
  }, [alunos, diarios, periodo, turma, inicio, fim]);
  const maxBarra = Math.max(1, ...dados.barras.map((b) => b.presentes + b.ausentes));
  const totalFrequencias = dados.presentes + dados.ausentes;
  const percentual = totalFrequencias ? Math.round(dados.presentes / totalFrequencias * 100) : 0;

  return (
    <div>
      <div className="student-summary-cards grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-secondary p-3 text-secondary-foreground">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background/20"><Users className="h-5 w-5" /></span>
            <p className="text-xs uppercase tracking-wider">Estudantes</p>
          </div>
          <p className="mt-1 text-2xl font-bold">{r.total}</p>
          <p className="mt-1 text-sm opacity-80" data-testid="alunos-por-genero">{r.alunos} {r.alunos === 1 ? "aluno" : "alunos"} · {r.alunas} {r.alunas === 1 ? "aluna" : "alunas"}{r.outros ? ` · {r.outros} sem gênero informado` : ""}</p>
        </div>
        <div className="rounded-2xl bg-accent p-3 text-accent-foreground">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background/20"><Users className="h-5 w-5" /></span>
            <p className="text-xs uppercase tracking-wider">Horários</p>
          </div>
          <p className="mt-1 text-2xl font-bold">{r.turmas.length}</p>
          <p className="mt-1 text-xs">Turmas cadastradas</p>
        </div>
        <div className="rounded-2xl bg-secondary p-3 text-secondary-foreground">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background/20 text-sm font-bold">R$</span>
            <p className="text-xs uppercase tracking-wider">Esperado no mês</p>
          </div>
          <p className="mt-1 text-2xl font-bold">{valoresVisiveis ? brl(r.mensal) : "••••••"}</p>
        </div>
        <div className="rounded-2xl bg-accent p-3 text-accent-foreground">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background/20 text-sm font-bold">R$</span>
            <p className="text-xs uppercase tracking-wider">Esperado no ano</p>
          </div>
          <p className="mt-1 text-2xl font-bold">{valoresVisiveis ? brl(r.anual) : "••••••"}</p>
        </div>
      </div>

      <div className="mt-3 grid items-stretch gap-3 lg:grid-cols-[minmax(250px,0.85fr)_minmax(0,1.65fr)]">
        <div className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5">
          <h3 className="text-sm font-semibold">Alunos</h3>
          <div className="flex min-h-[205px] flex-col items-center justify-center gap-3 py-2">
            <div className="relative size-36 shrink-0 sm:size-40">
              <svg viewBox="0 0 180 180" className="size-full -rotate-90" aria-hidden="true">
                <circle cx="90" cy="90" r="74" fill="none" stroke="var(--muted)" strokeWidth="13" />
                <circle cx="90" cy="90" r="74" fill="none" stroke="var(--student-boy)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${r.total ? r.alunos / r.total * 465 : 0} 465`} />
                <circle cx="90" cy="90" r="54" fill="none" stroke="var(--muted)" strokeWidth="13" />
                <circle cx="90" cy="90" r="54" fill="none" stroke="var(--student-girl)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${r.total ? r.alunas / r.total * 465 : 0} 465`} />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center gap-1"><FiguraEstudante className="h-10 w-6 text-student-boy" /><FiguraEstudante feminino className="h-10 w-6 text-student-girl" /></div>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 text-center">
              <div><span className="mx-auto block h-3.5 w-3.5 rounded-full bg-[var(--student-boy)]" /><p className="mt-1 text-xl font-bold">{r.alunos.toLocaleString("pt-BR")}</p><p className="text-xs text-muted-foreground">Alunos · {r.total ? Math.round(r.alunos / r.total * 100) : 0}%</p></div>
              <div><span className="mx-auto block h-3.5 w-3.5 rounded-full bg-[var(--student-girl)]" /><p className="mt-1 text-xl font-bold">{r.alunas.toLocaleString("pt-BR")}</p><p className="text-xs text-muted-foreground">Alunas · {r.total ? Math.round(r.alunas / r.total * 100) : 0}%</p></div>
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">Presença</h3>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Período das presenças" value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)} className="max-w-36 rounded-xl border bg-background px-3 py-2 text-sm">
                <option value="semana">Semana</option><option value="quinze">15 dias</option><option value="mes">Mês</option><option value="trimestre">Trimestre</option><option value="personalizado">Escolher datas</option>
              </select>
              <select aria-label="Turma das presenças" value={turma} onChange={(e) => setTurma(e.target.value)} className="max-w-36 rounded-xl border bg-background px-3 py-2 text-sm">
                <option value="todas">Todas as turmas</option>
                {[...new Set(alunos.map((a) => a.turma || "Sem turma"))].sort().map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          {periodo === "personalizado" && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><label>De <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className="rounded-lg border bg-background px-2 py-1.5" /></label><label>Até <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} className="rounded-lg border bg-background px-2 py-1.5" /></label></div>}
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-[var(--student-girl)]" />Total Presentes</span><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-[var(--student-boy)]" />Total Ausentes</span></div>
          {dados.barras.length ? (
            <div className="mt-4 flex h-40 items-end gap-1 border-b border-border px-1">
              {dados.barras.map((b, i) => <div key={i} className="flex h-full min-w-0 flex-1 items-end justify-center gap-1" title={`${b.label}: ${b.presentes} presenças, ${b.ausentes} faltas`}>
                <div className="w-2/5 max-w-7 rounded-t-md bg-[var(--student-girl)]" style={{ height: `${Math.max(b.presentes ? 3 : 0, b.presentes / maxBarra * 100)}%` }} />
                <div className="w-2/5 max-w-7 rounded-t-md bg-[var(--student-boy)]" style={{ height: `${Math.max(b.ausentes ? 3 : 0, b.ausentes / maxBarra * 100)}%` }} />
              </div>)}
            </div>
          ) : <div className="flex h-40 items-center justify-center text-center text-sm text-muted-foreground">Ainda não há frequência registrada para este período.</div>}
          {dados.barras.length > 0 && <div className="mt-1 flex justify-between gap-1 text-[10px] text-muted-foreground"><span>{dados.barras[0]?.label}</span><span>{dados.barras[dados.barras.length - 1]?.label}</span></div>}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t pt-3">
            <div><p className="text-xs text-muted-foreground">Frequência no período</p><p className="text-xl font-bold">{percentual}% <span className="text-xs font-normal text-muted-foreground">de presença</span></p></div>
            <p className="text-right text-xs text-muted-foreground">{dados.presentes.toLocaleString("pt-BR")} presenças · {dados.ausentes.toLocaleString("pt-BR")} faltas</p>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">{dataCurta(dados.de)} a {dataCurta(dados.ate)}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {linhas.map((t) => <div key={t.turma} className="rounded-2xl border bg-card p-4"><p className="text-sm font-semibold text-primary-foreground">{t.turma}</p><p className="mt-2 text-xl font-bold text-foreground">{t.alunos} {t.alunos === 1 ? "aluno" : "alunos"}</p><p className="text-sm text-muted-foreground">{brl(t.mensal)} / mês</p></div>)}
      </div>
    </div>
  );
}
