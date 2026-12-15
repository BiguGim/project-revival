import { Fragment } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PaginaInterna } from "@/components/pagina-interna";
import { cabeca } from "@/lib/cabeca";
import { brl, dataBR, hojeISO, labelMetodo, parcelasCarne, valorAtualizado, type Avancado, type ClienteCobranca, type ItemCobranca } from "@/lib/cobranca";
import type { Mensalidade } from "@/lib/mensalidade";
import { q } from "@/lib/consultas";
import { BotaoWhatsApp } from "@/components/botao-whatsapp";
import { clienteDoPagamento, linkCobranca } from "@/lib/whatsapp";
import { chaveMensalidade, chavePagamento } from "@/lib/envios";
import type { EnvioNovo } from "@/components/botao-whatsapp";
import { DeclaracaoAnual, RelatorioDesempenho, RelatorioFinanceiro } from "@/components/relatorios-alunos";

const ABAS = [
  { id: "extrato", label: "Extrato financeiro" },
  { id: "receber", label: "Cobranças a receber" },
  { id: "cartao", label: "A receber no cartão" },
  { id: "saques", label: "Cobranças e saques" },
  { id: "declaracao", label: "Declaração anual (IR)" },
  { id: "aluno-desempenho", label: "Desempenho", grupo: "Alunos" },
  { id: "aluno-financeiro", label: "Financeiro", grupo: "Alunos" },
] as const;
const DOCUMENTOS: readonly string[] = ["declaracao", "aluno-desempenho", "aluno-financeiro"];
type Aba = (typeof ABAS)[number]["id"];

export const Route = createFileRoute("/relatorios")({
  head: () => cabeca("Relatórios"),
  validateSearch: (s: Record<string, unknown>) => ({ aba: (ABAS.some((a) => a.id === s["aba"]) ? s["aba"] : "extrato") as Aba }),
  component: () => (
    <PaginaInterna titulo="Relatórios" trilha={[{ label: "Relatórios" }]}>
      {(userId) => <Relatorios userId={userId} />}
    </PaginaInterna>
  ),
});

type Lanc = { data: string; transacao: string; detalhe: string; valor: number; whatsapp?: string; envio?: EnvioNovo };
const TIPO_PAG: Record<string, string> = { pix: "Pix", cartao: "Cartão", dinheiro: "Dinheiro" };

function Relatorios({ userId }: { userId: string }) {
  const { aba } = Route.useSearch();
  const { data: pagamentos = [] } = useQuery(q.pagamentos(userId));
  const { data: cobrancas = [] } = useQuery(q.cobrancas(userId));
  const { data: carnes = [] } = useQuery(q.carnes(userId));
  const { data: clientes = [] } = useQuery(q.clientes(userId));
  const { data: empresa = { nome: "", chavePix: "" } } = useQuery(q.empresaCobranca(userId));
  const hoje = hojeISO();
  const mes = hoje.slice(0, 7);

  const recebidos: Lanc[] = pagamentos.filter((p) => p.status === "pago").map((p) => ({ data: p.data, transacao: `Recebimento · ${TIPO_PAG[p.tipo] ?? p.tipo}`, detalhe: p.cliente, valor: Number(p.valor) }));
  const aReceber: (Lanc & { metodos: string[]; atrasado: boolean })[] = [
    ...cobrancas.filter((c) => c.status === "aberta").map((c) => ({ data: c.vencimento, transacao: "Cobrança avulsa", detalhe: (c.clientes as unknown as ClienteCobranca[]).map((x) => x.nome).join(", "), valor: valorAtualizado(Number(c.valor), c.vencimento, hoje, c.avancado as unknown as Avancado), metodos: c.metodos, atrasado: c.vencimento < hoje })),
    ...carnes.filter((c) => c.status === "ativa").flatMap((c) => parcelasCarne(c.modo === "fixo" ? "fixo" : "total", Number((c.itens as unknown as ItemCobranca[])[0]?.valor ?? c.valor_total), c.parcelas, c.primeiro_vencimento).slice(c.pagas).map((p) => ({ data: p.vencimento, transacao: `Carnê · parcela ${p.numero}/${c.parcelas}`, detalhe: (c.clientes as unknown as ClienteCobranca[]).map((x) => x.nome).join(", "), valor: valorAtualizado(p.valor, p.vencimento, hoje, c.avancado as unknown as Avancado), metodos: [] as string[], atrasado: p.vencimento < hoje }))),
    ...clientes.flatMap((c) => { const m = c.mensalidade as unknown as Mensalidade | null; return m ? m.meses.filter((x) => x.vencimento >= hoje.slice(0, 8) + "01").map((x) => ({ data: x.vencimento, transacao: `Mensalidade · ${m.servico}`, detalhe: c.nome, valor: valorAtualizado(Number(m.valor), x.vencimento, hoje, m.avancado), metodos: [] as string[], atrasado: x.vencimento < hoje, ...(x.vencimento < hoje ? { whatsapp: linkCobranca({ cliente: c, aluno: c.nome, referencia: x.mes, vencimento: x.vencimento, valor: valorAtualizado(Number(m.valor), x.vencimento, hoje, m.avancado), empresa }), envio: { chave: chaveMensalidade(c.id, x.mes), aluno: c.nome, referencia: x.mes, vencimento: x.vencimento, valor: valorAtualizado(Number(m.valor), x.vencimento, hoje, m.avancado) } } : {}) })) : []; }),
    ...pagamentos.filter((p) => p.status === "pendente").map((p) => ({ data: p.data, transacao: "Pagamento pendente", detalhe: p.cliente, valor: Number(p.valor), metodos: p.tipo === "cartao" ? ["cartao"] : [], atrasado: p.data < hoje, ...(p.data < hoje ? { whatsapp: linkCobranca({ cliente: clienteDoPagamento(p, clientes), pagador: p.cliente, aluno: p.aluno, referencia: p.data.slice(0, 7), vencimento: p.data, valor: Number(p.valor), empresa }), envio: { chave: chavePagamento(p.id), aluno: p.aluno || p.cliente, referencia: p.data.slice(0, 7), vencimento: p.data, valor: Number(p.valor) } } : {}) })),
  ].sort((a, b) => a.data.localeCompare(b.data));

  const soma = (l: { valor: number }[]) => l.reduce((s, x) => s + x.valor, 0);
  const cards = [
    { rotulo: "Total recebido", valor: soma(recebidos) },
    { rotulo: "Recebido neste mês", valor: soma(recebidos.filter((r) => r.data.startsWith(mes))) },
    { rotulo: "A receber", valor: soma(aReceber) },
    { rotulo: "Em atraso", valor: soma(aReceber.filter((r) => r.atrasado)), alerta: true },
  ];

  let titulo = ""; let linhas: Lanc[] = []; let aviso = "";
  if (aba === "extrato") { titulo = "Lançamentos"; linhas = recebidos; }
  if (aba === "receber") { titulo = "Cobranças a receber (valor de hoje, com juros, multa ou desconto)"; linhas = aReceber; }
  if (aba === "cartao") { titulo = "A receber no cartão"; linhas = aReceber.filter((r) => r.metodos.includes("cartao")).map((r) => ({ ...r, transacao: `${r.transacao} · ${r.metodos.map(labelMetodo).join(", ")}` })); }
  if (aba === "saques") { titulo = "Cobranças e saques"; linhas = [...cobrancas.map((c) => ({ data: c.created_at.slice(0, 10), transacao: "Cobrança emitida", detalhe: (c.clientes as unknown as ClienteCobranca[]).map((x) => x.nome).join(", "), valor: Number(c.valor) })), ...recebidos].sort((a, b) => b.data.localeCompare(a.data)); aviso = "Saques aparecerão aqui quando houver uma conta de recebimento ligada ao app."; }

  return (
    <div className="grid items-start gap-5 md:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="Relatórios" className="rounded-3xl border bg-card p-3">
        {ABAS.map((a, i) => (
          <Fragment key={a.id}>
            {"grupo" in a && !("grupo" in (ABAS[i - 1] ?? {})) && <p className="mt-3 border-t px-3 pb-1 pt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">{a.grupo}</p>}
            <Link to="/relatorios" search={{ aba: a.id }} className={`block rounded-xl px-3 py-2 text-sm font-medium ${"grupo" in a ? "ml-2 " : ""}${aba === a.id ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"}`}>{a.label}</Link>
          </Fragment>
        ))}
      </nav>
      {DOCUMENTOS.includes(aba) ? (
        <div className="min-w-0">
          {aba === "declaracao" && <DeclaracaoAnual userId={userId} />}
          {aba === "aluno-desempenho" && <RelatorioDesempenho userId={userId} />}
          {aba === "aluno-financeiro" && <RelatorioFinanceiro userId={userId} />}
        </div>
      ) : (
      <div className="min-w-0 space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((c) => (
            <div key={c.rotulo} className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">{c.rotulo}</p>
              <p className={`mt-1 text-xl font-bold ${c.alerta && c.valor > 0 ? "text-destructive" : "text-foreground"}`}>{brl(c.valor)}</p>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto rounded-3xl border bg-card p-6">
          <h2 className="text-base font-bold text-foreground">{titulo}</h2>
          {aviso && <p className="mt-1 text-xs text-muted-foreground">{aviso}</p>}
          <table className="mt-3 w-full min-w-[32rem] text-sm">
            <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2">Data</th><th className="py-2">Transação</th><th className="py-2 text-right">Valor</th></tr></thead>
            <tbody>{linhas.map((l, i) => (
              <tr key={i} className="border-b last:border-0 text-muted-foreground">
                <td className="py-2.5">{dataBR(l.data)}</td>
                <td className="py-2.5"><span className="font-medium text-foreground">{l.transacao}</span><span className="block text-xs">{l.detalhe}</span></td>
                <td className="py-2.5 text-right font-medium text-foreground"><span className="inline-flex items-center gap-3">{l.whatsapp && l.envio && <BotaoWhatsApp href={l.whatsapp} nome={l.detalhe} origem="relatorios" userId={userId} envio={l.envio} />}{brl(l.valor)}</span></td>
              </tr>))}
            </tbody>
          </table>
          {linhas.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nada por aqui ainda.</p>}
        </div>
      </div>
      )}
    </div>
  );
}
