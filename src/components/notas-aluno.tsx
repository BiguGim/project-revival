import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { OPCOES_NOTA, adicionarAvaliacao, adicionarPeriodo, definirNota, formatarNota, lerNota, mediaAnual, mediaPeriodo, normalizarBoletim, removerAvaliacao, removerPeriodo, trocarTipo, type Boletim, type TipoPeriodo } from "@/lib/notas";

/** Notas do aluno no ano; sem nada salvo, devolve o boletim inicial. */
export function useBoletim(userId: string, alunoId: string, ano: number) {
  return useQuery({
    queryKey: ["notas-aluno", userId, alunoId, ano], enabled: !!alunoId,
    queryFn: async () => {
      const { data, error } = await supabase.from("notas_alunos").select("dados").eq("cliente_id", alunoId).eq("ano", ano).maybeSingle();
      if (error) throw error;
      return { salvo: !!data, boletim: normalizarBoletim(data?.dados) };
    },
  });
}

/** Tabela só de leitura para os relatórios impressos. */
export function TabelaNotas({ boletim }: { boletim: Boletim }) {
  const anual = mediaAnual(boletim);
  return (
    <table className="mt-1 w-full border-collapse text-xs">
      <thead><tr className="border-b border-black/30 text-left"><th className="py-1 pr-2">Avaliação</th>{boletim.periodos.map((p, i) => <th key={i} className="px-2 text-center">{p.nome}</th>)}</tr></thead>
      <tbody>
        {boletim.avaliacoes.map((a, j) => <tr key={j} className="border-b border-black/10"><td className="py-1 pr-2">{a}</td>{boletim.periodos.map((p, i) => <td key={i} className="px-2 text-center">{formatarNota(p.notas[j]) || "—"}</td>)}</tr>)}
        <tr className="font-bold"><td className="py-1 pr-2">Média</td>{boletim.periodos.map((p, i) => <td key={i} className="px-2 text-center">{formatarNota(mediaPeriodo(p.notas)) || "—"}</td>)}</tr>
      </tbody>
      {anual != null && <tfoot><tr><td colSpan={boletim.periodos.length + 1} className="pt-1 text-right">Média do ano: <strong>{formatarNota(anual)}</strong></td></tr></tfoot>}
    </table>
  );
}

function CampoNota({ valor, rotulo, onChange }: { valor: number | null; rotulo: string; onChange: (n: number | null) => void }) {
  const [texto, setTexto] = useState(formatarNota(valor));
  useEffect(() => setTexto(formatarNota(valor)), [valor]);
  const invalido = texto.trim() !== "" && lerNota(texto) == null;
  return (
    <input aria-label={rotulo} list="opcoes-nota" inputMode="decimal" placeholder="—" value={texto} aria-invalid={invalido}
      onChange={(e) => { setTexto(e.target.value); const n = lerNota(e.target.value); if (n != null || !e.target.value.trim()) onChange(n); }}
      onBlur={() => setTexto(formatarNota(lerNota(texto)))}
      className={`w-20 rounded-lg border bg-background px-2 py-1.5 text-center text-sm outline-hidden focus:ring-2 focus:ring-primary ${invalido ? "border-destructive" : ""}`} />
  );
}

/** Lançamento de notas em colunas (um período ao lado do outro), com média automática por período. */
export function NotasAluno({ userId, aluno, onFechar }: { userId: string; aluno: { id: string; nome: string }; onFechar: () => void }) {
  const qc = useQueryClient();
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const consulta = useBoletim(userId, aluno.id, ano);
  const [b, setB] = useState<Boletim | null>(null);
  const [msg, setMsg] = useState("");
  const [novaAvaliacao, setNovaAvaliacao] = useState("");
  const carregado = useRef<string | null>(null);
  const chaveAtual = `${aluno.id}:${ano}`;
  useEffect(() => {
    if (!consulta.isSuccess || !consulta.data || carregado.current === chaveAtual) return;
    carregado.current = chaveAtual; setB(consulta.data.boletim); setMsg("");
  }, [consulta.data, consulta.isSuccess, chaveAtual]);
  const pronto = consulta.isSuccess && carregado.current === chaveAtual;
  const mudar = (novo: Boletim) => { setB(novo); setMsg(""); };

  const salvar = async () => {
    if (!b || !pronto) return;
    const { error } = await supabase.from("notas_alunos").upsert({ cliente_id: aluno.id, ano, dados: b as unknown as NonNullable<Json>, updated_at: new Date().toISOString() }, { onConflict: "user_id,cliente_id,ano" });
    setMsg(error ? "Não foi possível salvar as notas. Tente de novo." : "Notas salvas.");
    if (!error) qc.invalidateQueries({ queryKey: ["notas-aluno", userId, aluno.id] });
  };
  const anual = b ? mediaAnual(b) : null;

  return (
    <Dialog open onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100%-2rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b p-5 text-left">
          <DialogTitle>Notas — {aluno.nome}</DialogTitle>
          <DialogDescription>Escolha a nota na lista (de 0,5 em 0,5) ou digite um valor quebrado, como 8,6. A média de cada período é calculada sozinha.</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="flex flex-wrap items-end gap-4">
            <label className="text-sm font-semibold">Ano
              <input type="number" min={2000} max={2100} value={ano} onChange={(e) => { const n = Number(e.target.value); if (n >= 2000 && n <= 2100 && n !== ano) { setB(null); carregado.current = null; setAno(n); } }} className={`${inputCls} w-28`} />
            </label>
            {b && (
              <div>
                <p className="text-sm font-semibold">Períodos por</p>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm font-semibold">
                  {(["bimestre", "trimestre"] as TipoPeriodo[]).map((t) => <button key={t} type="button" aria-pressed={b.tipo === t} onClick={() => mudar(trocarTipo(b, t))} className={`rounded-full px-4 py-1.5 capitalize ${b.tipo === t ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{t}</button>)}
                </div>
              </div>
            )}
          </div>
          {!b ? <p className="py-10 text-center text-sm text-muted-foreground">Carregando…</p> : (
            <>
              <datalist id="opcoes-nota">{OPCOES_NOTA.map((n) => <option key={n} value={formatarNota(n)} />)}</datalist>
              <div className="mt-5 overflow-x-auto rounded-2xl border">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-muted text-left">
                      <th className="px-3 py-2 font-semibold">Avaliação</th>
                      {b.periodos.map((p, i) => (
                        <th key={i} className="border-l px-2 py-2 text-center">
                          <span className="flex items-center justify-center gap-1">
                            <input aria-label={`Nome do período ${i + 1}`} value={p.nome} onChange={(e) => mudar({ ...b, periodos: b.periodos.map((x, k) => (k === i ? { ...x, nome: e.target.value } : x)) })} className="w-28 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-center font-semibold outline-hidden hover:border-border focus:border-primary" />
                            {b.periodos.length > 1 && <button type="button" aria-label={`Remover ${p.nome}`} onClick={() => mudar(removerPeriodo(b, i))} className="rounded-full p-1 text-muted-foreground hover:bg-background hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>}
                          </span>
                        </th>
                      ))}
                      <th className="border-l px-2 py-2"><button type="button" onClick={() => mudar(adicionarPeriodo(b))} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-primary px-3 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary/10"><Plus className="h-3.5 w-3.5" />{b.tipo === "bimestre" ? "Bimestre" : "Trimestre"}</button></th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.avaliacoes.map((a, j) => (
                      <tr key={j} className="border-t">
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-1">
                            <input aria-label={`Nome da avaliação ${j + 1}`} value={a} onChange={(e) => mudar({ ...b, avaliacoes: b.avaliacoes.map((x, k) => (k === j ? e.target.value : x)) })} className="w-32 rounded-md border border-transparent bg-transparent px-1 py-0.5 font-medium outline-hidden hover:border-border focus:border-primary" />
                            {b.avaliacoes.length > 1 && <button type="button" aria-label={`Remover ${a}`} onClick={() => mudar(removerAvaliacao(b, j))} className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>}
                          </span>
                        </td>
                        {b.periodos.map((p, i) => <td key={i} className="border-l px-2 py-2 text-center"><CampoNota rotulo={`${a} — ${p.nome}`} valor={p.notas[j] ?? null} onChange={(n) => mudar(definirNota(b, i, j, n))} /></td>)}
                        <td className="border-l" />
                      </tr>
                    ))}
                    <tr className="border-t bg-primary/5 font-bold">
                      <td className="px-3 py-2">Média</td>
                      {b.periodos.map((p, i) => <td key={i} data-testid={`media-${i}`} className="border-l px-2 py-2 text-center text-primary-foreground">{formatarNota(mediaPeriodo(p.notas)) || "—"}</td>)}
                      <td className="border-l" />
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <form onSubmit={(e) => { e.preventDefault(); mudar(adicionarAvaliacao(b, novaAvaliacao)); setNovaAvaliacao(""); }} className="flex items-center gap-2">
                  <input aria-label="Nova avaliação" placeholder="Outra avaliação (ex.: Simulado)" value={novaAvaliacao} onChange={(e) => setNovaAvaliacao(e.target.value)} className="w-56 rounded-xl border bg-background px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-primary" />
                  <button type="submit" className="inline-flex items-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold"><Plus className="h-3.5 w-3.5" />Adicionar linha</button>
                </form>
                <p className="text-sm">Média do ano: <strong className="text-primary-foreground">{formatarNota(anual) || "—"}</strong></p>
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t p-4">
          {msg && <p role="status" className="mr-auto text-sm text-primary-foreground">{msg}</p>}
          <button type="button" onClick={onFechar} className={btnNeutro}>Fechar</button>
          <button type="button" onClick={salvar} disabled={!b || !pronto} className={`${btnPrimario} gap-2`}><Save className="h-4 w-4" />Salvar notas</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
