import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, CalendarDays, FileText, Plus, Save, Trash2 } from "lucide-react";
import { RelatorioFicha } from "@/components/relatorio-ficha";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { btnContorno, btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { dataBR } from "@/lib/cobranca";
import { referencia } from "@/lib/diario";
import { dataInicialRegistro, dataPertenceAoMes, ultimoDiaMes } from "@/lib/pedagogico";

export type AlunoFicha = { id: string; nome: string };

/** A mesma ficha mensal é aberta pela lista de desempenho e pela coluna Informações do diário. */
export function FichaPedagogica({ userId, aluno, mes, onFechar }: { userId: string; aluno: AlunoFicha; mes: string; onFechar: () => void }) {
  const qc = useQueryClient();
  const chaveFicha = ["ficha-pedagogica", userId, aluno.id, mes];
  const chaveRegistros = ["registros-estudos", userId, aluno.id, mes];
  const { data: materias = [] } = useQuery({
    queryKey: ["materias", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("materias").select("id, nome").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const { data: ficha, isFetched } = useQuery({
    queryKey: chaveFicha,
    queryFn: async () => {
      const { data, error } = await supabase.from("fichas_pedagogicas").select("*").eq("cliente_id", aluno.id).eq("mes", mes).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const { data: registros = [] } = useQuery({
    queryKey: chaveRegistros,
    queryFn: async () => {
      const { data, error } = await supabase.from("registros_estudos").select("id, data, materia_id, assunto, descricao, created_at")
        .eq("cliente_id", aluno.id).gte("data", `${mes}-01`).lte("data", ultimoDiaMes(mes))
        .order("data", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const [dificuldades, setDificuldades] = useState<string[]>([]);
  const [facilidades, setFacilidades] = useState<string[]>([]);
  const [desenvolvimento, setDesenvolvimento] = useState("");
  const [pronto, setPronto] = useState(false);
  const carregado = useRef(false);
  useEffect(() => {
    if (!isFetched || carregado.current) return;
    carregado.current = true;
    setDificuldades(ficha?.dificuldades ?? []);
    setFacilidades(ficha?.facilidades ?? []);
    setDesenvolvimento(ficha?.desenvolvimento ?? "");
    setPronto(true);
  }, [ficha, isFetched]);

  const [data, setData] = useState(() => dataInicialRegistro(mes));
  const [materiaId, setMateriaId] = useState("");
  const [assunto, setAssunto] = useState("");
  const [descricao, setDescricao] = useState("");
  const [novaAberta, setNovaAberta] = useState(false);
  const [novaMateria, setNovaMateria] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [relatorio, setRelatorio] = useState(false);

  const salvarFicha = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("fichas_pedagogicas").upsert({
        user_id: userId, cliente_id: aluno.id, mes, dificuldades, facilidades, desenvolvimento: desenvolvimento.trim(), updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,cliente_id,mes" });
      if (error) throw error;
    },
    onSuccess: async () => {
      setErro(""); setAviso("Visão geral salva.");
      await qc.invalidateQueries({ queryKey: chaveFicha });
    },
    onError: () => { setAviso(""); setErro("Não foi possível salvar a visão geral. Tente de novo."); },
  });

  const adicionarMateria = useMutation({
    mutationFn: async () => {
      const nome = novaMateria.trim();
      if (!nome) throw new Error("Escreva o nome da nova matéria.");
      const existente = materias.find((m) => m.nome.localeCompare(nome, "pt-BR", { sensitivity: "accent" }) === 0);
      if (existente) return existente;
      const { data, error } = await supabase.from("materias").insert({ user_id: userId, nome }).select("id, nome").single();
      if (error) throw error;
      return data;
    },
    onSuccess: async (m) => {
      setMateriaId(m.id); setNovaMateria(""); setNovaAberta(false); setErro(""); setAviso("Matéria pronta para usar.");
      await qc.invalidateQueries({ queryKey: ["materias", userId] });
    },
    onError: (e) => { setAviso(""); setErro(e.message || "Não foi possível adicionar a matéria."); },
  });

  const adicionarRegistro = useMutation({
    mutationFn: async () => {
      if (!dataPertenceAoMes(data, mes)) throw new Error("Escolha uma data dentro do mês da ficha.");
      if (!materiaId) throw new Error("Escolha a matéria estudada.");
      if (!assunto.trim()) throw new Error("Escreva o assunto ou conteúdo trabalhado.");
      const { error } = await supabase.from("registros_estudos").insert({ user_id: userId, cliente_id: aluno.id, materia_id: materiaId, data, assunto: assunto.trim(), descricao: descricao.trim() });
      if (error) throw error;
    },
    onSuccess: async () => {
      setAssunto(""); setDescricao(""); setMateriaId(""); setErro(""); setAviso("Registro do dia adicionado.");
      await qc.invalidateQueries({ queryKey: chaveRegistros });
    },
    onError: (e) => { setAviso(""); setErro(e.message || "Não foi possível adicionar o registro."); },
  });

  const excluirRegistro = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("registros_estudos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: chaveRegistros }); },
    onError: () => setErro("Não foi possível excluir o registro. Tente de novo."),
  });

  const grupos = useMemo(() => {
    const mapa = new Map<string, typeof registros>();
    for (const r of registros) mapa.set(r.data, [...(mapa.get(r.data) ?? []), r]);
    return [...mapa.entries()];
  }, [registros]);

  const alternar = (nome: string, lista: string[], mudar: (v: string[]) => void) => {
    setAviso("");
    mudar(lista.includes(nome) ? lista.filter((x) => x !== nome) : [...lista, nome]);
  };
  const chips = (lista: string[], mudar: (v: string[]) => void, grupo: string) => (
    <div className="mt-2 flex flex-wrap gap-2">
      {materias.map((m) => {
        const ativo = lista.includes(m.nome);
        return <button key={m.id} type="button" disabled={!pronto} aria-label={`${grupo}: ${m.nome}`} aria-pressed={ativo} onClick={() => alternar(m.nome, lista, mudar)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${ativo ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground"}`}>{m.nome}</button>;
      })}
    </div>
  );

  const enviarRegistro = (e: FormEvent) => { e.preventDefault(); setAviso(""); adicionarRegistro.mutate(); };

  if (relatorio) {
    const nomeMat = (id: string | null) => materias.find((m) => m.id === id)?.nome ?? "Matéria";
    return <RelatorioFicha userId={userId} alunoId={aluno.id} alunoNome={aluno.nome} mes={mes} onClose={() => setRelatorio(false)}
      dados={{ dificuldades, facilidades, desenvolvimento, estudos: registros.map((r) => ({ data: r.data, materia: nomeMat(r.materia_id), assunto: r.assunto, descricao: r.descricao ?? "" })) }} />;
  }

  return (
    <Dialog open onOpenChange={(aberto) => { if (!aberto) onFechar(); }}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100%-2rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b px-6 py-5 pr-12">
          <DialogTitle className="flex items-center gap-2 text-xl"><BookOpen className="h-5 w-5 text-primary-foreground" />Ficha pedagógica de {aluno.nome}</DialogTitle>
          <DialogDescription>Acompanhamento de {referencia(mes)}. As anotações ficam separadas por aluno e por mês.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 overflow-y-auto scroll-smooth px-6 py-6">
          <section aria-labelledby="visao-geral" className="rounded-2xl border bg-card p-5">
            <div>
              <h2 id="visao-geral" className="text-base font-bold text-foreground">Visão geral</h2>
              <p className="mt-1 text-sm text-muted-foreground">Clique nas matérias para marcar dificuldades e facilidades.</p>
            </div>
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold text-foreground">Matérias com mais dificuldade</legend>
              {chips(dificuldades, setDificuldades, "Dificuldade")}
            </fieldset>
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold text-foreground">Matérias com mais facilidade</legend>
              {chips(facilidades, setFacilidades, "Facilidade")}
            </fieldset>
            <label className="mt-4 block text-sm font-semibold text-foreground">Desenvolvimento geral
              <textarea rows={4} disabled={!pronto} value={desenvolvimento} onChange={(e) => { setDesenvolvimento(e.target.value); setAviso(""); }} placeholder="Descreva avanços, participação, comportamento e pontos de atenção." className={inputCls} />
            </label>
            <div className="mt-4 flex justify-end">
              <button type="button" disabled={!pronto || salvarFicha.isPending} onClick={() => { setAviso(""); salvarFicha.mutate(); }} className={`${btnPrimario} gap-2`}><Save className="h-4 w-4" />{salvarFicha.isPending ? "Salvando…" : "Salvar visão geral"}</button>
            </div>
          </section>

          <section aria-labelledby="registro-diario" className="rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="registro-diario" className="text-base font-bold text-foreground">Registro diário de estudos</h2>
                <p className="mt-1 text-sm text-muted-foreground">Anote a matéria, o conteúdo e o que foi estudado em cada aula.</p>
              </div>
              <button type="button" onClick={() => setNovaAberta((v) => !v)} className={`${btnContorno} gap-1 px-4 py-2`}><Plus className="h-4 w-4" />Nova Matéria</button>
            </div>
            {novaAberta && <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl bg-muted p-3">
              <label className="min-w-52 flex-1 text-sm font-semibold text-foreground">Nome da matéria
                <input autoFocus value={novaMateria} onChange={(e) => setNovaMateria(e.target.value)} placeholder="Ex.: Educação Física" className={inputCls} />
              </label>
              <button type="button" disabled={adicionarMateria.isPending} onClick={() => adicionarMateria.mutate()} className={btnPrimario}>{adicionarMateria.isPending ? "Adicionando…" : "Adicionar"}</button>
            </div>}
            <form onSubmit={enviarRegistro} className="mt-5 grid gap-4 rounded-2xl bg-accent/60 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-foreground">Data da aula
                  <input type="date" required min={`${mes}-01`} max={ultimoDiaMes(mes)} value={data} onChange={(e) => setData(e.target.value)} className={inputCls} />
                </label>
                <label className="block text-sm font-semibold text-foreground">Matéria
                  <select required value={materiaId} onChange={(e) => setMateriaId(e.target.value)} className={inputCls}>
                    <option value="">Selecione uma matéria</option>
                    {materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                  </select>
                </label>
              </div>
              <label className="block text-sm font-semibold text-foreground">Assunto / conteúdo trabalhado
                <input required disabled={!materiaId} value={assunto} onChange={(e) => setAssunto(e.target.value)} placeholder={materiaId ? "Ex.: Frações e divisão" : "Escolha a matéria primeiro"} className={inputCls} />
              </label>
              <label className="block text-sm font-semibold text-foreground">O que foi estudado
                <textarea rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Exercícios, dúvidas, atividades e observações da aula." className={inputCls} />
              </label>
              <div className="flex justify-end"><button type="submit" disabled={adicionarRegistro.isPending} className={`${btnPrimario} gap-2`}><Plus className="h-4 w-4" />{adicionarRegistro.isPending ? "Adicionando…" : "Adicionar registro"}</button></div>
            </form>

            <div className="mt-6">
              <h3 className="flex items-center gap-2 text-sm font-bold text-foreground"><CalendarDays className="h-4 w-4 text-primary-foreground" />Histórico do mês <span className="font-normal text-muted-foreground">({registros.length})</span></h3>
              {grupos.length === 0 ? <p className="mt-3 rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">Nenhum estudo registrado neste mês.</p> : (
                <div className="mt-3 space-y-4">
                  {grupos.map(([dia, itens]) => <section key={dia}>
                    <h4 className="text-sm font-bold text-primary-foreground">{dataBR(dia)}</h4>
                    <div className="mt-2 space-y-2">
                      {itens.map((r) => <article key={r.id} className="rounded-xl border bg-background p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wide text-primary-foreground">{materias.find((m) => m.id === r.materia_id)?.nome ?? "Matéria"}</p>
                            <h5 className="mt-1 text-sm font-bold text-foreground">{r.assunto}</h5>
                          </div>
                          <button type="button" aria-label={`Excluir registro ${r.assunto} de ${dataBR(r.data)}`} onClick={() => { if (window.confirm("Excluir este registro de estudo?")) excluirRegistro.mutate(r.id); }} className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                        </div>
                        {r.descricao && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{r.descricao}</p>}
                      </article>)}
                    </div>
                  </section>)}
                </div>
              )}
            </div>
          </section>
          <div aria-live="polite" className="min-h-5">
            {erro && <p role="alert" className="text-sm font-medium text-destructive">{erro}</p>}
            {aviso && <p className="text-sm font-medium text-primary-foreground">{aviso}</p>}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t bg-card px-6 py-4"><button type="button" disabled={!pronto} onClick={() => setRelatorio(true)} className={`${btnContorno} gap-2`}><FileText className="h-4 w-4" />Imprimir / WhatsApp</button><button type="button" onClick={onFechar} className={btnNeutro}>Fechar</button></div>
      </DialogContent>
    </Dialog>
  );
}
