import type { Mensalidade } from "./mensalidade";
import { clienteDoPagamento } from "./whatsapp";

type ClienteH = { id: string; nome: string; responsavel?: string | null; mensalidade?: unknown };
type PagamentoH = { id: string; cliente: string; aluno: string; valor: number | string; data: string; status: string; tipo: string };

export type MesHistorico = { mes: string; vencimento: string; valor: number; situacao: "pago" | "vencido" | "a_vencer"; pagamento?: { id: string; data: string; valor: number; tipo: string } };
export type Historico = { meses: MesHistorico[]; outros: { id: string; data: string; valor: number; tipo: string }[]; totalPago: number; totalAberto: number };

/**
 * Histórico do aluno: cada mês marcado na mensalidade fica "pago" quando há um pagamento recebido
 * desse aluno com data dentro do mesmo mês; senão fica "vencido" (venceu antes de hoje) ou "a_vencer".
 * Pagamentos recebidos do aluno que não caem em nenhum mês marcado aparecem em "outros".
 */
export function historicoFinanceiro<C extends ClienteH>(aluno: C, pagamentos: PagamentoH[], clientes: C[], hoje: string): Historico {
  const doAluno = pagamentos
    .filter((p) => p.status === "pago" && clienteDoPagamento({ cliente: p.cliente, aluno: p.aluno }, clientes)?.id === aluno.id)
    .map((p) => ({ id: p.id, data: p.data, valor: Number(p.valor), tipo: p.tipo }))
    .sort((a, b) => a.data.localeCompare(b.data));
  const m = aluno.mensalidade as Mensalidade | null | undefined;
  const usados = new Set<string>();
  const meses = [...(m?.meses ?? [])].sort((a, b) => a.mes.localeCompare(b.mes)).map((x): MesHistorico => {
    const pag = doAluno.find((p) => !usados.has(p.id) && p.data.slice(0, 7) === x.mes);
    if (pag) usados.add(pag.id);
    const valor = Number(m?.valor ?? 0);
    return pag ? { mes: x.mes, vencimento: x.vencimento, valor, situacao: "pago", pagamento: pag } : { mes: x.mes, vencimento: x.vencimento, valor, situacao: x.vencimento < hoje ? "vencido" : "a_vencer" };
  });
  const outros = doAluno.filter((p) => !usados.has(p.id));
  const totalPago = doAluno.reduce((s, p) => s + p.valor, 0);
  const totalAberto = meses.filter((x) => x.situacao !== "pago").reduce((s, x) => s + x.valor, 0);
  return { meses, outros, totalPago, totalAberto };
}
