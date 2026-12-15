import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Campo, btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { brl, dataBR, hojeISO, parseValor } from "@/lib/cobranca";
import { mesReferenciaExtenso } from "@/lib/recibo";
import { categoriasDisponiveis, despesasDoMes, mesVizinho, resumoDoMes, totalPorCategoria, validarDespesa, type Despesa } from "@/lib/despesas";

export const Route = createFileRoute("/cobrancas/despesas")({
  validateSearch: (s: Record<string, unknown>): { mes?: string } => {
    const mes = s["mes"];
    return typeof mes === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? { mes } : {};
  },
  head: () => cabeca("Despesas"),
  component: Pagina,
});

function Pagina() {
  return (
    <PaginaInterna titulo="Despesas" trilha={[{ label: "Cobranças" }, { label: "Despesas" }]}>
      {(userId) => <Despesas userId={userId} />}
    </PaginaInterna>
  );
}

const OUTRA = "__outra__";
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function Despesas({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const navigate = Route.useNavigate();
  const mes = Route.useSearch().mes ?? hojeISO().slice(0, 7);
  const irPara = (m: string) => navigate({ to: ".", search: { mes: m } });

  const { data: despesas, error: erroDespesas } = useQuery({
    queryKey: ["despesas", userId],
    queryFn: async (): Promise<Despesa[]> => {
      const { data, error } = await supabase.from("despesas").select("id, data, categoria, descricao, valor").order("data", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const { data: recebidos, error: erroRecebidos } = useQuery({
    queryKey: ["despesas-recebidos", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("pagamentos").select("valor, data, status").eq("status", "pago");
      if (error) throw error;
      return data;
    },
  });

  const [editando, setEditando] = useState<Despesa | null>(null);
  const [aberto, setAberto] = useState(false);

  if (erroDespesas || erroRecebidos) return <p role="alert" className="rounded-3xl border bg-card p-6 text-sm text-destructive">Não foi possível carregar as despesas. Atualize a página para tentar de novo.</p>;
  if (!despesas || !recebidos) return null;

  const resumo = resumoDoMes(recebidos, despesas, mes);
  const doMes = despesasDoMes(despesas, mes);
  const porTipo = totalPorCategoria(despesas, mes);
  const categorias = categoriasDisponiveis(despesas.map((d) => d.categoria));
  const recarregar = () => qc.invalidateQueries({ queryKey: ["despesas", userId] });

  const excluir = async (d: Despesa) => {
    if (!window.confirm(`Excluir a despesa "${d.categoria}" de ${brl(Number(d.valor))}?`)) return;
    const { error } = await supabase.from("despesas").delete().eq("id", d.id);
    if (error) { toast.error("Não foi possível excluir a despesa."); return; }
    toast.success("Despesa excluída.");
    recarregar();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" aria-label="Mês anterior" onClick={() => irPara(mesVizinho(mes, -1))} className="shrink-0 rounded-full border bg-card p-2 text-foreground hover:bg-accent"><ChevronLeft className="h-4 w-4" /></button>
          <label className="min-w-0">
            <span className="sr-only">Mês</span>
            <input type="month" value={mes} onChange={(e) => e.target.value && irPara(e.target.value)} className="w-full rounded-xl border bg-card px-3 py-2 text-sm font-semibold text-foreground outline-hidden focus:ring-2 focus:ring-primary" />
          </label>
          <button type="button" aria-label="Próximo mês" onClick={() => irPara(mesVizinho(mes, 1))} className="shrink-0 rounded-full border bg-card p-2 text-foreground hover:bg-accent"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <button type="button" onClick={() => { setEditando(null); setAberto(true); }} className={`${btnPrimario} shrink-0 gap-2`}><Plus className="h-4 w-4" />Nova despesa</button>
      </div>

      <section aria-label="Saldo do mês" className="grid gap-4 sm:grid-cols-3">
        <Cartao rotulo="Total recebido" valor={resumo.recebido} cor="text-primary-foreground" />
        <Cartao rotulo="Total de despesas" valor={resumo.despesas} cor="text-destructive" />
        <Cartao rotulo="Saldo líquido" valor={resumo.saldo} cor={resumo.saldo < 0 ? "text-destructive" : "text-foreground"} destaque nota="Recebido − Despesas" />
      </section>

      {aberto && (
        <FormDespesa key={editando?.id ?? "nova"} inicial={editando} mes={mes} categorias={categorias}
          onFechar={() => { setAberto(false); setEditando(null); }}
          onSalvo={() => { setAberto(false); setEditando(null); recarregar(); }} />
      )}

      <div className="rounded-3xl border bg-card p-6">
        <h2 className="text-base font-bold text-foreground">Despesas de {maiuscula(mesReferenciaExtenso(mes))}</h2>
        {doMes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma despesa lançada neste mês. Use "Nova despesa" para registrar aluguel, internet, lanches, material escolar e outras saídas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="mt-3 w-full min-w-[36rem] text-sm">
              <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2 font-semibold">Data</th><th className="py-2 font-semibold">Tipo</th><th className="py-2 font-semibold">Descrição</th><th className="py-2 text-right font-semibold">Valor</th><th /></tr></thead>
              <tbody>
                {doMes.map((d) => (
                  <tr key={d.id} className="border-b align-top text-muted-foreground last:border-0">
                    <td className="py-3">{dataBR(d.data)}</td>
                    <td className="py-3 font-medium text-foreground">{d.categoria}</td>
                    <td className="py-3">{d.descricao || "—"}</td>
                    <td className="py-3 text-right font-semibold text-destructive">{brl(Number(d.valor))}</td>
                    <td className="py-3 text-right">
                      <span className="inline-flex gap-3">
                        <button type="button" onClick={() => { setEditando(d); setAberto(true); }} className="inline-flex items-center gap-1 text-primary-foreground"><Pencil className="h-3.5 w-3.5" />Editar</button>
                        <button type="button" onClick={() => excluir(d)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {porTipo.length > 0 && (
        <div className="rounded-3xl border bg-card p-6">
          <h2 className="text-base font-bold text-foreground">Para onde foi o dinheiro</h2>
          <ul className="mt-3 space-y-3">
            {porTipo.map((t) => (
              <li key={t.categoria}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium text-foreground">{t.categoria}</span>
                  <span className="shrink-0 text-muted-foreground">{brl(t.total)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-destructive/70" style={{ width: `${Math.max(2, (t.total / resumo.despesas) * 100)}%` }} /></div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Cartao({ rotulo, valor, cor, destaque = false, nota }: { rotulo: string; valor: number; cor: string; destaque?: boolean; nota?: string }) {
  return (
    <div className={`rounded-3xl border p-5 ${destaque ? "border-primary bg-primary/5" : "bg-card"}`}>
      <p className="text-sm font-semibold text-muted-foreground">{rotulo}</p>
      <p className={`mt-1 text-2xl font-bold tracking-tight ${cor}`}>{brl(valor)}</p>
      {nota && <p className="mt-1 text-xs text-muted-foreground">{nota}</p>}
    </div>
  );
}

function FormDespesa({ inicial, mes, categorias, onFechar, onSalvo }: { inicial: Despesa | null; mes: string; categorias: string[]; onFechar: () => void; onSalvo: () => void }) {
  const hoje = hojeISO();
  const [categoria, setCategoria] = useState(inicial?.categoria ?? "");
  const [outra, setOutra] = useState("");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [valor, setValor] = useState(inicial ? Number(inicial.valor).toFixed(2).replace(".", ",") : "");
  const [data, setData] = useState(inicial?.data ?? (hoje.startsWith(mes) ? hoje : `${mes}-01`));
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const reg = { categoria: (categoria === OUTRA ? outra : categoria).trim(), descricao: descricao.trim(), valor: parseValor(valor), data };
    const problemas = validarDespesa(reg);
    setErros(problemas);
    if (problemas.length) return;
    setSalvando(true);
    const { error } = inicial ? await supabase.from("despesas").update(reg).eq("id", inicial.id) : await supabase.from("despesas").insert(reg);
    setSalvando(false);
    if (error) { toast.error("Não foi possível salvar a despesa. Tente de novo."); return; }
    toast.success(inicial ? "Despesa atualizada." : "Despesa registrada.");
    onSalvo();
  };

  return (
    <form onSubmit={salvar} className="rounded-3xl border border-primary bg-card p-6">
      <h2 className="text-base font-bold text-foreground">{inicial ? "Editar despesa" : "Nova despesa"}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-foreground">
          Tipo da despesa
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={inputCls}>
            <option value="">Escolha…</option>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
            <option value={OUTRA}>+ Outra despesa…</option>
          </select>
        </label>
        {categoria === OUTRA && <Campo label="Nome da nova despesa" value={outra} onChange={(e) => setOutra(e.target.value)} placeholder="Ex.: Marketing" maxLength={60} autoFocus />}
        <Campo label="Valor (R$)" value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="0,00" />
        <Campo label="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        <Campo label="Descrição (opcional)" wrap="sm:col-span-2" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: conta de dezembro" maxLength={200} />
      </div>
      {erros.length > 0 && <ul role="alert" className="mt-4 space-y-1 text-sm text-destructive">{erros.map((x) => <li key={x}>{x}</li>)}</ul>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={salvando} className={btnPrimario}>{salvando ? "Salvando…" : "Salvar despesa"}</button>
        <button type="button" onClick={onFechar} className={btnNeutro}>Cancelar</button>
      </div>
    </form>
  );
}
