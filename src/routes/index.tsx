import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { q } from "@/lib/consultas";
import { ResumoTurmas } from "@/components/resumo-turmas";
import { resumoTurmas } from "@/lib/turmas";
import { aniversariantes } from "@/lib/aniversario";
import { BotaoAniversarios, FaixaAniversario } from "@/components/aniversarios";
import { useServerFn } from "@tanstack/react-start";
import { QrCode, CreditCard, Banknote, Paperclip, Plus, X, CalendarDays, Trash2, Wallet, Bell, Sparkles, Printer, Send, LogOut, Receipt, Loader2, UserRound, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { SignInForm } from "@/components/sign-in-form";
import { CalendarioAgenda } from "@/components/calendario-agenda";
import { extrairComprovante } from "@/lib/extrair.functions";
import { MenuPrincipal } from "@/components/menu-principal";
import { lerGenero, type Genero } from "@/lib/genero";
import { MODELO_PADRAO, preencherModelo, dataExtenso, estaAtrasado, mesReferenciaExtenso } from "@/lib/recibo";
import { mesesComPagamentos, pagamentoTemRecebedor, pagamentosDoMes, resumoCarteiras } from "@/lib/carteiras";
import { DetalhesPix, ResumoPix } from "@/components/pix-campos";
import { BotaoWhatsApp } from "@/components/botao-whatsapp";
import { clienteDoPagamento, linkCobranca } from "@/lib/whatsapp";
import { chavePagamento, cobrancasVencidas } from "@/lib/envios";
import { nomeMes } from "@/lib/mensalidade";
import { agendaMensalidades } from "@/lib/agenda";
import { alunosDoPagador, pagadorNovo } from "@/lib/pagadores";
import { carteiraPorTitular, nomeCarteiraDoTitular, pagamentoDuplicado, DADOS_PIX_VAZIOS, normalizarDadosPix, temDadosPix, type DadosPix } from "@/lib/pix";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { error?: string } => typeof s["error"] === "string" ? { error: s["error"] } : {},
  head: () => ({ meta: [{ title: "Painel — Instituto Passo a Passo" }, { property: "og:title", content: "Painel — Instituto Passo a Passo" }, { property: "og:description", content: "Registre pagamentos por PIX, cartão ou dinheiro com comprovante, recibo e alertas de atraso." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "description", content: "Registre pagamentos por PIX, cartão ou dinheiro com comprovante, recibo e alertas de atraso." }] }),
  component: Index,
});

type Tipo = "pix" | "cartao" | "dinheiro";
type Anexo = { nome: string; path: string };
type Pagamento = { id: string; cliente: string; aluno: string; valor: number; tipo: Tipo; data: string; obs: string; status: "pago" | "pendente"; anexos: Anexo[]; carteira_id: string | null; dados_pix: DadosPix };
type Carimbo = "nenhum" | "logo" | "nome";
type Modelo = { corpo: string; cidade: string; assinatura: string; carimbo?: Carimbo };

const TIPOS: { id: Tipo; label: string; icon: typeof QrCode; cls: string }[] = [
  { id: "pix", label: "PIX", icon: QrCode, cls: "bg-pix text-pix-foreground" },
  { id: "cartao", label: "Cartão", icon: CreditCard, cls: "bg-card-pay text-card-pay-foreground" },
  { id: "dinheiro", label: "Dinheiro", icon: Banknote, cls: "bg-cash text-cash-foreground" },
];
const labelTipo = (t: string) => TIPOS.find((x) => x.id === t)?.label ?? t;
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => d.split("-").reverse().join("/");
const hoje = () => new Date().toLocaleDateString("sv-SE");
const PIN_PADRAO = "2006";
const MODELO_INICIAL: Modelo = { corpo: MODELO_PADRAO, cidade: "São João de Meriti", assinatura: "Ensino Passo a Passo" };

function Index() {
  const { data: session, isPending } = useSession();
  if (isPending) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary-foreground" /></div>;
  if (!session) return <Entrar />;
  return <Painel userId={session.user.id} />;
}

function Entrar() { return <SignInForm />; }

function Painel({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: lista = [] } = useQuery({
    queryKey: ["pagamentos", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("pagamentos").select("*").order("data", { ascending: false });
      if (error) throw error;
      const { data: alunos, error: erroAlunos } = await supabase.from("clientes").select("nome, matricula_ativa, excluido_em");
      if (erroAlunos) throw erroAlunos;
      const nomesInativos = new Set((alunos ?? []).filter((a: any) => a.matricula_ativa === false || !!a.excluido_em).map((a: any) => String(a.nome || "").trim().toLocaleLowerCase()));
      return data.filter((p: any) => p.status === "pago" || !nomesInativos.has(String(p.aluno || p.cliente || "").trim().toLocaleLowerCase())).map((p) => ({ ...p, valor: Number(p.valor), anexos: (p.anexos ?? []) as Anexo[], dados_pix: normalizarDadosPix(p.dados_pix) })) as Pagamento[];
    },
  });
  const { data: modelo = MODELO_INICIAL } = useQuery({
    queryKey: ["modelo", userId],
    queryFn: async () => {
      const { data } = await supabase.from("recibo_modelos").select("texto").maybeSingle();
      try { return data ? { ...MODELO_INICIAL, ...(JSON.parse(data.texto) as Partial<Modelo>) } : MODELO_INICIAL; } catch { return MODELO_INICIAL; }
    },
  });
  const recarregar = () => qc.invalidateQueries({ queryKey: ["pagamentos", userId] });

  const [form, setForm] = useState<Pagamento | "novo" | null>(null);
  const [recibo, setRecibo] = useState<Pagamento | null>(null);
  const [filtro, setFiltro] = useState<Tipo | "todos">("todos");
  const [mesCarteira, setMesCarteira] = useState("");
  const [valoresVisiveis, setValoresVisiveis] = useState(false);
  const [pinAberto, setPinAberto] = useState(false);
  const [pinDigitado, setPinDigitado] = useState("");
  const [erroPin, setErroPin] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const { data: alunosTurmas = [] } = useQuery({
    queryKey: ["clientes-turmas", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("id, nome, turma, mensalidade, data_nascimento, responsavel, telefone, celular, celulares, genero, matricula_ativa, excluido_em");
      if (error) throw error;
      return data.filter((a: any) => a.matricula_ativa !== false && !a.excluido_em);
    },
  });
  const { data: horarios = [] } = useQuery(q.turmas(userId));
  const { data: diariosPainel = [] } = useQuery({ queryKey: ["painel-diarios", userId], queryFn: async () => { const { data, error } = await supabase.from("diarios").select("turma, mes, faltas, sextas_ativas").order("mes"); if (error) throw error; return data.map((d) => ({ ...d, faltas: d.faltas as Record<string, number[]> })); } });
  const { data: carteiras = [] } = useQuery(q.carteiras(userId));
  const { data: empresa = { nome: "", chavePix: "" } } = useQuery(q.empresaCobranca(userId));
  const cobrar = (p: Pagamento) => linkCobranca({ cliente: clienteDoPagamento(p, alunosTurmas), pagador: p.cliente, aluno: p.aluno, referencia: p.data.slice(0, 7), vencimento: p.data, valor: p.valor, empresa });
  const envioDe = (p: Pagamento) => ({ chave: chavePagamento(p.id), aluno: p.aluno || p.cliente, referencia: p.data.slice(0, 7), vencimento: p.data, valor: p.valor });
  const [sino, setSino] = useState(false);
  const niver = aniversariantes(alunosTurmas, hoje());
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const paths = lista.flatMap((p) => p.anexos.map((a) => a.path)).filter((p) => !urls[p]);
    if (!paths.length) return;
    supabase.storage.from("comprovantes").createSignedUrls(paths, 3600).then(({ data }) => {
      if (data) setUrls((u) => ({ ...u, ...Object.fromEntries(data.flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl] as const] : []))) }));
    });
  }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps

  const pagos = lista.filter((p) => p.status === "pago");
  const totais = useMemo(() => Object.fromEntries(TIPOS.map((t) => [t.id, pagos.filter((p) => p.tipo === t.id).reduce((a, p) => a + p.valor, 0)])), [pagos]);
  const total = useMemo(() => resumoCarteiras(lista, carteiras).total, [lista, carteiras]);
  const mesesCarteira = useMemo(() => mesesComPagamentos(lista), [lista]);
  const resumo = useMemo(() => resumoCarteiras(pagamentosDoMes(lista, mesCarteira), carteiras), [lista, carteiras, mesCarteira]);
  const atrasados = cobrancasVencidas(lista, alunosTurmas, hoje());
  const cobrarVencida = (v: (typeof atrasados)[number]) => linkCobranca({ cliente: v.cliente, pagador: v.pagador, aluno: v.aluno, referencia: v.referencia, vencimento: v.vencimento, valor: v.valor, empresa });
  const visiveis = lista.filter((p) => filtro === "todos" || p.tipo === filtro);

  const excluir = async (p: Pagamento) => {
    if (!confirm(`Excluir o pagamento de ${p.cliente}?`)) return;
    if (p.anexos.length) await supabase.storage.from("comprovantes").remove(p.anexos.map((a) => a.path));
    await supabase.from("pagamentos").delete().eq("id", p.id); recarregar();
  };

  return (
    <div className="min-h-screen bg-background">
      <MenuPrincipal />
      <div className="app-page-content px-4 py-8 sm:px-6">
        <div className="min-w-0">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-primary-foreground">Instituto Passo a Passo</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Painel</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <BotaoAniversarios lista={niver} />
            <div className="relative">
              <button aria-label="Atrasados" onClick={() => setSino(!sino)} className={`relative rounded-full border bg-card p-3 ${atrasados.length ? "text-destructive" : "text-muted-foreground"}`}>
                <Bell className={`h-5 w-5 ${atrasados.length ? "animate-pulse" : ""}`} />
                {atrasados.length > 0 && (<>
                  <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-ping rounded-full bg-destructive" />
                  <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-primary-foreground">{atrasados.length}</span>
                </>)}
              </button>
              {sino && (
                <div className="absolute right-0 z-30 mt-2 w-80 rounded-2xl border bg-card p-3 shadow-2xl">
                  <p className="px-2 pb-2 text-sm font-semibold text-foreground">Mensalidades atrasadas</p>
                  {atrasados.length === 0 && <p className="px-2 pb-2 text-sm text-muted-foreground">Nenhum valor atrasado. 🎉</p>}
                  {atrasados.map((v) => {
                    const pag = lista.find((p) => chavePagamento(p.id) === v.chave);
                    const conteudo = (<>
                      <span className="min-w-0"><span className="block truncate font-medium text-foreground">{v.nome}</span><span className="block truncate text-xs text-destructive">{pag ? "Pagamento pendente" : nomeMes(v.referencia)} · venceu em {dataBR(v.vencimento)}</span></span>
                      <span className="shrink-0 text-sm font-bold">{brl(v.valor)}</span>
                    </>);
                    return (
                      <div key={v.chave} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2 py-1 hover:bg-muted">
                        {pag || !v.cliente
                          ? <button onClick={() => { setSino(false); if (pag) setForm(pag); }} className="flex min-w-0 items-center justify-between gap-3 py-1 text-left">{conteudo}</button>
                          : <Link to="/cadastros/clientes/$id" params={{ id: v.cliente.id }} className="flex min-w-0 items-center justify-between gap-3 py-1 text-left">{conteudo}</Link>}
                        <BotaoWhatsApp href={cobrarVencida(v)} nome={v.nome} origem="sino" userId={userId} envio={{ chave: v.chave, aluno: v.aluno || v.nome, referencia: v.referencia, vencimento: v.vencimento, valor: v.valor }} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <button onClick={() => setForm("novo")} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:scale-105 active:scale-95">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Novo pagamento</span>
            </button>
          </div>
        </header>

        <div className="mt-6 grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
        <FaixaAniversario lista={niver} />

        <section className="mt-6" aria-label="Resumo dos estudantes">
          <h2 className="mb-3 text-lg font-bold text-foreground">Alunos e turmas</h2>
          <ResumoTurmas r={resumoTurmas(alunosTurmas, horarios.map((t) => t.rotulo))} alunos={alunosTurmas.map((a) => ({ id: a.id, turma: a.turma }))} diarios={diariosPainel} valoresVisiveis={valoresVisiveis} />
        </section>

        <section className="mt-8 grid grid-cols-2 gap-2 md:grid-cols-4">
          <div className="rounded-2xl bg-secondary p-3 text-secondary-foreground">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background/20"><Wallet className="h-4 w-4 opacity-80" /></span>
                <p className="text-xs uppercase tracking-wider opacity-80">Total recebido</p>
              </div>
              <button type="button" onClick={() => { if (valoresVisiveis) setValoresVisiveis(false); else { setPinAberto(true); setPinDigitado(""); setErroPin(""); } }} aria-label={valoresVisiveis ? "Ocultar valores" : "Mostrar valores"} className="shrink-0 rounded-lg p-2 hover:bg-background/15">
                {valoresVisiveis ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1 text-xl font-bold">{valoresVisiveis ? brl(total) : "••••••"}</p>
          </div>
          {TIPOS.map((t) => (
            <button key={t.id} onClick={() => setFiltro(filtro === t.id ? "todos" : t.id)}
              className={`rounded-2xl border bg-card p-3 text-left transition hover:-translate-y-1 hover:shadow-lg ${filtro === t.id ? "ring-2 ring-primary" : ""}`}>
              <div className="flex items-center gap-2">
                <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.cls}`}><t.icon className="h-4 w-4" /></span>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{t.label}</p>
              </div>
              <p className="mt-1 text-xl font-bold text-foreground">{valoresVisiveis ? brl(totais[t.id] ?? 0) : "••••••"}</p>
            </button>
          ))}
        </section>
        {pinAberto && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setPinAberto(false); }}>
            <form className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-2xl" onSubmit={(e) => { e.preventDefault(); if (pinDigitado === PIN_PADRAO) { setValoresVisiveis(true); setPinAberto(false); setPinDigitado(""); setErroPin(""); } else setErroPin("PIN incorreto. Tente novamente."); }}>
              <div className="mb-4 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary-foreground"><LockKeyhole className="h-5 w-5" /></span><div><h2 className="font-bold text-foreground">Mostrar valores</h2><p className="text-xs text-muted-foreground">Digite seu PIN para revelar os saldos.</p></div></div>
              <input autoFocus type="password" inputMode="numeric" maxLength={4} pattern="[0-9]{4}" value={pinDigitado} onChange={(e) => setPinDigitado(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="PIN de 4 dígitos" className="w-full rounded-xl border bg-background px-4 py-3 text-center text-lg tracking-[0.5em]" aria-label="PIN de acesso" />
              {erroPin && <p role="alert" className="mt-2 text-sm text-destructive">{erroPin}</p>}
              <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setPinAberto(false)} className="rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted">Cancelar</button><button type="submit" disabled={pinDigitado.length !== 4} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40">Desbloquear</button></div>
            </form>
          </div>
        )}

        <section className="mt-4 rounded-3xl border bg-card p-5" aria-labelledby="titulo-carteiras">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="titulo-carteiras" className="text-lg font-bold text-foreground">Quem recebeu</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{mesCarteira ? `Fechamento de ${nomeMesCarteira(mesCarteira)}: ${brl(resumo.total)} recebidos.` : "A soma das carteiras é sempre igual ao total recebido."}</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Wallet className="h-5 w-5 text-muted-foreground" />Mês
              <select aria-label="Mês do fechamento das carteiras" value={mesCarteira} onChange={(e) => setMesCarteira(e.target.value)} className="rounded-xl border bg-background px-3 py-1.5 text-sm capitalize">
                <option value="">Todos os meses</option>
                {mesesCarteira.map((m) => <option key={m} value={m}>{nomeMesCarteira(m)}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {carteiras.map((c) => (
              <div key={c.id} className="flex items-center gap-4 rounded-2xl bg-muted/60 p-4" data-testid={`total-carteira-${c.nome}`}>
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-foreground"><UserRound className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{c.nome}</p>
                  <p className="mt-0.5 text-xl font-bold text-foreground">{brl(resumo.porCarteira[c.id] ?? 0)}</p>
                </div>
              </div>
            ))}
            {resumo.semCarteira > 0 && (
              <div className="flex items-center gap-4 rounded-2xl bg-muted/60 p-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"><UserRound className="h-5 w-5" /></span>
                <div><p className="text-sm font-semibold text-foreground">Não informado</p><p className="mt-0.5 text-xl font-bold text-foreground">{brl(resumo.semCarteira)}</p></div>
              </div>
            )}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-3 flex flex-wrap gap-2">
            {(["todos", ...TIPOS.map((t) => t.id)] as const).map((f) => (
              <button key={f} onClick={() => setFiltro(f)} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${filtro === f ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
                {f === "todos" ? "Todos" : labelTipo(f)}
              </button>
            ))}
          </div>
          <ul className="space-y-2">
            {visiveis.length === 0 && <li className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Nenhum pagamento registrado.</li>}
            {visiveis.map((p) => {
              const t = TIPOS.find((x) => x.id === p.tipo) ?? TIPOS[0];
              if (!t) return null;
              const atrasado = estaAtrasado(p, hoje());
              const recebedor = carteiras.find((c) => c.id === p.carteira_id)?.nome;
              return (
                <li key={p.id} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-4 transition hover:shadow-md ${atrasado ? "border-destructive/50" : ""}`}>
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${t.cls}`}><t.icon className="h-5 w-5" /></span>
                  <button onClick={() => setForm(p)} className="min-w-0 text-left">
                    <p className="truncate font-semibold text-foreground">{p.cliente}</p>
                    <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{dataBR(p.data)}</span>
                      <span>{t.label}</span>
                      <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" />{p.status === "pago" ? "Recebido por" : "Recebimento para"} {recebedor ?? "não informado"}</span>
                      {p.status === "pendente" && <span className={`rounded-full px-2 text-xs font-semibold ${atrasado ? "bg-destructive/10 text-destructive" : "bg-muted"}`}>{atrasado ? "Atrasado" : "A receber"}</span>}
                      {p.obs && <span className="truncate">{p.obs}</span>}
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="mr-1 font-bold text-foreground">{brl(p.valor)}</span>
                    {atrasado && <BotaoWhatsApp href={cobrar(p)} nome={p.cliente} origem="painel" userId={userId} envio={envioDe(p)} />}
                    {p.status === "pago" && <button aria-label="Recibo" onClick={() => setRecibo(p)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Receipt className="h-4 w-4" /></button>}
                    <button aria-label="Excluir" onClick={() => excluir(p)} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  {p.tipo === "pix" && temDadosPix(p.dados_pix) && <div className="col-span-full"><ResumoPix dados={p.dados_pix} /></div>}
                  {p.anexos.length > 0 && (
                    <div className="col-start-2 col-end-4 flex flex-wrap gap-2">
                      {p.anexos.map((a) => /\.(png|jpe?g|webp|gif|heic)$/i.test(a.nome) && urls[a.path] ? (
                        <button key={a.path} onClick={() => setPreview(urls[a.path] ?? null)}><img src={urls[a.path]} alt={a.nome} className="h-10 w-10 rounded-lg object-cover ring-1 ring-border" /></button>
                      ) : (
                        <a key={a.path} href={urls[a.path]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs"><Paperclip className="h-3 w-3" />{a.nome}</a>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
          </div>
          <CalendarioAgenda alunos={alunosTurmas} eventos={agendaMensalidades(alunosTurmas)} compacto demonstracao />
        </div>
        </div>
      </div>

      {form && <FormPagamento userId={userId} pagamentos={lista} inicial={form === "novo" ? null : form} onClose={() => setForm(null)}
        onSaved={(p) => { setForm(null); recarregar(); if (p.status === "pago") setRecibo(p); }} />}
      {recibo && <ReciboModal userId={userId} pagamento={recibo} genero={lerGenero(clienteDoPagamento(recibo, alunosTurmas)?.genero)} modelo={modelo} onClose={() => setRecibo(null)} />}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/70 p-6" onClick={() => setPreview(null)}>
          <img src={preview} alt="Comprovante" className="max-h-full max-w-full rounded-2xl" />
        </div>
      )}
    </div>
  );
}

const lerDataUrl = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(f); });

function FormPagamento({ userId, pagamentos, inicial, onClose, onSaved }: { userId: string; pagamentos: Pagamento[]; inicial: Pagamento | null; onClose: () => void; onSaved: (p: Pagamento) => void }) {
  const qc = useQueryClient();
  const quitar = inicial?.status === "pendente";
  const { data: carteiras = [] } = useQuery(q.carteiras(userId));
  const [cliente, setCliente] = useState(inicial?.cliente ?? "");
  const [aluno, setAluno] = useState(inicial?.aluno ?? "");
  const { data: alunos = [] } = useQuery({
    queryKey: ["clientes", userId, "nomes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("id, nome, responsavel").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const { data: pagadores = [] } = useQuery(q.pagadores(userId));
  const [sugestoesAluno, setSugestoesAluno] = useState<string[]>([]);
  const preencherAlunoPeloPagador = (nomePagador: string, forcar = false) => {
    if (aluno.trim() && !forcar) return;
    const achados = alunosDoPagador(nomePagador, pagadores, alunos);
    if (achados.length === 1 && achados[0]) { setAluno(achados[0].nome); setSugestoesAluno([]); }
    else setSugestoesAluno(achados.map((a) => a.nome));
  };
  const escolherAluno = (nomeAluno: string) => {
    setAluno(nomeAluno);
    const a = alunos.find((x) => x.nome.toLowerCase() === nomeAluno.trim().toLowerCase());
    if (a?.responsavel) setCliente(a.responsavel);
  };
  const [valor, setValor] = useState(inicial ? String(inicial.valor).replace(".", ",") : "");
  const [tipo, setTipo] = useState<Tipo>(inicial?.tipo ?? "pix");
  const [data, setData] = useState(quitar ? hoje() : inicial?.data ?? hoje());
  const [status, setStatus] = useState<"pago" | "pendente">(quitar ? "pago" : inicial?.status ?? "pago");
  const [obs, setObs] = useState(inicial?.obs ?? "");
  const [carteiraId, setCarteiraId] = useState(inicial?.carteira_id ?? "");
  const [dadosPix, setDadosPix] = useState<DadosPix>(() => normalizarDadosPix(inicial?.dados_pix));
  const [novaCarteiraAberta, setNovaCarteiraAberta] = useState(false);
  const [nomeCarteira, setNomeCarteira] = useState("");
  const [criandoCarteira, setCriandoCarteira] = useState(false);
  const [novos, setNovos] = useState<File[]>([]);
  const [descricao, setDescricao] = useState("");
  const [lendo, setLendo] = useState(false);
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const extrair = useServerFn(extrairComprovante);
  const duplicado = tipo === "pix" ? pagamentoDuplicado(dadosPix.transacao, pagamentos, inicial?.id) : null;
  const [duplicadoConfirmado, setDuplicadoConfirmado] = useState("");
  const precisaConfirmar = Boolean(duplicado && duplicadoConfirmado !== duplicado.id);

  const addArquivos = (files: FileList | null, origem: string) => {
    const fs = Array.from(files ?? []).filter((f) => f.size <= 10 * 1024 * 1024);
    if (fs.length < (files?.length ?? 0)) setAviso("Arquivos acima de 10 MB foram ignorados.");
    if (fs.length) { setNovos((a) => [...a, ...fs]); window.__lovableEvents?.track?.("project.receipt_attached", { count: fs.length, source: origem }); }
    return fs;
  };
  const escolherTipo = (t: Tipo) => { setTipo(t); window.__lovableEvents?.track?.("project.payment_type_selected", { tipo: t }); };

  const criarCarteira = async () => {
    const nome = nomeCarteira.trim().replace(/\s+/g, " ");
    if (!nome || criandoCarteira) return;
    const existente = carteiras.find((c) => c.nome.toLowerCase() === nome.toLowerCase());
    if (existente) {
      setCarteiraId(existente.id); setNomeCarteira(""); setNovaCarteiraAberta(false); return;
    }
    setCriandoCarteira(true); setAviso("");
    const { data: criada, error } = await supabase.from("carteiras").insert({ user_id: userId, nome }).select("id, nome").single();
    setCriandoCarteira(false);
    if (error || !criada) { setAviso("Não foi possível criar a carteira. Tente de novo."); return; }
    setCarteiraId(criada.id); setNomeCarteira(""); setNovaCarteiraAberta(false);
    await qc.invalidateQueries({ queryKey: ["carteiras", userId] });
  };

  const lerComIA = async (foto?: File) => {
    setLendo(true); setAviso("");
    try {
      const imagem = foto && foto.type.startsWith("image/") ? await lerDataUrl(foto) : undefined;
      const r = await extrair({ data: { texto: descricao, ...(imagem ? { imagem } : {}) } });
      if (!r.ok) { setAviso(r.erro); return; }
      const d = r.dados;
      if (d.cliente) { setCliente(d.cliente); preencherAlunoPeloPagador(d.cliente, true); }
      if (d.valor > 0) setValor(String(d.valor).replace(".", ","));
      if (/^\d{4}-\d{2}-\d{2}$/.test(d.data)) setData(d.data);
      if (d.tipo) setTipo(d.tipo);
      setDadosPix(normalizarDadosPix(d.pix));
      const carteirasAtuais = carteiras.length ? carteiras : await qc.ensureQueryData(q.carteiras(userId));
      const carteiraReconhecida = carteiraPorTitular(d.pix.recebedor.titular, carteirasAtuais);
      const nomeNovo = nomeCarteiraDoTitular(d.pix.recebedor.titular);
      if (carteiraReconhecida) {
        setCarteiraId(carteiraReconhecida);
        setAviso("Dados preenchidos pela IA e carteira reconhecida. Confira antes de registrar.");
      } else if (nomeNovo) {
        const { data: criada, error } = await supabase.from("carteiras").insert({ user_id: userId, nome: nomeNovo }).select("id, nome").single();
        if (error || !criada) {
          setAviso(`Dados preenchidos pela IA. Não foi possível criar a carteira de ${nomeNovo}; escolha quem recebeu.`);
        } else {
          setCarteiraId(criada.id);
          await qc.invalidateQueries({ queryKey: ["carteiras", userId] });
          setAviso(`Dados preenchidos pela IA. Nova carteira "${criada.nome}" criada para o recebedor. Confira antes de registrar.`);
        }
      } else {
        setAviso("Dados preenchidos pela IA. Confira os bancos, titulares e a transação antes de registrar.");
      }
    } catch { setAviso("Não foi possível ler o comprovante. Preencha manualmente."); }
    finally { setLendo(false); }
  };

  const v = Number(valor.replace(/\./g, "").replace(",", "."));
  const ok = cliente.trim() && v > 0 && data && pagamentoTemRecebedor(carteiraId) && !salvando;

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault(); if (!ok) return;
    if (precisaConfirmar && duplicado) { setDuplicadoConfirmado(duplicado.id); setAviso("Este comprovante parece já ter sido registrado. Clique de novo em registrar se quiser salvar mesmo assim."); return; }
    setSalvando(true); setAviso("");
    const enviados: Anexo[] = [];
    for (const f of novos) {
      const path = `${userId}/${crypto.randomUUID()}-${f.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("comprovantes").upload(path, f);
      if (error) {
        if (enviados.length) await supabase.storage.from("comprovantes").remove(enviados.map((a) => a.path));
        setSalvando(false);
        setAviso("Não foi possível enviar o comprovante. Seus arquivos continuam selecionados; tente novamente.");
        return;
      }
      enviados.push({ nome: f.name, path });
    }
    const reg = { cliente: cliente.trim(), aluno: aluno.trim(), valor: v, tipo, data, obs, status, anexos: [...(inicial?.anexos ?? []), ...enviados], carteira_id: carteiraId, dados_pix: tipo === "pix" ? normalizarDadosPix(dadosPix) : DADOS_PIX_VAZIOS };
    const q = inicial ? supabase.from("pagamentos").update(reg).eq("id", inicial.id).select().single() : supabase.from("pagamentos").insert(reg).select().single();
    const { data: salvo, error } = await q;
    setSalvando(false);
    if (error || !salvo) {
      if (enviados.length) await supabase.storage.from("comprovantes").remove(enviados.map((a) => a.path));
      setAviso("Não foi possível salvar. Tente de novo."); return;
    }
    const alunoSalvo = alunos.find((a) => a.nome.toLowerCase() === reg.aluno.toLowerCase());
    if (alunoSalvo && pagadorNovo(reg.cliente, alunoSalvo, pagadores)) {
      await supabase.from("pagadores").insert({ user_id: userId, cliente_id: alunoSalvo.id, nome: reg.cliente });
      await qc.invalidateQueries({ queryKey: ["pagadores", userId] });
    }
    if (!inicial || quitar) window.__lovableEvents?.track?.("project.payment_registered", { tipo, status, anexos: reg.anexos.length });
    onSaved({ ...(salvo as unknown as Pagamento), valor: Number(salvo.valor), anexos: reg.anexos, dados_pix: reg.dados_pix });
  };

  const campo = "mt-1.5 w-full rounded-xl border bg-background px-4 py-3 outline-hidden focus:ring-2 focus:ring-primary";
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/40 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={salvar} className="animate-in slide-in-from-bottom-4 fade-in max-h-[95vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-card p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground">{quitar ? "Registrar pagamento atrasado" : inicial ? "Editar pagamento" : "Novo pagamento"}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-full p-2 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>

        {!inicial && (
          <div className="mt-4 rounded-2xl bg-primary/5 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-primary-foreground"><Sparkles className="h-4 w-4" /> Preencher com IA</p>
            <p className="mt-1 text-xs text-muted-foreground">Envie a foto do comprovante ou descreva o pagamento.</p>
            <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={2} placeholder="Ex.: Beatriz pagou R$ 130 no PIX hoje" className={campo + " text-sm"} />
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 py-2 text-sm font-medium ring-1 ring-border">
                <Paperclip className="h-4 w-4" /> Foto do comprovante
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = addArquivos(e.target.files, "ia")[0]; if (f) lerComIA(f); e.target.value = ""; }} />
              </label>
              <button type="button" disabled={lendo || !descricao.trim()} onClick={() => lerComIA()} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40">
                {lendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Ler descrição
              </button>
            </div>
            {lendo && <p className="mt-2 text-xs text-muted-foreground">Lendo comprovante…</p>}
          </div>
        )}

        {duplicado && (
          <div role="alert" className="mt-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
            <p className="font-semibold text-destructive">Possível pagamento duplicado</p>
            <p className="mt-1">Já existe um pagamento com a mesma transação: {new Date(duplicado.data + "T12:00:00").toLocaleDateString("pt-BR")}, {duplicado.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}, {duplicado.cliente}{duplicado.aluno ? ` (${duplicado.aluno})` : ""}.</p>
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-foreground">Aluno<input value={aluno} onChange={(e) => escolherAluno(e.target.value)} list="lista-alunos" placeholder="Nome do aluno" className={campo} /></label>
          <label className="block text-sm font-medium text-foreground">Responsável (quem pagou)<input value={cliente} onChange={(e) => setCliente(e.target.value)} onBlur={(e) => preencherAlunoPeloPagador(e.target.value)} placeholder="Nome do responsável" className={campo} /></label>
          {sugestoesAluno.length > 1 && (
            <div className="sm:col-span-2 rounded-2xl bg-primary/5 p-3 text-sm">
              <p className="font-medium text-foreground">Este pagador é ligado a mais de um aluno. Qual é?</p>
              <div className="mt-2 flex flex-wrap gap-2">{sugestoesAluno.map((n) => <button type="button" key={n} onClick={() => { setAluno(n); setSugestoesAluno([]); }} className="rounded-full bg-card px-3 py-1.5 font-medium ring-1 ring-border hover:ring-primary">{n}</button>)}</div>
            </div>
          )}
          <datalist id="lista-alunos">{alunos.map((a) => <option key={a.nome} value={a.nome} />)}</datalist>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-foreground">Valor (R$)<input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="0,00" className={campo} /></label>
          <label className="block text-sm font-medium text-foreground">{status === "pago" ? "Data do pagamento" : "Vencimento"}<input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} /></label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-full bg-muted p-1 text-sm font-semibold">
          {(["pago", "pendente"] as const).map((s) => (
            <button type="button" key={s} onClick={() => setStatus(s)} className={`rounded-full py-2 transition ${status === s ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{s === "pago" ? "Pago" : "A receber"}</button>
          ))}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="quem-recebeu" className="text-sm font-medium text-foreground">Quem recebeu o valor? <span className="text-destructive">*</span></label>
            <button type="button" onClick={() => { setNovaCarteiraAberta(!novaCarteiraAberta); setAviso(""); }} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-foreground"><Plus className="h-4 w-4" /> Nova carteira</button>
          </div>
          <select id="quem-recebeu" required value={carteiraId} onChange={(e) => setCarteiraId(e.target.value)} className={campo}>
            <option value="" disabled>Selecione quem recebeu</option>
            {carteiras.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          {novaCarteiraAberta && (
            <div className="mt-2 rounded-2xl bg-muted/60 p-3">
              <label htmlFor="nome-carteira" className="text-xs font-medium text-muted-foreground">Nome da nova carteira</label>
              <div className="mt-1.5 flex gap-2">
                <input id="nome-carteira" autoFocus value={nomeCarteira} onChange={(e) => setNomeCarteira(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); criarCarteira(); } }} placeholder="Ex.: Recebedor" className={campo + " mt-0 py-2.5"} />
                <button type="button" disabled={!nomeCarteira.trim() || criandoCarteira} onClick={criarCarteira} className="shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">{criandoCarteira ? "Criando…" : "Adicionar"}</button>
              </div>
            </div>
          )}
          {!carteiraId && <p className="mt-1.5 text-xs text-muted-foreground">Escolha Flaviane, Melck ou outra carteira para registrar.</p>}
        </div>

        <p className="mt-4 text-sm font-medium text-foreground">Tipo de pagamento</p>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {TIPOS.map((t) => (
            <button type="button" key={t.id} onClick={() => escolherTipo(t.id)}
              className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-3 text-sm font-semibold transition ${tipo === t.id ? "border-primary bg-primary/5 scale-[1.03]" : "border-transparent bg-muted hover:bg-muted/70"}`}>
              <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${t.cls}`}><t.icon className="h-4 w-4" /></span>{t.label}
            </button>
          ))}
        </div>

        {tipo === "pix" && <DetalhesPix dados={dadosPix} onChange={setDadosPix} />}

        <p className="mt-4 text-sm font-medium text-foreground">Comprovante / fotos</p>
        <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-5 text-sm text-muted-foreground transition hover:border-primary hover:text-primary-foreground">
          <Paperclip className="h-5 w-5" /> Clique para anexar fotos ou arquivos
          <input type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { addArquivos(e.target.files, "manual"); e.target.value = ""; }} />
        </label>
        {(novos.length > 0 || (inicial?.anexos.length ?? 0) > 0) && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {inicial?.anexos.map((a) => <span key={a.path} className="rounded-lg bg-muted px-2 py-1">{a.nome}</span>)}
            {novos.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1">{f.name}
                <button type="button" aria-label="Remover anexo" onClick={() => setNovos(novos.filter((_, j) => j !== i))}><X className="h-3 w-3" /></button></span>
            ))}
          </div>
        )}

        <label className="mt-4 block text-sm font-medium text-foreground">Observação<input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Opcional" className={campo} /></label>
        {aviso && <p className="mt-3 text-sm text-primary-foreground">{aviso}</p>}
        <button disabled={!ok} className="mt-6 w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground shadow-glow transition enabled:hover:scale-[1.02] disabled:opacity-40">
          {salvando ? "Salvando…" : status === "pago" ? "Registrar pagamento" : "Salvar a receber"}
        </button>
      </form>
    </div>
  );
}

function Negrito({ texto }: { texto: string }) {
  return <>{texto.split(/(\*\*[^*]+\*\*)/g).map((s, i) => s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : s)}</>;
}

function ReciboModal({ userId, pagamento, genero, modelo, onClose }: { userId: string; pagamento: Pagamento; genero: Genero; modelo: Modelo; onClose: () => void }) {
  const qc = useQueryClient();
  const [aba, setAba] = useState<"recibo" | "modelo">("recibo");
  const [m, setM] = useState<Modelo>(modelo);
  const [salvo, setSalvo] = useState("");
  const [referencia, setReferencia] = useState(pagamento.data.slice(0, 7));
  const [emissao, setEmissao] = useState(hoje());
  const carimbo: Carimbo = m.carimbo ?? "nenhum";
  const { data: empresa } = useQuery({
    queryKey: ["empresa-recibo", userId],
    queryFn: async () => {
      const { data } = await supabase.from("empresas").select("logo, nome_fantasia, razao_social, cnpj").eq("user_id", userId).maybeSingle();
      let logoUrl = "";
      if (data?.logo) { const r = await supabase.storage.from("logos").createSignedUrl(data.logo, 3600); logoUrl = r.data?.signedUrl ?? ""; }
      return { logoUrl, nome: data?.nome_fantasia || data?.razao_social || "", cnpj: data?.cnpj ?? "" };
    },
  });
  const nomeEmpresa = empresa?.nome || m.assinatura;
  const dados = { cliente: pagamento.cliente, aluno: pagamento.aluno, valor: pagamento.valor, tipo: labelTipo(pagamento.tipo), data: pagamento.data, referencia, emissao, genero };
  const corpo = preencherModelo(m.corpo, dados);
  const textoPlano = `RECIBO DE PAGAMENTO — ${brl(pagamento.valor)}\nReferência: ${mesReferenciaExtenso(referencia)}\nPagamento em: ${dataBR(pagamento.data)}\n\n${corpo.replace(/\*\*/g, "")}\n\n${m.cidade}, ${dataExtenso(emissao)}\n${m.assinatura}`;

  const salvarModelo = async () => {
    const { error } = await supabase.from("recibo_modelos").upsert({ user_id: userId, texto: JSON.stringify(m), updated_at: new Date().toISOString() });
    setSalvo(error ? "Não foi possível salvar." : "Modelo salvo.");
    if (!error) qc.invalidateQueries({ queryKey: ["modelo", userId] });
  };
  const enviar = async () => {
    if (navigator.share) { try { await navigator.share({ title: "Recibo de Pagamento", text: textoPlano }); return; } catch { /* cancelado */ } }
    window.open(`https://wa.me/?text=${encodeURIComponent(textoPlano)}`, "_blank");
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/40 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="animate-in fade-in slide-in-from-bottom-4 max-h-[95vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-card p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm font-semibold">
            <button onClick={() => setAba("recibo")} className={`rounded-full px-4 py-1.5 ${aba === "recibo" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Recibo</button>
            <button onClick={() => setAba("modelo")} className={`rounded-full px-4 py-1.5 ${aba === "modelo" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Modelo do texto</button>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="rounded-full p-2 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>

        {aba === "modelo" ? (
          <div className="mt-5 space-y-3">
            <p className="text-sm text-muted-foreground">Escreva os dizeres do recibo. Use <code>{"{cliente}"}</code> (responsável), <code>{"{aluno}"}</code>, <code>{"{valor}"}</code>, <code>{"{valor_extenso}"}</code>, <code>{"{data}"}</code> (dia do pagamento), <code>{"{mes_referencia}"}</code>, <code>{"{data_emissao}"}</code> e <code>{"{tipo}"}</code> — eles são preenchidos sozinhos. Coloque <code>**texto**</code> para negrito.</p>
            <textarea value={m.corpo} onChange={(e) => setM({ ...m, corpo: e.target.value })} rows={8} className="w-full rounded-xl border bg-background p-3 text-sm outline-hidden focus:ring-2 focus:ring-primary" />
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">Cidade<input value={m.cidade} onChange={(e) => setM({ ...m, cidade: e.target.value })} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
              <label className="text-sm font-medium">Assinatura<input value={m.assinatura} onChange={(e) => setM({ ...m, assinatura: e.target.value })} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
            </div>
            <div>
              <p className="text-sm font-medium">Carimbo / assinatura digital (azul)</p>
              <div className="mt-1 grid grid-cols-3 gap-2 text-sm">
                {([["nenhum", "Sem carimbo"], ["logo", "Com a logo"], ["nome", "Com o nome"]] as const).map(([id, rot]) => (
                  <button key={id} type="button" aria-pressed={carimbo === id} onClick={() => setM({ ...m, carimbo: id })} className={`rounded-xl border-2 px-3 py-2 font-medium ${carimbo === id ? "border-primary bg-primary/10" : "border-border"}`}>{rot}</button>
                ))}
              </div>
              {carimbo === "logo" && !empresa?.logoUrl && <p className="mt-1 text-xs text-muted-foreground">Envie a logo em Cadastros → Empresa; enquanto isso, o carimbo usa o nome.</p>}
            </div>
            <div className="flex items-center gap-3">
              <button onClick={salvarModelo} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Gravar modelo</button>
              <button onClick={() => setM({ ...MODELO_INICIAL })} className="text-sm text-muted-foreground">Restaurar padrão</button>
              {salvo && <span className="text-sm text-primary-foreground">{salvo}</span>}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">Mês de referência<input type="month" value={referencia} onChange={(e) => e.target.value && setReferencia(e.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
              <label className="text-sm font-medium">Data da emissão<input type="date" value={emissao} onChange={(e) => e.target.value && setEmissao(e.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
            </div>
            <div id="recibo-print" className="mt-4 rounded-xl border border-foreground/30 bg-document p-8 text-[15px] leading-relaxed text-document-foreground">
              <div className="flex items-center justify-between gap-4 border-b border-black/20 pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  {empresa?.logoUrl && <img src={empresa.logoUrl} alt="" className="h-14 w-14 shrink-0 object-contain" />}
                  <div className="min-w-0">
                    <p className="truncate font-bold">{nomeEmpresa}</p>
                    {empresa?.cnpj && <p className="text-xs text-document-foreground/60">CNPJ {empresa.cnpj}</p>}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border-2 border-black px-3 py-1 text-lg font-bold">{brl(pagamento.valor)}</span>
              </div>
              <h3 className="mt-5 text-center text-lg font-bold tracking-wide">RECIBO DE PAGAMENTO</h3>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-black/5 p-3 text-xs">
                <div><p className="text-document-foreground/60">Mês de referência</p><p className="font-semibold capitalize">{mesReferenciaExtenso(referencia)}</p></div>
                <div><p className="text-document-foreground/60">Data do pagamento</p><p className="font-semibold">{dataBR(pagamento.data)}</p></div>
                <div><p className="text-document-foreground/60">Data da emissão</p><p className="font-semibold">{dataBR(emissao)}</p></div>
              </div>
              <div className="mt-4 space-y-2">{corpo.split("\n").filter(Boolean).map((l, i) => <p key={i}><Negrito texto={l} /></p>)}</div>
              <p className="mt-6 text-right">{m.cidade}, {dataExtenso(emissao)}</p>
              <div className="relative mx-auto mt-14 w-2/3 border-t border-black/40 pt-2 text-center font-bold">
                {carimbo !== "nenhum" && (
                  <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 -rotate-6 flex-col items-center rounded-xl border-[3px] border-stamp px-4 py-1.5 text-stamp opacity-85" data-testid="carimbo">
                    {carimbo === "logo" && empresa?.logoUrl ? <img src={empresa.logoUrl} alt="Carimbo" className="h-10 object-contain" style={{ filter: "grayscale(1) sepia(1) hue-rotate(185deg) saturate(6) brightness(0.7)" }} /> : <span className="text-sm font-extrabold uppercase tracking-wider">{nomeEmpresa}</span>}
                    <span className="text-[10px] font-semibold uppercase">Recebido · {dataBR(pagamento.data)}</span>
                  </div>
                )}
                {m.assinatura}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={enviar} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground"><Send className="h-4 w-4" /> Enviar ao responsável</button>
              <button onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 rounded-full border py-3 font-semibold"><Printer className="h-4 w-4" /> Imprimir / Salvar PDF</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const nomeMesCarteira = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(" de ", "/");
