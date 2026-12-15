import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { AVANCADO_VAZIO, AvancadoCampos, Resumo, paraAvancado } from "@/components/avancado-campos";
import { brl, dataBR, parseValor } from "@/lib/cobranca";
import { adicionarAnoSeguinte, adicionarProximoMes, alternarMes, mesesAteDezembroSeguinte, nomeMes, proximosMeses, vencimentoPadrao, type Mensalidade, type MesCobrado } from "@/lib/mensalidade";
import { q } from "@/lib/consultas";

export function MensalidadeForm({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: clientes = [] } = useQuery(q.clientes(userId));
  const { data: servicos = [] } = useQuery(q.servicos(userId));
  const [clienteId, setClienteId] = useState("");
  const [servicoId, setServicoId] = useState("");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("10");
  const [meses, setMeses] = useState<MesCobrado[]>([]);
  const [referencia, setReferencia] = useState("");
  const [av, setAv] = useState(AVANCADO_VAZIO);
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [mesesExtras, setMesesExtras] = useState(0);
  const inicio = new Date().toLocaleDateString("sv-SE").slice(0, 7);
  const mesesIniciais = mesesAteDezembroSeguinte(inicio);
  const proximos = proximosMeses(inicio, mesesIniciais.length + mesesExtras);
  const v = parseValor(valor);
  const servico = servicos.find((s) => s.id === servicoId);
  const cliente = clientes.find((c) => c.id === clienteId);

  const escolherServico = (id: string) => {
    setServicoId(id);
    const s = servicos.find((x) => x.id === id);
    if (s && Number(s.valor) > 0) setValor(Number(s.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
  };
  const mudarDia = (d: string) => { setDia(d); setMeses((ms) => ms.map((m) => ({ ...m, vencimento: vencimentoPadrao(m.mes, Number(d) || 10) }))); };
  const incluirProximo = () => {
    const novos = adicionarProximoMes(meses, inicio, Number(dia) || 10);
    const incluido = novos.find((m) => !meses.some((x) => x.mes === m.mes));
    if (incluido && !proximos.includes(incluido.mes)) setMesesExtras((n) => n + 1);
    setMeses(novos);
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const es: string[] = [];
    if (!clienteId) es.push("Escolha o cliente.");
    if (!servicoId) es.push("Escolha o plano ou serviço.");
    if (v <= 0) es.push("Informe o valor da mensalidade.");
    if (!meses.length) es.push("Marque pelo menos um mês.");
    setErros(es);
    if (es.length || !servico) return;
    setSalvando(true);
    const mensalidade: Mensalidade = { servico_id: servico.id, servico: servico.nome, valor: v, meses, referencia, avancado: paraAvancado(av) };
    const { error } = await supabase.from("clientes").update({ mensalidade }).eq("id", clienteId);
    setSalvando(false);
    if (error) return setErros(["Não foi possível salvar a mensalidade. Tente de novo."]);
    await qc.invalidateQueries({ queryKey: ["clientes"] });
    navigate({ to: "/cobrancas/mensalidades" });
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <form onSubmit={salvar} className="divide-y rounded-3xl border bg-card px-6">
        <section className="py-6">
          <label className="block text-sm font-semibold text-foreground">Cliente da mensalidade <span className="text-destructive">*</span>
            <select value={clienteId} onChange={(e) => setClienteId(e.target.value)} className={`${inputCls} sm:max-w-sm`}>
              <option value="">Selecione um cliente</option>
              {clientes.map((c) => (<option key={c.id} value={c.id}>{c.nome}{c.mensalidade ? " (já tem mensalidade)" : ""}</option>))}
            </select>
          </label>
          {cliente?.mensalidade && <p className="mt-2 text-xs text-muted-foreground">Salvar vai substituir a mensalidade atual deste cliente.</p>}
          {clientes.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Você ainda não tem clientes. <Link to="/cadastros/clientes/novo" className="font-medium text-primary-foreground underline">Cadastre o primeiro</Link>.</p>}
        </section>
        <section className="grid gap-4 py-6 sm:grid-cols-[minmax(0,1fr)_9rem_8rem]">
          <label className="block text-sm font-semibold text-foreground">Plano ou serviço <span className="text-destructive">*</span>
            <select value={servicoId} onChange={(e) => escolherServico(e.target.value)} className={inputCls}>
              <option value="">Selecione</option>
              {servicos.filter((s) => s.disponivel).map((s) => (<option key={s.id} value={s.id}>{s.nome}</option>))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-foreground">Valor mensal (R$)
            <input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} className={inputCls} /></label>
          <label className="block text-sm font-semibold text-foreground">Dia do vencimento
            <input inputMode="numeric" value={dia} onChange={(e) => mudarDia(e.target.value)} className={inputCls} /></label>
        </section>
        <section className="py-6">
          <h2 className="text-sm font-semibold text-foreground">Meses cobrados</h2>
          <p className="text-xs text-muted-foreground">Toque nos meses para marcar; você pode ajustar cada vencimento.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setMeses((ms) => adicionarAnoSeguinte(ms, inicio, Number(dia) || 10))} className="rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/10">Adicionar todos os meses de {Number(inicio.slice(0, 4)) + 1}</button>
            <button type="button" onClick={incluirProximo} className="rounded-full bg-muted px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted/70">+ Adicionar mais um mês</button>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">{proximos.map((mes) => {
            const marcado = meses.find((m) => m.mes === mes);
            return (
              <li key={mes} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border px-3 py-2 ${marcado ? "border-primary bg-primary/5" : ""}`}>
                <button type="button" aria-pressed={!!marcado} onClick={() => setMeses((ms) => alternarMes(ms, mes, Number(dia) || 10))} className="min-w-0 truncate text-left text-sm font-medium text-foreground">{marcado ? "✓ " : ""}{nomeMes(mes)}</button>
                {marcado && <input type="date" aria-label={`Vencimento de ${nomeMes(mes)}`} value={marcado.vencimento} onChange={(e) => setMeses((ms) => ms.map((m) => (m.mes === mes ? { ...m, vencimento: e.target.value } : m)))} className="rounded-lg border bg-background px-2 py-1 text-xs" />}
              </li>);
          })}</ul>
        </section>
        <AvancadoCampos valor={av} onChange={setAv} rotuloDesconto="dias antes do vencimento (pontualidade)." extra={
          <label className="block text-sm font-semibold text-foreground">Referência da cobrança
            <input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Contrato, turma etc." className={`${inputCls} sm:max-w-sm`} /></label>
        } />
        <div className="flex flex-wrap items-center justify-end gap-3 py-6">
          {erros.length > 0 && <ul role="alert" className="mr-auto space-y-0.5 text-sm text-destructive">{erros.map((x) => (<li key={x}>{x}</li>))}</ul>}
          <Link to="/cobrancas/mensalidades" className={btnNeutro}>Cancelar</Link>
          <button type="submit" disabled={salvando} className={btnPrimario}>Salvar mensalidade</button>
        </div>
      </form>
      <aside className="overflow-hidden rounded-3xl border bg-card">
        <div className="p-6">
          <h2 className="text-base font-bold text-foreground">Resumo do contrato</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <Resumo rotulo="Cliente" valor={cliente?.nome ?? ""} />
            <Resumo rotulo="Plano/Serviço" valor={servico?.nome ?? ""} />
            <Resumo rotulo="Meses" valor={meses.length} />
            {meses.length > 0 && <Resumo rotulo="Vencimentos" valor={`${dataBR(meses[0]?.vencimento ?? "")} a ${dataBR(meses[meses.length - 1]?.vencimento ?? "")}`} />}
          </dl>
        </div>
        <div className="bg-accent p-6">
          <p className="text-sm text-muted-foreground">Valor mensal</p>
          <p className="mt-1 text-lg font-bold text-foreground">{brl(v)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Total do período: {brl(v * meses.length)}</p>
        </div>
      </aside>
    </div>
  );
}
