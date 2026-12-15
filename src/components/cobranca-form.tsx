import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Barcode, ChevronDown, ChevronUp, CreditCard, QrCode, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { btnContorno, btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { MAX_CLIENTES, METODOS, labelMetodo, parseValor, totalCobranca, validarCobranca, type Avancado, type ClienteCobranca, type Metodo } from "@/lib/cobranca";

const ICONES: Record<Metodo, typeof QrCode> = { cartao: CreditCard, boleto: Barcode, pix: QrCode };
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => d.split("-").reverse().join("/");
const mini = "rounded-lg border bg-background px-2 py-1.5 text-sm outline-hidden focus:ring-2 focus:ring-primary";
type Linha = { descricao: string; valor: string };

export function CobrancaForm({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: cadastrados = [] } = useQuery({
    queryKey: ["clientes", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const { data: servicos = [] } = useQuery({
    queryKey: ["servicos", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("servicos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [clientes, setClientes] = useState<ClienteCobranca[]>([]);
  const [linhas, setLinhas] = useState<Linha[]>([{ descricao: "", valor: "" }]);
  const [metodos, setMetodos] = useState<Metodo[]>([]);
  const [vencimento, setVencimento] = useState("");
  const [regua, setRegua] = useState("PADRÃO");
  const [aberto, setAberto] = useState(false);
  const [multa, setMulta] = useState({ ativo: false, tipo: "%" as "%" | "R$", valor: "" });
  const [juros, setJuros] = useState({ ativo: false, periodo: "mes" as "mes" | "dia", valor: "" });
  const [desconto, setDesconto] = useState({ ativo: false, tipo: "%" as "%" | "R$", valor: "", dias: "" });
  const [aviso, setAviso] = useState({ ativo: false, texto: "" });
  const [tentou, setTentou] = useState(false);
  const [falha, setFalha] = useState("");
  const [salvando, setSalvando] = useState(false);

  const itens = linhas.map((l) => ({ descricao: l.descricao.trim(), valor: parseValor(l.valor) }));
  const total = totalCobranca(itens);
  const erros = tentou ? [...validarCobranca({ clientes, itens, metodos, vencimento }), ...(falha ? [falha] : [])] : [];
  const disponiveis = cadastrados.filter((c) => !clientes.some((x) => x.id === c.id));
  const mudarLinha = (i: number, parte: Partial<Linha>) => setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, ...parte } : l)));
  const descrever = (i: number, texto: string) => {
    const s = servicos.find((x) => x.disponivel && x.nome.toLowerCase() === texto.trim().toLowerCase());
    mudarLinha(i, s ? { descricao: texto, valor: Number(s.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) } : { descricao: texto });
  };
  const alternar = (m: Metodo) => setMetodos((ms) => (ms.includes(m) ? ms.filter((x) => x !== m) : [...ms, m]));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const validos = itens.filter((i) => i.descricao && i.valor > 0);
    const achados = validarCobranca({ clientes, itens, metodos, vencimento });
    setTentou(true); setFalha("");
    if (achados.length) return;
    setSalvando(true);
    const avancado: Avancado = {
      multa: { ativo: multa.ativo, tipo: multa.tipo, valor: parseValor(multa.valor) },
      juros: { ativo: juros.ativo, periodo: juros.periodo, valor: parseValor(juros.valor) },
      desconto: { ativo: desconto.ativo, tipo: desconto.tipo, valor: parseValor(desconto.valor), dias: Math.trunc(parseValor(desconto.dias)) },
      aviso: { ativo: aviso.ativo, texto: aviso.texto },
    };
    const { error } = await supabase.from("cobrancas").insert({ clientes, itens: validos, valor: totalCobranca(validos), metodos, vencimento, regua, avancado });
    setSalvando(false);
    if (error) return setFalha("Não foi possível salvar a cobrança. Tente de novo.");
    await qc.invalidateQueries({ queryKey: ["cobrancas"] });
    navigate({ to: "/cobrancas/avulsas" });
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <form onSubmit={salvar} className="divide-y rounded-3xl border bg-card px-6">
        <section className="py-6">
          <label className="block text-sm font-semibold text-foreground">
            Clientes da cobrança <span className="text-destructive">*</span>
            <select
              value=""
              disabled={clientes.length >= MAX_CLIENTES}
              onChange={(e) => { const c = cadastrados.find((x) => x.id === e.target.value); if (c) setClientes((cs) => [...cs, { id: c.id, nome: c.nome }]); }}
              className={`${inputCls} sm:max-w-sm`}
            >
              <option value="">Selecione um cliente</option>
              {disponiveis.map((c) => (<option key={c.id} value={c.id}>{c.nome}</option>))}
            </select>
          </label>
          {clientes.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {clientes.map((c) => (
                <li key={c.id} className="inline-flex items-center gap-1 rounded-full bg-accent py-1 pl-3 pr-1 text-sm text-foreground">
                  {c.nome}
                  <button type="button" aria-label={`Remover ${c.nome}`} onClick={() => setClientes((cs) => cs.filter((x) => x.id !== c.id))} className="rounded-full p-1 hover:bg-background"><X className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted-foreground">*Você pode escolher até {MAX_CLIENTES} clientes a cada cobrança.</p>
          {cadastrados.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Você ainda não tem clientes. <Link to="/cadastros/clientes/novo" className="font-medium text-primary-foreground underline">Cadastre o primeiro</Link>.</p>}
        </section>

        <section className="py-6">
          <datalist id="servicos-cadastrados">{servicos.filter((s) => s.disponivel).map((s) => (<option key={s.id} value={s.nome} />))}</datalist>
          <div className="space-y-3">
            {linhas.map((l, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-end gap-3">
                <label className="block text-sm font-semibold text-foreground">
                  {i === 0 ? "Produto/Serviço" : <span className="sr-only">Produto/Serviço {i + 1}</span>}
                  <input list="servicos-cadastrados" placeholder="Descreva o que está cobrando" value={l.descricao} onChange={(e) => descrever(i, e.target.value)} className={inputCls} />
                </label>
                <label className="block text-sm font-semibold text-foreground">
                  {i === 0 ? "R$" : <span className="sr-only">Valor {i + 1}</span>}
                  <input inputMode="decimal" placeholder="0,00" value={l.valor} onChange={(e) => mudarLinha(i, { valor: e.target.value })} className={inputCls} />
                </label>
                <button type="button" disabled={linhas.length === 1} onClick={() => setLinhas((ls) => ls.filter((_, j) => j !== i))} className="mb-2.5 inline-flex items-center gap-1 text-sm text-destructive disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" />excluir</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setLinhas((ls) => [...ls, { descricao: "", valor: "" }])} className={`${btnContorno} mt-4 px-4 py-1.5`}>adicionar outro</button>
        </section>

        <section className="py-6">
          <h2 className="text-sm font-semibold text-foreground">Método de cobrança</h2>
          <p className="text-xs text-muted-foreground">Selecione um ou mais métodos de cobrança</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {METODOS.map((m) => {
              const Icone = ICONES[m.id]; const sel = metodos.includes(m.id);
              return (
                <button key={m.id} type="button" aria-pressed={sel} onClick={() => alternar(m.id)} className={`relative flex flex-col items-center gap-2 rounded-2xl border-2 px-3 py-5 text-sm font-bold transition-colors ${sel ? "border-primary bg-primary/10 text-primary-foreground" : "border-transparent bg-accent text-foreground"}`}>
                  <span className={`absolute right-3 top-3 h-4 w-4 rounded-full border-2 ${sel ? "border-primary bg-primary" : "border-muted-foreground/40 bg-card"}`} />
                  <Icone className="h-8 w-8" strokeWidth={1.6} />
                  {m.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="py-6">
          <label className="block text-sm font-semibold text-foreground">
            Qual a data de vencimento?
            <input type="date" value={vencimento} onChange={(e) => setVencimento(e.target.value)} className={`${inputCls} max-w-48`} />
          </label>
          {tentou && !vencimento && <p className="mt-1 text-xs font-semibold text-destructive">Campo obrigatório.</p>}
        </section>

        <section className="py-6">
          <label className="block text-sm font-semibold text-foreground">
            Adicionar régua de cobrança
            <select value={regua} onChange={(e) => setRegua(e.target.value)} className={`${inputCls} sm:max-w-sm`}><option>PADRÃO</option></select>
          </label>
        </section>

        <section className="py-6">
          <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="flex items-center gap-2 text-lg font-semibold text-foreground">
            Configurações Avançadas {aberto ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
          <p className="text-xs text-muted-foreground">Juros, multas e descontos, faça tudo isso nas configurações avançadas</p>
          {aberto && (
            <div className="mt-5 space-y-6">
              <div>
                <h3 className="text-base font-bold text-foreground">Multas e juros</h3>
                <Linha rotulo="Habilitar multa" ativo={multa.ativo} onAtivo={(v) => setMulta({ ...multa, ativo: v })}>
                  Cobrar multa de
                  <select aria-label="Tipo da multa" value={multa.tipo} onChange={(e) => setMulta({ ...multa, tipo: e.target.value === "R$" ? "R$" : "%" })} className={mini}><option>%</option><option>R$</option></select>
                  <input aria-label="Valor da multa" inputMode="decimal" value={multa.valor} onChange={(e) => setMulta({ ...multa, valor: e.target.value })} className={`${mini} w-20`} />
                  após vencimento.
                </Linha>
                <Linha rotulo="Habilitar juros" ativo={juros.ativo} onAtivo={(v) => setJuros({ ...juros, ativo: v })}>
                  Cobrar juro de mora
                  <select aria-label="Período dos juros" value={juros.periodo} onChange={(e) => setJuros({ ...juros, periodo: e.target.value === "dia" ? "dia" : "mes" })} className={mini}><option value="mes">ao mês de</option><option value="dia">ao dia de</option></select>
                  <input aria-label="Valor dos juros" inputMode="decimal" value={juros.valor} onChange={(e) => setJuros({ ...juros, valor: e.target.value })} className={`${mini} w-20`} />
                  após vencimento.
                </Linha>
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Desconto</h3>
                <Linha rotulo="Habilitar desconto" ativo={desconto.ativo} onAtivo={(v) => setDesconto({ ...desconto, ativo: v })}>
                  Desconto de
                  <select aria-label="Tipo do desconto" value={desconto.tipo} onChange={(e) => setDesconto({ ...desconto, tipo: e.target.value === "R$" ? "R$" : "%" })} className={mini}><option>%</option><option>R$</option></select>
                  <input aria-label="Valor do desconto" inputMode="decimal" value={desconto.valor} onChange={(e) => setDesconto({ ...desconto, valor: e.target.value })} className={`${mini} w-20`} />
                  até
                  <input aria-label="Dias antes do vencimento" inputMode="numeric" value={desconto.dias} onChange={(e) => setDesconto({ ...desconto, dias: e.target.value })} className={`${mini} w-16`} />
                  dias antes do vencimento.
                </Linha>
                <p className="mt-3 text-xs text-muted-foreground"><strong>AVISOS:</strong> Informações de desconto, multas e juros, não terão validade neste campo.</p>
                <Linha rotulo="Habilitar aviso" ativo={aviso.ativo} onAtivo={(v) => setAviso({ ...aviso, ativo: v })}>
                  <textarea aria-label="Aviso" rows={2} placeholder="Exemplo: - Em caso de dúvidas entre em contato pela nossa Central de Atendimento" value={aviso.texto} onChange={(e) => setAviso({ ...aviso, texto: e.target.value })} className={`${mini} w-full`} />
                </Linha>
              </div>
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3 py-6">
          {erros.length > 0 && <ul role="alert" className="mr-auto space-y-0.5 text-sm text-destructive">{erros.map((x) => (<li key={x}>{x}</li>))}</ul>}
          <Link to="/cobrancas/avulsas" className={btnNeutro}>Cancelar</Link>
          <button type="submit" disabled={salvando} className={btnPrimario}>Adicionar Cobrança</button>
        </div>
      </form>

      <aside className="overflow-hidden rounded-3xl border bg-card">
        <div className="p-6">
          <h2 className="text-base font-bold text-foreground">Resumo da cobrança</h2>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2 font-semibold">Serviço</th><th className="py-2 text-right font-semibold">Valor</th></tr></thead>
            <tbody>{itens.filter((i) => i.descricao || i.valor > 0).map((i, n) => (<tr key={n} className="text-muted-foreground"><td className="py-1.5">{i.descricao || "—"}</td><td className="py-1.5 text-right">{brl(i.valor)}</td></tr>))}</tbody>
          </table>
          <dl className="mt-4 space-y-2 text-sm">
            <Resumo rotulo="Pagamento via" valor={metodos.map(labelMetodo).join(", ")} />
            <Resumo rotulo="Forma de pagamento" valor="Pagamento à vista" />
            <Resumo rotulo="Vencimento da cobrança" valor={vencimento ? dataBR(vencimento) : ""} />
            <Resumo rotulo="Régua de cobrança" valor={regua} />
          </dl>
        </div>
        <div className="bg-accent p-6">
          <p className="text-sm text-muted-foreground">Valor da cobrança</p>
          <p className="mt-1 text-lg font-bold text-foreground" data-testid="valor-cobranca">{brl(total)}</p>
        </div>
      </aside>
    </div>
  );
}

function Linha({ rotulo, ativo, onAtivo, children }: { rotulo: string; ativo: boolean; onAtivo: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border-l-2 border-primary bg-accent px-3 py-3 text-sm text-foreground">{children}</div>
      <label className="flex shrink-0 flex-col items-center gap-1 text-xs font-medium text-foreground">Habilitar?<Switch aria-label={rotulo} checked={ativo} onCheckedChange={onAtivo} /></label>
    </div>
  );
}

function Resumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (<div className="flex justify-between gap-3"><dt className="text-foreground">{rotulo}</dt><dd className="text-right text-muted-foreground">{valor}</dd></div>);
}
