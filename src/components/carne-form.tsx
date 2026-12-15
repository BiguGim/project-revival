import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { btnNeutro, btnPrimario, inputCls, Escolha } from "@/components/campos";
import { AVANCADO_VAZIO, AvancadoCampos, ReguaCampo, Resumo, paraAvancado } from "@/components/avancado-campos";
import { MAX_CLIENTES, brl, dataBR, parcelasCarne, parseValor, type ClienteCobranca } from "@/lib/cobranca";
import { q } from "@/lib/consultas";

const MODOS = [{ id: "fixo" as const, label: "Valor de cada parcela" }, { id: "total" as const, label: "Valor total dividido" }];

export function CarneForm({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: cadastrados = [] } = useQuery(q.clientes(userId));
  const { data: servicos = [] } = useQuery(q.servicos(userId));
  const [referencia, setReferencia] = useState("");
  const [clientes, setClientes] = useState<ClienteCobranca[]>([]);
  const [servico, setServico] = useState("");
  const [valor, setValor] = useState("");
  const [primeiro, setPrimeiro] = useState("");
  const [qtd, setQtd] = useState(1);
  const [modo, setModo] = useState<"fixo" | "total">("total");
  const [regua, setRegua] = useState("PADRÃO");
  const [av, setAv] = useState(AVANCADO_VAZIO);
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);

  const v = parseValor(valor);
  const parcelas = primeiro && v > 0 ? parcelasCarne(modo, v, qtd, primeiro) : [];
  const total = parcelas.reduce((s, p) => s + p.valor, 0);
  const disponiveis = cadastrados.filter((c) => !clientes.some((x) => x.id === c.id));

  const escolherServico = (id: string) => {
    setServico(id);
    const s = servicos.find((x) => x.id === id);
    if (s && Number(s.valor) > 0) setValor(Number(s.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const es: string[] = [];
    if (!clientes.length) es.push("Escolha pelo menos um cliente.");
    if (!servico) es.push("Escolha o serviço.");
    if (v <= 0) es.push("Informe o valor.");
    if (!primeiro) es.push("Informe a data do primeiro vencimento.");
    setErros(es);
    if (es.length) return;
    setSalvando(true);
    const s = servicos.find((x) => x.id === servico);
    const { error } = await supabase.from("carnes").insert({
      referencia, clientes, itens: [{ descricao: s?.nome ?? "", valor: v }], primeiro_vencimento: primeiro,
      parcelas: qtd, modo, valor_total: Math.round(total * 100) / 100, regua, avancado: paraAvancado(av),
    });
    setSalvando(false);
    if (error) return setErros(["Não foi possível salvar o carnê. Tente de novo."]);
    await qc.invalidateQueries({ queryKey: ["carnes"] });
    navigate({ to: "/cobrancas/carnes" });
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <form onSubmit={salvar} className="divide-y rounded-3xl border bg-card px-6">
        <section className="py-6">
          <label className="block text-sm font-semibold text-foreground">Código de referência
            <input placeholder="Contrato, produto etc." value={referencia} onChange={(e) => setReferencia(e.target.value)} className={`${inputCls} sm:max-w-sm`} />
          </label>
        </section>
        <section className="py-6">
          <label className="block text-sm font-semibold text-foreground">Clientes <span className="text-destructive">*</span>
            <select value="" disabled={clientes.length >= MAX_CLIENTES} onChange={(e) => { const c = cadastrados.find((x) => x.id === e.target.value); if (c) setClientes((cs) => [...cs, { id: c.id, nome: c.nome }]); }} className={`${inputCls} sm:max-w-sm`}>
              <option value="">Selecione um cliente</option>
              {disponiveis.map((c) => (<option key={c.id} value={c.id}>{c.nome}</option>))}
            </select>
          </label>
          {clientes.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">{clientes.map((c) => (
              <li key={c.id} className="inline-flex items-center gap-1 rounded-full bg-accent py-1 pl-3 pr-1 text-sm">{c.nome}
                <button type="button" aria-label={`Remover ${c.nome}`} onClick={() => setClientes((cs) => cs.filter((x) => x.id !== c.id))} className="rounded-full p-1 hover:bg-background"><X className="h-3.5 w-3.5" /></button></li>))}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted-foreground">*Você pode escolher até {MAX_CLIENTES} clientes a cada cobrança.</p>
          {cadastrados.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Você ainda não tem clientes. <Link to="/cadastros/clientes/novo" className="font-medium text-primary-foreground underline">Cadastre o primeiro</Link>.</p>}
        </section>
        <section className="grid gap-4 py-6 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <label className="block text-sm font-semibold text-foreground">Serviço <span className="text-destructive">*</span>
            <select value={servico} onChange={(e) => escolherServico(e.target.value)} className={inputCls}>
              <option value="">Selecione o serviço</option>
              {servicos.filter((s) => s.disponivel).map((s) => (<option key={s.id} value={s.id}>{s.nome}</option>))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-foreground">Valor (R$)
            <input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} className={inputCls} />
          </label>
          {servicos.length === 0 && <p className="text-sm text-muted-foreground sm:col-span-2">Nenhum serviço cadastrado. <Link to="/cadastros/servicos/novo" className="font-medium text-primary-foreground underline">Cadastre um serviço</Link>.</p>}
        </section>
        <section className="grid gap-4 py-6 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-foreground">Data do primeiro vencimento
            <input type="date" value={primeiro} onChange={(e) => setPrimeiro(e.target.value)} className={inputCls} />
          </label>
          <label className="block text-sm font-semibold text-foreground">Quantidade de parcelas
            <select value={qtd} onChange={(e) => setQtd(Number(e.target.value))} className={inputCls}>
              {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => (<option key={n} value={n}>{n}x</option>))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <p className="text-sm font-semibold text-foreground">O valor informado é</p>
            <Escolha rotulo="Forma de cálculo" valor={modo} opcoes={MODOS} onChange={setModo} />
          </div>
        </section>
        <ReguaCampo valor={regua} onChange={setRegua} />
        <AvancadoCampos valor={av} onChange={setAv} rotuloDesconto="dias antes de cada vencimento." />
        <div className="flex flex-wrap items-center justify-end gap-3 py-6">
          {erros.length > 0 && <ul role="alert" className="mr-auto space-y-0.5 text-sm text-destructive">{erros.map((x) => (<li key={x}>{x}</li>))}</ul>}
          <Link to="/cobrancas/carnes" className={btnNeutro}>Cancelar</Link>
          <button type="submit" disabled={salvando} className={btnPrimario}>Criar carnê</button>
        </div>
      </form>
      <aside className="overflow-hidden rounded-3xl border bg-card">
        <div className="p-6">
          <h2 className="text-base font-bold text-foreground">Resumo do carnê</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <Resumo rotulo="Serviço" valor={servicos.find((s) => s.id === servico)?.nome ?? ""} />
            <Resumo rotulo="Parcelas" valor={`${qtd}x`} />
            <Resumo rotulo="Régua" valor={regua} />
          </dl>
          {parcelas.length > 0 && (
            <table className="mt-4 w-full text-sm">
              <thead><tr className="border-b text-left text-primary-foreground"><th className="py-1.5">Vencimento</th><th className="py-1.5 text-right">Valor</th></tr></thead>
              <tbody>{parcelas.map((p) => (<tr key={p.numero} className="text-muted-foreground"><td className="py-1">{p.numero}ª · {dataBR(p.vencimento)}</td><td className="py-1 text-right">{brl(p.valor)}</td></tr>))}</tbody>
            </table>
          )}
        </div>
        <div className="bg-accent p-6">
          <p className="text-sm text-muted-foreground">Valor total</p>
          <p className="mt-1 text-lg font-bold text-foreground" data-testid="total-carne">{brl(total)}</p>
        </div>
      </aside>
    </div>
  );
}
