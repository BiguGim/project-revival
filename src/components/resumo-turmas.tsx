import { Users, CalendarRange, CalendarDays } from "lucide-react";
import type { resumoTurmas } from "@/lib/turmas";
import { FiguraEstudante } from "@/components/figuras-estudantes";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function ResumoTurmas({ r }: { r: ReturnType<typeof resumoTurmas> }) {
  const linhas = r.semTurma.alunos ? [...r.turmas, r.semTurma] : r.turmas;
  return (
    <div>
      <div className="student-summary-cards grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-secondary p-5 text-secondary-foreground">
          <Users className="h-5 w-5" />
          <p className="mt-3 text-xs uppercase tracking-wider">Estudantes</p>
          <p className="mt-1 text-2xl font-bold">{r.total}</p>
          <p className="mt-1 text-sm opacity-80" data-testid="alunos-por-genero">{r.alunos} {r.alunos === 1 ? "aluno" : "alunos"} · {r.alunas} {r.alunas === 1 ? "aluna" : "alunas"}{r.outros ? ` · ${r.outros} sem gênero informado` : ""}</p>
        </div>
        <div className="rounded-2xl bg-accent p-5 text-accent-foreground">
          <Users className="h-5 w-5" />
          <p className="mt-3 text-xs uppercase tracking-wider">Horários</p>
          <p className="mt-1 text-2xl font-bold">{r.turmas.length}</p>
          <p className="mt-1 text-xs">Turmas cadastradas</p>
        </div>
        <div className="rounded-2xl bg-secondary p-5 text-secondary-foreground">
          <CalendarDays className="h-5 w-5" />
          <p className="mt-3 text-xs uppercase tracking-wider">Esperado por mês</p>
          <p className="mt-1 text-2xl font-bold">{brl(r.mensal)}</p>
        </div>
        <div className="rounded-2xl bg-accent p-5 text-accent-foreground">
          <CalendarRange className="h-5 w-5" />
          <p className="mt-3 text-xs uppercase tracking-wider">Esperado no ano</p>
          <p className="mt-1 text-2xl font-bold">{brl(r.anual)}</p>
        </div>
      </div>
      <div className="mt-3 rounded-2xl border bg-card p-5">
        <h3 className="text-sm font-semibold">Estudantes por gênero</h3>
        <div className="flex flex-wrap items-center justify-center gap-6 py-4">
          <div className="relative size-40">
            <svg viewBox="0 0 180 180" className="size-full -rotate-90" aria-hidden="true">
              <circle cx="90" cy="90" r="74" fill="none" stroke="var(--muted)" strokeWidth="13" />
              <circle cx="90" cy="90" r="74" fill="none" stroke="var(--student-boy)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${r.total ? r.alunos / r.total * 440 : 0} 465`} />
              <circle cx="90" cy="90" r="54" fill="none" stroke="var(--muted)" strokeWidth="13" />
              <circle cx="90" cy="90" r="54" fill="none" stroke="var(--student-girl)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${r.total ? r.alunas / r.total * 320 : 0} 340`} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center gap-1"><FiguraEstudante className="h-12 w-7 text-student-boy" /><FiguraEstudante feminino className="h-12 w-7 text-student-girl" /></div>
          </div>
          <div className="grid grid-cols-2 gap-6 text-center">
            <div><FiguraEstudante className="mx-auto h-10 w-6 text-student-boy" /><p className="mt-2 text-2xl font-bold">{r.alunos}</p><p className="text-xs text-muted-foreground">Masculino · {r.total ? Math.round(r.alunos / r.total * 100) : 0}%</p></div>
            <div><FiguraEstudante feminino className="mx-auto h-10 w-6 text-student-girl" /><p className="mt-2 text-2xl font-bold">{r.alunas}</p><p className="text-xs text-muted-foreground">Feminino · {r.total ? Math.round(r.alunas / r.total * 100) : 0}%</p></div>
          </div>
        </div>
        {r.outros > 0 && <p className="text-center text-xs text-muted-foreground">{r.outros} sem gênero masculino ou feminino informado</p>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {linhas.map((t) => (
          <div key={t.turma} className="rounded-2xl border bg-card p-4">
            <p className="text-sm font-semibold text-primary-foreground">{t.turma}</p>
            <p className="mt-2 text-xl font-bold text-foreground">{t.alunos} {t.alunos === 1 ? "aluno" : "alunos"}</p>
            <p className="text-sm text-muted-foreground">{brl(t.mensal)} / mês</p>
          </div>
        ))}
      </div>
    </div>
  );
}
