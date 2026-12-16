import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, EyeOff, ImagePlus, Info, Printer, Settings2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { FichaPedagogica } from "@/components/ficha-pedagogica";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { btnContorno, btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { q } from "@/lib/consultas";
import { diaAtivo, diasDoMes, mesAtual, referencia, rotuloTurmaDiario, totais } from "@/lib/diario";

export const Route = createFileRoute("/diario")({
  head: () => cabeca("Presença"),
  component: () => (
    <PaginaInterna titulo="Presença" trilha={[{ label: "Presença" }]}>
      {(userId) => <Diario userId={userId} />}
    </PaginaInterna>
  ),
});

type Faltas = Record<string, number[]>;
type EstadoDiario = { sextas_ativas: number[]; faltas: Faltas; professores: string[] };
const TITULO_PADRAO = "Reforço Escolar Passo a Passo";
const ALUNOS_TESTE = [
  { id: "teste-aluno-1", nome: "ANA TESTE" },
  { id: "teste-aluno-2", nome: "BRUNO TESTE" },
  { id: "teste-aluno-3", nome: "CARLA TESTE" },
  { id: "teste-aluno-4", nome: "DIEGO TESTE" },
  { id: "teste-aluno-5", nome: "ELISA TESTE" },
];

function Diario({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [mes, setMes] = useState(mesAtual());
  const { data: turmas = [] } = useQuery(q.turmas(userId));
  const [turmaId, setTurmaId] = useState("");
  const turma = turmas.find((t) => t.id === turmaId) ?? turmas[0];
  const [config, setConfig] = useState(false);
  const [alunoInfo, setAlunoInfo] = useState<{ id: string; nome: string } | null>(null);
  const [modoTeste, setModoTeste] = useState(false);

  const { data: cfg } = useQuery({
    queryKey: ["diario-config", userId],
    queryFn: async () => { const { data, error } = await supabase.from("diario_config").select("*").maybeSingle(); if (error) throw error; return data; },
  });
  const { data: logoUrl } = useQuery({
    queryKey: ["diario-logo", cfg?.logo], enabled: !!cfg?.logo,
    queryFn: async () => { if (!cfg?.logo) return ""; const { data } = await supabase.storage.from("logos").createSignedUrl(cfg.logo, 3600); return data?.signedUrl ?? ""; },
  });
  const { data: alunos = [] } = useQuery({
    queryKey: ["diario-alunos", userId, turma?.rotulo], enabled: !!turma,
    queryFn: async () => { if (!turma) return []; const { data, error } = await supabase.from("clientes").select("id, nome").eq("turma", turma.rotulo).order("nome"); if (error) throw error; return data; },
  });
  const chave = ["diario", userId, turma?.rotulo, mes];
  const { data: salvo, isFetched } = useQuery({
    queryKey: chave, enabled: !!turma,
    queryFn: async () => { if (!turma) return null; const { data, error } = await supabase.from("diarios").select("*").eq("turma", turma.rotulo).eq("mes", mes).maybeSingle(); if (error) throw error; return data; },
  });

  const [estado, setEstado] = useState<EstadoDiario>({ sextas_ativas: [], faltas: {}, professores: [] });
  const estadoRef = useRef(estado);
  const chaveTxt = `${turma?.rotulo ?? ""}|${mes}`;
  const carregado = useRef("");
  // Carrega do servidor só uma vez por turma+mês: recargas não podem apagar cliques ainda não salvos.
  useEffect(() => {
    if (!isFetched || carregado.current === chaveTxt) return;
    carregado.current = chaveTxt;
    const inicial = { sextas_ativas: salvo?.sextas_ativas ?? [], faltas: (salvo?.faltas as Faltas | null) ?? {}, professores: salvo?.professores ?? [] };
    estadoRef.current = inicial;
    setEstado(inicial);
  }, [salvo, isFetched, chaveTxt]);

  // Salvamentos em fila: cada um grava o estado completo, na ordem dos cliques.
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const [pendentes, setPendentes] = useState(0);
  const [erroSalvar, setErroSalvar] = useState(false);
  const mudar = (fn: (e: EstadoDiario) => EstadoDiario) => {
    if (!turma || carregado.current !== chaveTxt) return;
    const rotulo = turma.rotulo, m = mes;
    const novo = fn(estadoRef.current);
    estadoRef.current = novo;
    setEstado(novo);
    {
      setPendentes((n) => n + 1);
      fila.current = fila.current.then(async () => {
        const { error } = await supabase.from("diarios").upsert({ turma: rotulo, mes: m, ...novo, updated_at: new Date().toISOString() }, { onConflict: "user_id,turma,mes" });
        setErroSalvar(!!error);
        if (!error) qc.setQueryData(["diario", userId, rotulo, m], (old: object | null | undefined) => ({ ...(old ?? {}), ...novo }));
      }).finally(() => setPendentes((n) => n - 1));
    }
  };

  const salvarCfg = useMutation({
    mutationFn: async (c: { titulo?: string; logo?: string; mostrar_professores?: boolean }) => {
      const { error } = await supabase.from("diario_config").upsert({ titulo: cfg?.titulo ?? TITULO_PADRAO, logo: cfg?.logo ?? "", mostrar_professores: cfg?.mostrar_professores ?? true, ...c, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["diario-config", userId] }),
  });

  const dias = useMemo(() => diasDoMes(mes), [mes]);
  const faltasTeste = useMemo(() => {
    const letivos = dias.filter((d) => d.tipo !== "sabado" && d.tipo !== "domingo");
    return Object.fromEntries(ALUNOS_TESTE.map((a, i) => [a.id, letivos.filter((_, j) => (j + i * 2) % 7 === 2).map((d) => d.dia)])) as Faltas;
  }, [dias]);
  const alunosVisiveis = modoTeste ? ALUNOS_TESTE : alunos;
  const sextasVisiveis = modoTeste ? dias.filter((d) => d.tipo === "sexta").map((d) => d.dia) : estado.sextas_ativas;
  const mostrarProf = cfg?.mostrar_professores ?? true;
  const todosProf = turma?.professores?.length ? turma.professores : turma?.professor ? [turma.professor] : [];
  const profsVisiveis = estado.professores.filter((p) => todosProf.includes(p));
  const profsImpressos = profsVisiveis.length ? profsVisiveis : todosProf;

  const alternarSexta = (dia: number) => mudar((e) => ({ ...e, sextas_ativas: e.sextas_ativas.includes(dia) ? e.sextas_ativas.filter((d) => d !== dia) : [...e.sextas_ativas, dia] }));
  const alternarFalta = (aluno: string, dia: number) => mudar((e) => {
    const atual = e.faltas[aluno] ?? [];
    return { ...e, faltas: { ...e.faltas, [aluno]: atual.includes(dia) ? atual.filter((d) => d !== dia) : [...atual, dia] } };
  });
  const alternarProf = (p: string) => mudar((e) => {
    const base = e.professores.filter((x) => todosProf.includes(x));
    const sel = base.length ? base : todosProf;
    const novo = sel.includes(p) ? sel.filter((x) => x !== p) : [...sel, p];
    return { ...e, professores: novo.length ? novo : [p] };
  });

  if (!turmas.length && !modoTeste) return (
    <div className="grid gap-3 rounded-2xl border border-dashed bg-card px-4 py-10 text-center">
      <p className="text-muted-foreground">Nenhuma turma cadastrada. Abra a demonstração para visualizar a nova página de Presença com alunos e frequências fictícias, sem alterar os dados reais.</p>
      <button type="button" onClick={() => setModoTeste(true)} className={`${btnPrimario} mx-auto`}>Ver demonstração de presença</button>
    </div>
  );

  const celula = "border border-diario-linha";
  return (
    <div className="grid gap-5">
      <div className="sem-impressao flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4">
        <label className="text-sm font-semibold text-foreground">Mês<input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} className={inputCls} /></label>
        <label className="text-sm font-semibold text-foreground">Turma
          <select value={turma?.id ?? ""} onChange={(e) => setTurmaId(e.target.value)} className={inputCls}>
            {turmas.map((t) => <option key={t.id} value={t.id}>{rotuloTurmaDiario(t.nome, t.inicio, t.fim)}</option>)}
          </select>
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" aria-pressed={modoTeste} onClick={() => setModoTeste((v) => !v)} className={`${modoTeste ? btnPrimario : btnContorno} gap-2`}>{modoTeste ? "Sair dos dados de teste" : "Ver dados fictícios"}</button>
          <button type="button" onClick={() => setConfig(true)} className={`${btnNeutro} gap-2`}><Settings2 className="h-4 w-4" /> Configurações</button>
          <button type="button" onClick={() => window.print()} className={`${btnPrimario} gap-2`}><Printer className="h-4 w-4" /> Imprimir / PDF</button>
        </div>
      </div>

      {modoTeste && <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900">Modo de demonstração: alunos e frequências fictícios. Nada será salvo no cadastro real.</p>}

      <div className="sem-impressao flex flex-wrap items-center gap-2 text-sm">
        <button type="button" aria-pressed={mostrarProf} onClick={() => salvarCfg.mutate({ mostrar_professores: !mostrarProf })} className={`${btnContorno} gap-2 px-4 py-1.5`}>
          {mostrarProf ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />} {mostrarProf ? "Professores visíveis" : "Professores ocultos"}
        </button>
        {mostrarProf && todosProf.map((p) => {
          const on = profsImpressos.includes(p);
          return <button key={p} type="button" aria-pressed={on} onClick={() => alternarProf(p)} className={`rounded-full border px-3 py-1.5 font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}>{p}</button>;
        })}
        {mostrarProf && !todosProf.length && <span className="text-muted-foreground">Nenhum professor nesta turma — adicione em Turmas.</span>}
        <span className="ml-auto text-xs text-muted-foreground">{pendentes > 0 ? "Salvando…" : erroSalvar ? "Não foi possível salvar. Tente de novo." : "Tudo salvo"}</span>
      </div>

      <div id="diario-impressao" className="overflow-x-auto rounded-2xl border bg-card p-4 print:overflow-visible print:rounded-none print:border-0 print:p-0">
        <header className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,22rem)] items-stretch border border-diario-linha text-sm">
          <div className="flex w-24 items-center justify-center border-r border-diario-linha p-2">
            {logoUrl ? <img src={logoUrl} alt="Logo" className="max-h-16 max-w-full object-contain" /> : <button type="button" onClick={() => setConfig(true)} className="sem-impressao flex h-16 w-16 flex-col items-center justify-center rounded-lg border border-dashed text-[10px] text-muted-foreground"><ImagePlus className="h-5 w-5" />Logo</button>}
          </div>
          <div className="flex items-center px-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground">{cfg?.titulo || TITULO_PADRAO}</h2>
          </div>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] border-l border-diario-linha">
            <dt className="border-b border-r border-diario-linha bg-muted px-3 py-1 font-semibold">Referência</dt><dd className="border-b border-diario-linha px-3 py-1">{referencia(mes)}</dd>
            <dt className={`border-r border-diario-linha bg-muted px-3 py-1 font-semibold ${mostrarProf ? "border-b" : ""}`}>Turma</dt><dd className={`border-diario-linha px-3 py-1 ${mostrarProf ? "border-b" : ""}`}>{turma ? rotuloTurmaDiario(turma.nome, turma.inicio, turma.fim) : ""}</dd>
            {mostrarProf && <><dt className="border-r border-diario-linha bg-muted px-3 py-1 font-semibold">Professor(a)</dt><dd className="px-3 py-1">{profsImpressos.join(", ") || "—"}</dd></>}
          </dl>
        </header>

        <h3 className="my-3 text-center text-sm font-bold uppercase tracking-wide text-foreground">Presença</h3>

        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th rowSpan={2} className={`${celula} w-7 bg-muted`}>Nº</th>
              <th rowSpan={2} className={`${celula} min-w-44 bg-muted px-2 text-left`}>Nome do aluno</th>
              <th colSpan={dias.length} className={`${celula} bg-muted py-1`}>Dias letivos</th>
              <th colSpan={4} className={`${celula} bg-muted py-1`}>Totais</th>
              <th rowSpan={2} className={`${celula} sem-impressao bg-muted px-2`}>Informações</th>
            </tr>
            <tr>
              {dias.map((d) => {
                if (d.tipo === "sabado" || d.tipo === "domingo") return <th key={d.dia} title={`Dia ${d.dia}`} className={`${celula} w-6 bg-diario-fds font-semibold text-diario-fds-foreground`}>{d.tipo === "sabado" ? "S" : "D"}</th>;
                if (d.tipo === "sexta") {
                  const on = sextasVisiveis.includes(d.dia);
                  return <th key={d.dia} className={`${celula} w-6 p-0`}><button type="button" aria-pressed={on} title={`Sexta, dia ${d.dia} — clique para ${on ? "desativar" : "ativar"}`} onClick={() => !modoTeste && alternarSexta(d.dia)} disabled={modoTeste} className={`h-full w-full py-1 font-bold ${on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"}`}>ST</button></th>;
                }
                return <th key={d.dia} className={`${celula} w-6 bg-muted py-1 font-semibold`}>{d.dia}</th>;
              })}
              <th className={`${celula} bg-muted px-1`}>Pres.</th>
              <th className={`${celula} bg-muted px-1`}>Faltas</th>
              <th className={`${celula} bg-muted px-1`}>% Pres.</th>
              <th className={`${celula} bg-muted px-1`}>% Aus.</th>
            </tr>
          </thead>
          <tbody>
            {alunosVisiveis.map((a, i) => {
              const fa = modoTeste ? (faltasTeste[a.id] ?? []) : (estado.faltas[a.id] ?? []);
              const t = totais(dias, sextasVisiveis, fa);
              return (
                <tr key={a.id} className="hover:bg-accent/40">
                  <td className={`${celula} text-center`}>{i + 1}</td>
                  <td className={`${celula} truncate px-2 py-1 uppercase`}>{a.nome}</td>
                  {dias.map((d) => {
                    if (d.tipo === "sabado" || d.tipo === "domingo") return <td key={d.dia} className={`${celula} bg-diario-fds`} />;
                    if (!diaAtivo(d, sextasVisiveis)) return <td key={d.dia} className={`${celula} bg-muted/60`} />;
                    const falta = fa.includes(d.dia);
                    return (
                      <td key={d.dia} className={`${celula} p-0 text-center`}>
                        <button type="button" aria-label={`${a.nome}, dia ${d.dia}: ${falta ? "falta" : "presença"}`} onClick={() => !modoTeste && alternarFalta(a.id, d.dia)} disabled={modoTeste} className="flex h-7 w-full items-center justify-center hover:bg-accent disabled:cursor-default"><span className={`inline-flex h-4 w-4 items-center justify-center rounded-full ${falta ? "bg-red-500 text-white" : "bg-sky-500 text-white"}`}>{falta ? <X className="h-3 w-3" strokeWidth={3} /> : <Check className="h-3 w-3" strokeWidth={3} />}</span></button>
                      </td>
                    );
                  })}
                  <td className={`${celula} text-center font-semibold`}>{t.presencas}</td>
                  <td className={`${celula} text-center font-semibold`}>{t.faltas}</td>
                  <td className={`${celula} text-center`}>{t.pctPresenca.toLocaleString("pt-BR")}%</td>
                  <td className={`${celula} text-center`}>{t.pctAusencia.toLocaleString("pt-BR")}%</td>
                  <td className={`${celula} sem-impressao p-1 text-center`}><button type="button" aria-label={`Informações de ${a.nome}`} title={`Abrir ficha pedagógica de ${a.nome}`} onClick={() => setAlunoInfo({ id: a.id, nome: a.nome })} className="inline-flex rounded-lg p-1.5 text-primary-foreground hover:bg-accent"><Info className="h-4 w-4" /></button></td>
                </tr>
              );
            })}
            {!alunosVisiveis.length && <tr><td colSpan={dias.length + 7} className={`${celula} py-6 text-center text-muted-foreground`}>Nenhum aluno nesta turma.</td></tr>}
          </tbody>
        </table>
        <p className="mt-6 hidden text-xs print:block">Data: ____/____/______ &nbsp;&nbsp;&nbsp; Assinatura do(a) professor(a): ______________________________</p>
      </div>

      {config && <ConfigDiario userId={userId} titulo={cfg?.titulo || TITULO_PADRAO} logoUrl={logoUrl ?? ""} onSalvar={async (c) => { await salvarCfg.mutateAsync(c); setConfig(false); }} onFechar={() => setConfig(false)} />}
      {alunoInfo && <FichaPedagogica key={`${alunoInfo.id}-${mes}`} userId={userId} aluno={alunoInfo} mes={mes} onFechar={() => setAlunoInfo(null)} />}
    </div>
  );
}

function ConfigDiario({ userId, titulo, logoUrl, onSalvar, onFechar }: { userId: string; titulo: string; logoUrl: string; onSalvar: (c: { titulo: string; logo?: string }) => Promise<void>; onFechar: () => void }) {
  const [t, setT] = useState(titulo);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState(logoUrl);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const salvar = async () => {
    setSalvando(true); setErro("");
    try {
      let logo: string | undefined;
      if (arquivo) {
        logo = `${userId}/logo-${Date.now()}.${arquivo.name.split(".").pop() ?? "png"}`;
        const { error } = await supabase.storage.from("logos").upload(logo, arquivo);
        if (error) throw error;
      }
      await onSalvar({ titulo: t.trim() || TITULO_PADRAO, ...(logo ? { logo } : {}) });
    } catch { setErro("Não foi possível salvar. Tente de novo."); } finally { setSalvando(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onFechar(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Configurações da presença</DialogTitle><DialogDescription>Logo e título que aparecem no cabeçalho e na impressão.</DialogDescription></DialogHeader>
        <div className="grid gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border bg-muted">{previa ? <img src={previa} alt="Logo" className="max-h-full max-w-full object-contain" /> : <ImagePlus className="h-6 w-6 text-muted-foreground" />}</div>
            <label className={`${btnContorno} cursor-pointer`}>{previa ? "Trocar logo" : "Enviar logo"}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setArquivo(f); setPrevia(URL.createObjectURL(f)); } }} /></label>
          </div>
          <label className="block text-sm font-semibold text-foreground">Título<input value={t} onChange={(e) => setT(e.target.value)} className={inputCls} /></label>
          {erro && <p role="alert" className="text-sm font-medium text-destructive">{erro}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onFechar} className={btnNeutro}>Cancelar</button>
            <button type="button" disabled={salvando} onClick={salvar} className={btnPrimario}>{salvando ? "Salvando…" : "Salvar"}</button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
