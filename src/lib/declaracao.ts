import { flexionar, type Genero } from "./genero";
import { valorPorExtenso } from "./recibo";
import { clienteDoPagamento } from "./whatsapp";

type ClienteD = { id: string; nome: string; responsavel?: string | null };
type PagamentoD = { id: string; cliente: string; aluno: string; valor: number | string; data: string; status: string; tipo: string };
export type ItemDeclaracao = { id: string; data: string; valor: number; tipo: string };

/** Pagamentos recebidos (quitados) do aluno dentro do ano-calendário, em ordem de data, e a soma deles. */
export function declaracaoAnual<C extends ClienteD>(aluno: C, pagamentos: PagamentoD[], clientes: C[], ano: number): { itens: ItemDeclaracao[]; total: number } {
  const itens = pagamentos
    .filter((p) => p.status === "pago" && p.data.startsWith(`${ano}-`) && clienteDoPagamento({ cliente: p.cliente, aluno: p.aluno }, clientes)?.id === aluno.id)
    .map((p) => ({ id: p.id, data: p.data, valor: Number(p.valor), tipo: p.tipo }))
    .sort((a, b) => a.data.localeCompare(b.data));
  return { itens, total: Math.round(itens.reduce((s, i) => s + i.valor, 0) * 100) / 100 };
}

/** Anos para escolher: o atual, o anterior e todo ano que tenha pagamento, do mais novo ao mais antigo. */
export function anosDisponiveis(pagamentos: { data: string }[], anoAtual: number): number[] {
  const anos = new Set([anoAtual, anoAtual - 1, ...pagamentos.map((p) => Number(p.data.slice(0, 4))).filter((a) => a > 1900)]);
  return [...anos].sort((a, b) => b - a);
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function textoDeclaracao(d: { empresa: string; cnpj: string; responsavel: string; documento: string; aluno: string; ano: number; total: number; genero?: Genero | null }): string {
  const emp = `**${d.empresa || "______________"}**${d.cnpj ? `, inscrita no CNPJ sob o nº ${d.cnpj},` : ""}`;
  const resp = `**${d.responsavel || d.aluno}**${d.documento ? `, CPF/CNPJ nº ${d.documento},` : ""}`;
  return `${emp} declara, para fins de comprovação junto à Receita Federal do Brasil (Imposto de Renda), que ${resp} responsável ${flexionar("pelo(a) aluno(a)", d.genero)} **${d.aluno}**, efetuou o pagamento das mensalidades de reforço escolar referentes ao **ano-calendário de ${d.ano}**, no valor total de **${brl(d.total)}** (${valorPorExtenso(d.total)}), conforme os pagamentos relacionados abaixo, dando plena quitação dos valores recebidos no período.`;
}
