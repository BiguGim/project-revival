import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Escolha, SIM_NAO, btnContorno, btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { ReguaCampo, Resumo } from "@/components/avancado-campos";
import { brl, dataBR, parseValor } from "@/lib/cobranca";
import { q } from "@/lib/consultas";

const TIPOS = [{ id: "avulsa" as const, label: "Cobrança avulsa" }, { id: "recorrente" as const, label: "Recorrente" }];
type Linha = { descricao: string; quantidade: string; valor: string };

export function LinkForm({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: servicos = [] } = useQuery(q.servicos(userId));
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<"avulsa" | "recorrente">("avulsa");
  const [linhas, setLinhas] = useState<Linha[]>([{ descricao: "", quantidade: "1", valor: "" }]);
  const [expira, setExpira] = useState<"sim" | "nao">("nao");
  const [validade, setValidade] = useState("");
  const [regua, setRegua] = useState("PADRÃO");
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);

  const itens = linhas.map((l) => ({ descricao: l.descricao.trim(), quantidade: Math.max(1, Math.trunc(parseValor(l.quantidade)) || 1), valor: parseValor(l.valor) }));
  const total = Math.round(itens.reduce((s, i) => s + i.quantidade * i.valor, 0) * 100) / 100;
  const mudar = (i: number, p: Partial<Linha>) => setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, ...p } : l)));
  const descrever = (i: number, texto: string) => {
    const s = servicos.find((x) => x.nome.toLowerCase() === texto.trim().toLowerCase());
    mudar(i, s ? { descricao: texto, valor: Number(s.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) } : { descricao: texto });
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const validos = itens.filter((i) => i.descricao && i.valor > 0);
    const es: string[] = [];
    if (!nome.trim()) es.push("Dê um nome ao link.");
    if (!validos.length) es.push("Inclua pelo menos um serviço com valor.");
    if (expira === "sim" && !validade) es.push("Informe até quando o link vale.");
    setErros(es);
    if (es.length) return;
    setSalvando(true);
    const { error } = await supabase.from("links_pagamento").insert({
      nome: nome.trim(), tipo, itens: validos, valor_total: total, expira: expira === "sim", validade: expira === "sim" ? validade : null, regua,
    });
    setSalvando(false);
    if (error) return setErros(["Não foi possível salvar o link. Tente de novo."]);
    await qc.invalidateQueries({ queryKey: ["links"] });
    navigate({ to: "/cobrancas/links" });
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <form onSubmit={salvar} className="divide-y rounded-3xl border bg-card px-6">
        <section className="py-6">
          <label className="block text-sm font-semibold text-foreground">Nome do link <span className="text-destructive">*</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Matrícula 2027" className={`${inputCls} sm:max-w-sm`} />
          </label>
          <p className="mt-5 text-sm font-semibold text-foreground">Tipo de cobrança</p>
          <Escolha rotulo="Tipo de cobrança" valor={tipo} opcoes={TIPOS} onChange={setTipo} />
        </section>
        <section className="py-6">
          <datalist id="servicos-link">{servicos.filter((s) => s.disponivel).map((s) => (<option key={s.id} value={s.nome} />))}</datalist>
          <div className="space-y-3">{linhas.map((l, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_4.5rem_7rem_auto] items-end gap-3">
              <label className="block text-sm font-semibold text-foreground">{i === 0 ? "Serviço" : <span className="sr-only">Serviço {i + 1}</span>}
                <input list="servicos-link" placeholder="O que está vendendo" value={l.descricao} onChange={(e) => descrever(i, e.target.value)} className={inputCls} /></label>
              <label className="block text-sm font-semibold text-foreground">{i === 0 ? "Qtd." : <span className="sr-only">Quantidade {i + 1}</span>}
                <input inputMode="numeric" value={l.quantidade} onChange={(e) => mudar(i, { quantidade: e.target.value })} className={inputCls} /></label>
              <label className="block text-sm font-semibold text-foreground">{i === 0 ? "R$" : <span className="sr-only">Valor {i + 1}</span>}
                <input inputMode="decimal" placeholder="0,00" value={l.valor} onChange={(e) => mudar(i, { valor: e.target.value })} className={inputCls} /></label>
              <button type="button" disabled={linhas.length === 1} onClick={() => setLinhas((ls) => ls.filter((_, j) => j !== i))} className="mb-2.5 inline-flex items-center gap-1 text-sm text-destructive disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" />excluir</button>
            </div>))}
          </div>
          <button type="button" onClick={() => setLinhas((ls) => [...ls, { descricao: "", quantidade: "1", valor: "" }])} className={`${btnContorno} mt-4 px-4 py-1.5`}>adicionar outro</button>
        </section>
        <section className="py-6">
          <p className="text-sm font-semibold text-foreground">O link expira?</p>
          <Escolha rotulo="O link expira?" valor={expira} opcoes={SIM_NAO} onChange={setExpira} />
          {expira === "sim" && (
            <label className="mt-4 block text-sm font-semibold text-foreground">Data limite
              <input type="date" value={validade} onChange={(e) => setValidade(e.target.value)} className={`${inputCls} max-w-48`} /></label>
          )}
        </section>
        <ReguaCampo valor={regua} onChange={setRegua} />
        <div className="flex flex-wrap items-center justify-end gap-3 py-6">
          {erros.length > 0 && <ul role="alert" className="mr-auto space-y-0.5 text-sm text-destructive">{erros.map((x) => (<li key={x}>{x}</li>))}</ul>}
          <Link to="/cobrancas/links" className={btnNeutro}>Cancelar</Link>
          <button type="submit" disabled={salvando} className={btnPrimario}>Criar link</button>
        </div>
      </form>
      <aside className="overflow-hidden rounded-3xl border bg-card">
        <div className="p-6">
          <h2 className="text-base font-bold text-foreground">Criando novo link de pagamento</h2>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2">Produto</th><th className="py-2 text-right">Valor</th></tr></thead>
            <tbody>{itens.filter((i) => i.descricao || i.valor > 0).map((i, n) => (<tr key={n} className="text-muted-foreground"><td className="py-1.5">{i.quantidade}× {i.descricao || "—"}</td><td className="py-1.5 text-right">{brl(i.quantidade * i.valor)}</td></tr>))}</tbody>
          </table>
          <dl className="mt-4 space-y-2 text-sm">
            <Resumo rotulo="Tipo" valor={TIPOS.find((t) => t.id === tipo)?.label} />
            <Resumo rotulo="Validade" valor={expira === "sim" ? (validade ? `até ${dataBR(validade)}` : "") : "Não expira"} />
            <Resumo rotulo="Régua" valor={regua} />
          </dl>
        </div>
        <div className="bg-accent p-6"><p className="text-sm text-muted-foreground">Valor do link</p><p className="mt-1 text-lg font-bold text-foreground">{brl(total)}</p></div>
      </aside>
    </div>
  );
}
