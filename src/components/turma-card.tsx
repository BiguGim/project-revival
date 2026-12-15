import { useState } from "react";
import { ChevronDown, Pencil, Trash2, UserPlus, X } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { inputCls } from "@/components/campos";
import { duracao, temVaga, vagasLivres } from "@/lib/turmas";

export type AlunoDaTurma = { id: string; nome: string; turma: string };

/** Um horário: mostra a ocupação e, aberto, os alunos e o campo para incluir mais. */
export function TurmaCard({ turma, alunos, todos, tom, aberto, ocupado, onAbrir, onIncluir, onTirar, onEditar, onExcluir }: {
  turma: Tables<"turmas">; alunos: AlunoDaTurma[]; todos: AlunoDaTurma[]; tom: string; aberto: boolean; ocupado: boolean;
  onAbrir: () => void; onIncluir: (id: string) => void; onTirar: (id: string) => void; onEditar: () => void; onExcluir: () => void;
}) {
  const [busca, setBusca] = useState("");
  const [foco, setFoco] = useState(false);
  const livres = vagasLivres(turma.vagas, alunos.length);
  const cabe = temVaga(turma.vagas, alunos.length);
  const termo = busca.trim().toLowerCase();
  const sugestoes = todos.filter((a) => a.turma !== turma.rotulo && a.nome.toLowerCase().includes(termo)).slice(0, 6);
  const detalhes = [turma.dias.join(" · "), duracao(turma.inicio, turma.fim) && `${duracao(turma.inicio, turma.fim)} de aula`, turma.professor && `Prof. ${turma.professor}`, turma.sala && `Sala ${turma.sala}`].filter(Boolean);

  return (
    <article className={`rounded-2xl border bg-card shadow-xs transition-shadow ${aberto ? "shadow-md" : "hover:shadow-md"}`}>
      <button type="button" aria-expanded={aberto} onClick={onAbrir} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-2xl p-4 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-primary">
        <span className="min-w-0">
          <span className={`block text-lg font-bold tracking-tight ${tom}`}>{turma.rotulo}</span>
          {detalhes.length > 0 && <span className="mt-0.5 block text-xs text-muted-foreground">{detalhes.join(" • ")}</span>}
          <span className="mt-2 flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            {alunos.length} {alunos.length === 1 ? "aluno" : "alunos"}
            {livres != null && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cabe ? "bg-muted text-muted-foreground" : "bg-destructive/10 text-destructive"}`}>
                {cabe ? `${livres} ${livres === 1 ? "vaga livre" : "vagas livres"}` : "Lotada"}
              </span>
            )}
          </span>
          {turma.vagas != null && (
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
              <span className={`block h-full rounded-full ${cabe ? "bg-primary" : "bg-destructive"}`} style={{ width: `${Math.min(100, (alunos.length / turma.vagas) * 100)}%` }} />
            </span>
          )}
        </span>
        <ChevronDown className={`mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform ${aberto ? "rotate-180" : ""}`} />
      </button>

      {aberto && (
        <div className="border-t px-4 pb-4 pt-3">
          {turma.observacoes && <p className="mb-3 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">{turma.observacoes}</p>}
          {alunos.length ? (
            <ul className="grid gap-1">
              {alunos.map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1 text-sm text-foreground hover:bg-muted">
                  <span className="truncate">{a.nome}</span>
                  <button type="button" aria-label={`Tirar ${a.nome} deste horário`} disabled={ocupado} onClick={() => onTirar(a.id)} className="rounded-full p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><X className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">Nenhum aluno neste horário ainda.</p>}

          <div className="relative mt-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5"><UserPlus className="h-3.5 w-3.5" /> Incluir aluno</span>
              <input
                aria-label={`Incluir aluno em ${turma.rotulo}`} value={busca} disabled={!cabe || ocupado} autoComplete="off"
                placeholder={cabe ? "Digite o nome do aluno" : "Horário lotado"}
                onChange={(e) => setBusca(e.target.value)} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
                className={`${inputCls} text-sm font-normal normal-case tracking-normal`}
              />
            </label>
            {foco && cabe && (
              <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border bg-popover p-1 shadow-lg">
                {sugestoes.length ? sugestoes.map((a) => (
                  <li key={a.id}>
                    {/* onMouseDown: escolhe antes de o campo perder o foco e fechar a lista */}
                    <button type="button" onMouseDown={(e) => { e.preventDefault(); onIncluir(a.id); setBusca(""); }} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">
                      <span className="truncate font-medium text-foreground">{a.nome}</span>
                      <span className="text-xs text-muted-foreground">{a.turma ? `em ${a.turma}` : "sem turma"}</span>
                    </button>
                  </li>
                )) : <li className="px-3 py-2 text-sm text-muted-foreground">{todos.length ? "Nenhum aluno encontrado." : "Cadastre alunos em Cadastros › Clientes."}</li>}
              </ul>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <button type="button" onClick={onEditar} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/70"><Pencil className="h-3.5 w-3.5" /> Editar horário</button>
            <button type="button" onClick={onExcluir} disabled={ocupado} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /> Apagar</button>
          </div>
        </div>
      )}
    </article>
  );
}
