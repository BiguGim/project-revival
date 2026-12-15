import { useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Tables } from "@/integrations/supabase/types";
import { btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { DIAS, PERIODOS, periodoDe, rotuloHorario, validarHorario } from "@/lib/turmas";

export type DadosTurma = { rotulo: string; inicio: string; fim: string; dias: string[]; vagas: number | null; nome: string; professor: string; professores: string[]; sala: string; observacoes: string };

/** Janela para cadastrar ou editar um horário de turma. */
export function TurmaForm({ inicial, outros, salvando, erroSalvar, onSalvar, onFechar }: {
  inicial?: Tables<"turmas"> | undefined; outros: string[]; salvando: boolean; erroSalvar: string; onSalvar: (d: DadosTurma) => void; onFechar: () => void;
}) {
  const [inicio, setInicio] = useState(inicial?.inicio ?? "");
  const [fim, setFim] = useState(inicial?.fim ?? "");
  const [dias, setDias] = useState<string[]>(inicial?.dias ?? []);
  const [vagas, setVagas] = useState(inicial?.vagas != null ? String(inicial.vagas) : "");
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [professores, setProfessores] = useState<string[]>(inicial?.professores?.length ? inicial.professores : inicial?.professor ? [inicial.professor] : [""]);
  const [sala, setSala] = useState(inicial?.sala ?? "");
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? "");
  const [erro, setErro] = useState("");
  const periodo = inicio ? PERIODOS.find((p) => p.id === periodoDe(inicio)) : undefined;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const problema = validarHorario(inicio, fim, outros);
    if (problema) return setErro(problema);
    const n = vagas.trim() ? Number(vagas) : null;
    if (n != null && (!Number.isInteger(n) || n < 1)) return setErro("As vagas precisam ser um número inteiro maior que zero.");
    setErro("");
    const profs = professores.map((p) => p.trim()).filter(Boolean);
    onSalvar({ rotulo: rotuloHorario(inicio, fim), inicio, fim, dias: DIAS.filter((d) => dias.includes(d)), vagas: n, nome: nome.trim(), professor: profs.join(", "), professores: profs, sala: sala.trim(), observacoes: observacoes.trim() });
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onFechar(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{inicial ? "Editar horário" : "Novo horário"}</DialogTitle>
          <DialogDescription>{periodo ? `Este horário aparece em ${periodo.nome}.` : "O período (manhã, tarde ou noite) é definido pela hora de início."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold text-foreground">Início<input type="time" required value={inicio} onChange={(e) => setInicio(e.target.value)} className={inputCls} /></label>
            <label className="block text-sm font-semibold text-foreground">Fim<input type="time" required value={fim} onChange={(e) => setFim(e.target.value)} className={inputCls} /></label>
          </div>
          <label className="block text-sm font-semibold text-foreground">Nome da turma (turno)<input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Tarde 1" className={inputCls} /></label>
          <div>
            <p className="text-sm font-semibold text-foreground">Dias da semana</p>
            <div role="group" aria-label="Dias da semana" className="mt-1.5 flex flex-wrap gap-1.5">
              {DIAS.map((d) => {
                const on = dias.includes(d);
                return <button key={d} type="button" aria-pressed={on} onClick={() => setDias(on ? dias.filter((x) => x !== d) : [...dias, d])} className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}>{d}</button>;
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold text-foreground">Vagas<input type="number" min={1} inputMode="numeric" placeholder="Sem limite" value={vagas} onChange={(e) => setVagas(e.target.value)} className={inputCls} /></label>
            <label className="block text-sm font-semibold text-foreground">Sala<input value={sala} onChange={(e) => setSala(e.target.value)} className={inputCls} /></label>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Professor(a)</p>
            <div className="mt-1.5 grid gap-2">
              {professores.map((p, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <input aria-label={`Professor(a) ${i + 1}`} value={p} onChange={(e) => setProfessores(professores.map((x, j) => (j === i ? e.target.value : x)))} className={`${inputCls} mt-0`} />
                  <button type="button" aria-label={`Remover professor(a) ${i + 1}`} onClick={() => setProfessores(professores.length > 1 ? professores.filter((_, j) => j !== i) : [""])} className="rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">✕</button>
                </div>
              ))}
              <button type="button" onClick={() => setProfessores([...professores, ""])} className="justify-self-start text-sm font-semibold text-primary-foreground hover:underline">+ Adicionar professor(a)</button>
            </div>
          </div>
          <label className="block text-sm font-semibold text-foreground">Observações<textarea rows={2} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className={inputCls} /></label>
          {(erro || erroSalvar) && <p role="alert" className="text-sm font-medium text-destructive">{erro || erroSalvar}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onFechar} className={btnNeutro}>Cancelar</button>
            <button type="submit" disabled={salvando} className={btnPrimario}>{salvando ? "Salvando…" : "Salvar horário"}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
