import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { PaginaInterna } from "@/components/pagina-interna";
import { TurmaCard } from "@/components/turma-card";
import { TurmaForm, type DadosTurma } from "@/components/turma-form";
import { btnPrimario, inputCls } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { q } from "@/lib/consultas";
import { PERIODOS, periodoDe, temVaga, vagasLivres, type Periodo } from "@/lib/turmas";
import imgManha from "@/assets/periodo-manha.png.asset.json";
import imgTarde from "@/assets/periodo-tarde.png.asset.json";
import imgNoite from "@/assets/periodo-noite.png.asset.json";

export const Route = createFileRoute("/turmas")({
  head: () => cabeca("Turmas"),
  component: () => (
    <PaginaInterna titulo="Turmas" trilha={[{ label: "Turmas" }]}>
      {(userId) => <Turmas userId={userId} />}
    </PaginaInterna>
  ),
});

const VISUAL: Record<Periodo, { img: string; fundo: string; tom: string }> = {
  manha: { img: imgManha.url, fundo: "from-manha", tom: "text-manha-foreground" },
  tarde: { img: imgTarde.url, fundo: "from-tarde", tom: "text-tarde-foreground" },
  noite: { img: imgNoite.url, fundo: "from-noite", tom: "text-noite-foreground" },
};

function Turmas({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: turmas = [] } = useQuery(q.turmas(userId));
  const { data: alunos = [] } = useQuery({
    queryKey: ["clientes-turmas", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("id, nome, turma, mensalidade, data_nascimento").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const [form, setForm] = useState<Tables<"turmas"> | "novo" | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);

  const atualizar = () => Promise.all([["diario", userId], ["diario-alunos", userId], ["turmas", userId], ["clientes-turmas", userId], ["clientes", userId]].map((queryKey) => qc.invalidateQueries({ queryKey })));

  const salvar = useMutation({
    mutationFn: async (d: DadosTurma) => {
      if (form && form !== "novo") {
        const { error } = await supabase.from("turmas").update(d).eq("id", form.id);
        if (error) throw error;

      } else {
        const { error } = await supabase.from("turmas").insert(d);
        if (error) throw error;
      }
    },
    onSuccess: async () => { await atualizar(); setForm(null); },
  });
  const mover = useMutation({
    mutationFn: async ({ id, turma }: { id: string; turma: string }) => {
      const { error } = await supabase.from("clientes").update({ turma }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: atualizar,
  });
  const excluir = useMutation({
    mutationFn: async (t: Tables<"turmas">) => {
      const { error } = await supabase.from("clientes").update({ turma: "" }).eq("turma", t.rotulo);
      if (error) throw error;
      const { error: e2 } = await supabase.from("turmas").delete().eq("id", t.id);
      if (e2) throw e2;
    },
    onSuccess: atualizar,
  });
  const ocupado = mover.isPending || excluir.isPending;

  const naTurma = (rotulo: string) => alunos.filter((a) => a.turma === rotulo);
  const semTurma = alunos.filter((a) => !turmas.some((t) => t.rotulo === a.turma));
  const livres = turmas.reduce((s, t) => s + (vagasLivres(t.vagas, naTurma(t.rotulo).length) ?? 0), 0);
  const temLimite = turmas.some((t) => t.vagas != null);
  const numeros = [
    { rotulo: "Alunos", valor: String(alunos.length) },
    { rotulo: "Horários", valor: String(turmas.length) },
    { rotulo: "Vagas livres", valor: temLimite ? String(livres) : "—" },
    { rotulo: "Sem turma", valor: String(semTurma.length) },
  ];
  const apagar = (t: Tables<"turmas">) => {
    const n = naTurma(t.rotulo).length;
    const aviso = n ? ` ${n === 1 ? "O aluno deste horário fica" : `Os ${n} alunos deste horário ficam`} sem turma.` : "";
    if (window.confirm(`Apagar o horário ${t.rotulo}?${aviso}`)) excluir.mutate(t);
  };
  const erro = mover.error ?? excluir.error;

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {numeros.map((n) => (
            <div key={n.rotulo} className="rounded-2xl border bg-card px-4 py-3">
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">{n.rotulo}</dt>
              <dd className="mt-0.5 text-2xl font-bold text-foreground">{n.valor}</dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={() => { salvar.reset(); setForm("novo"); }} className={`${btnPrimario} gap-2`}><Plus className="h-4 w-4" /> Novo horário</button>
      </div>

      {erro && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">Não foi possível salvar a mudança. Tente de novo.</p>}

      <div className="grid gap-4 md:grid-cols-3">
        {PERIODOS.map((p) => {
          const v = VISUAL[p.id];
          const lista = turmas.filter((t) => periodoDe(t.inicio) === p.id);
          const total = lista.reduce((s, t) => s + naTurma(t.rotulo).length, 0);
          return (
            <section key={p.id} aria-label={p.nome} className={`flex flex-col rounded-3xl border bg-linear-to-b ${v.fundo} to-card p-3`}>
              <p className={`px-2 pb-3 pt-1 text-xs font-semibold uppercase tracking-wider ${v.tom}`}>
                {lista.length} {lista.length === 1 ? "horário" : "horários"} · {total} {total === 1 ? "aluno" : "alunos"}
              </p>
              <div className="grid gap-3">
                {lista.map((t) => (
                  <TurmaCard
                    key={t.id} turma={t} alunos={naTurma(t.rotulo)} todos={alunos} tom={v.tom} ocupado={ocupado}
                    aberto={aberta === t.id} onAbrir={() => setAberta(aberta === t.id ? null : t.id)}
                    onIncluir={(id) => mover.mutate({ id, turma: t.rotulo })} onTirar={(id) => mover.mutate({ id, turma: "" })}
                    onEditar={() => { salvar.reset(); setForm(t); }} onExcluir={() => apagar(t)}
                  />
                ))}
                {!lista.length && <p className="rounded-2xl border border-dashed bg-card/60 px-4 py-6 text-center text-sm text-muted-foreground">Nenhum horário neste período.</p>}
              </div>
              <div className="mt-auto flex flex-col items-center pb-3 pt-8 text-center">
                {/* Original illustrations await their source image bytes; do not display broken cross-project asset URLs. */}
                <h2 className={`mt-3 text-2xl font-bold tracking-tight ${v.tom}`}>{p.nome}</h2>
                <p className="text-xs text-muted-foreground">{p.faixa}</p>
              </div>
            </section>
          );
        })}
      </div>

      {semTurma.length > 0 && (
        <section className="rounded-3xl border bg-card p-5">
          <h2 className="font-bold text-foreground">Alunos sem turma</h2>
          <p className="text-sm text-muted-foreground">Escolha um horário para cada um.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {semTurma.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-muted px-3 py-2">
                <span className="truncate text-sm font-medium text-foreground">{a.nome}</span>
                <select aria-label={`Horário de ${a.nome}`} value="" disabled={ocupado || !turmas.length} onChange={(e) => { if (e.target.value) mover.mutate({ id: a.id, turma: e.target.value }); }} className={`${inputCls} mt-0 w-auto py-1.5`}>
                  <option value="">Colocar em…</option>
                  {turmas.map((t) => <option key={t.id} value={t.rotulo} disabled={!temVaga(t.vagas, naTurma(t.rotulo).length)}>{t.rotulo}</option>)}
                </select>
              </li>
            ))}
          </ul>
        </section>
      )}

      {form && (
        <TurmaForm
          key={form === "novo" ? "novo" : form.id} inicial={form === "novo" ? undefined : form}
          outros={turmas.filter((t) => form === "novo" || t.id !== form.id).map((t) => t.rotulo)}
          salvando={salvar.isPending} erroSalvar={salvar.error ? "Não foi possível salvar o horário. Tente de novo." : ""}
          onSalvar={(d) => salvar.mutate(d)} onFechar={() => setForm(null)}
        />
      )}
    </div>
  );
}
