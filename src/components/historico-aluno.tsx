import { useState } from "react";
import { FileDown } from "lucide-react";
import { RelatorioHistorico } from "@/components/relatorio-historico";
import { useQuery } from "@tanstack/react-query";
import { q } from "@/lib/consultas";
import { historicoFinanceiro, type MesHistorico } from "@/lib/historico";
import { nomeMes } from "@/lib/mensalidade";
import { brl } from "@/lib/cobranca";

const dataBR = (d: string) => d.split("-").reverse().join("/");
const hojeSP = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

const SITUACAO: Record<MesHistorico["situacao"], { rotulo: string; classe: string }> = {
  pago: { rotulo: "Pago", classe: "bg-primary/10 text-primary-foreground" },
  vencido: { rotulo: "Vencido", classe: "bg-destructive/10 text-destructive" },
  a_vencer: { rotulo: "A vencer", classe: "bg-muted text-muted-foreground" },
};

type Aluno = { id: string; nome: string; responsavel?: string | null; mensalidade?: unknown };

export function HistoricoAluno({ userId, aluno }: { userId: string; aluno: Aluno }) {
  const [aberto, setAberto] = useState(false);
  const pagamentos = useQuery(q.pagamentos(userId));
  const clientes = useQuery(q.clientes(userId));
  if (!pagamentos.data || !clientes.data) return null;
  const h = historicoFinanceiro(aluno, pagamentos.data, clientes.data as Aluno[], hojeSP());
  const vencidos = h.meses.filter((m) => m.situacao === "vencido").length;

  return (
    <section className="mb-4 rounded-3xl border bg-card p-5" aria-labelledby="titulo-historico">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="titulo-historico" className="truncate text-lg font-bold text-foreground">Histórico financeiro</h2>
        <button type="button" onClick={() => setAberto(true)} className="inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold"><FileDown className="h-4 w-4" /> Exportar PDF</button>
      </div>
      {aberto && <RelatorioHistorico userId={userId} alunoNome={aluno.nome} historico={h} onClose={() => setAberto(false)} />}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Total já recebido</p><p className="text-xl font-bold text-foreground">{brl(h.totalPago)}</p></div>
        <div className="rounded-2xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Total em aberto</p><p className="text-xl font-bold text-foreground">{brl(h.totalAberto)}</p></div>
        <div className="rounded-2xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Meses vencidos</p><p className={`text-xl font-bold ${vencidos ? "text-destructive" : "text-foreground"}`}>{vencidos}</p></div>
      </div>

      {h.meses.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nenhum mês marcado na mensalidade deste aluno.</p>
      ) : (
        <ul className="mt-4 divide-y rounded-2xl border">
          {h.meses.map((m) => (
            <li key={m.mes} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-medium capitalize text-foreground">{nomeMes(m.mes)}</p>
                <p className="text-xs text-muted-foreground">
                  Vence {dataBR(m.vencimento)} · {brl(m.valor)}
                  {m.pagamento && ` · pago em ${dataBR(m.pagamento.data)} (${brl(m.pagamento.valor)})`}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${SITUACAO[m.situacao].classe}`}>{SITUACAO[m.situacao].rotulo}</span>
            </li>
          ))}
        </ul>
      )}

      {h.outros.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-foreground">Pagamentos extras</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {h.outros.map((p) => <li key={p.id}>{dataBR(p.data)} · {brl(p.valor)} · {p.tipo.toUpperCase()}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
