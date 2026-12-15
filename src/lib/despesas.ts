/** Tipos de despesa que já vêm prontos; a dona pode acrescentar outros ao lançar. */
export const CATEGORIAS_PADRAO = ["Aluguel", "Água", "Luz", "Internet", "Telefone", "Material escolar", "Lanches", "Limpeza", "Salários / Professores", "Impostos e taxas", "Manutenção", "Outros"];

export type Despesa = { id: string; data: string; categoria: string; descricao: string; valor: number | string };
type Recebido = { valor: number | string; data: string; status: string };

const arredondar = (v: number) => Math.round(v * 100) / 100;
const igual = (a: string, b: string) => a.trim().toLocaleLowerCase("pt-BR") === b.trim().toLocaleLowerCase("pt-BR");

/** Tipos para escolher: os prontos e, depois deles, os que a dona já usou em despesas salvas (sem repetir). */
export function categoriasDisponiveis(usadas: string[]): string[] {
  const lista = [...CATEGORIAS_PADRAO];
  for (const c of usadas) {
    const nome = c.trim();
    if (nome && !lista.some((x) => igual(x, nome))) lista.push(nome);
  }
  return lista;
}

export function validarDespesa(d: { categoria: string; valor: number; data: string }): string[] {
  const erros: string[] = [];
  if (!d.categoria.trim()) erros.push("Escolha o tipo da despesa.");
  if (!(d.valor > 0)) erros.push("Informe um valor maior que zero.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data)) erros.push("Informe a data da despesa.");
  return erros;
}

export const despesasDoMes = <D extends { data: string }>(despesas: D[], mes: string): D[] =>
  despesas.filter((d) => d.data.startsWith(`${mes}-`)).sort((a, b) => b.data.localeCompare(a.data));

/** Saldo líquido do mês ("AAAA-MM"): total recebido (pagamentos já pagos) menos o total de despesas. */
export function resumoDoMes(pagamentos: Recebido[], despesas: { valor: number | string; data: string }[], mes: string): { recebido: number; despesas: number; saldo: number } {
  const recebido = arredondar(pagamentos.filter((p) => p.status === "pago" && p.data.startsWith(`${mes}-`)).reduce((s, p) => s + Number(p.valor), 0));
  const gasto = arredondar(despesasDoMes(despesas, mes).reduce((s, d) => s + Number(d.valor), 0));
  return { recebido, despesas: gasto, saldo: arredondar(recebido - gasto) };
}

/** Quanto foi gasto em cada tipo no mês, do maior para o menor. */
export function totalPorCategoria(despesas: { categoria: string; valor: number | string; data: string }[], mes: string): { categoria: string; total: number }[] {
  const mapa = new Map<string, number>();
  for (const d of despesasDoMes(despesas, mes)) mapa.set(d.categoria, (mapa.get(d.categoria) ?? 0) + Number(d.valor));
  return [...mapa].map(([categoria, total]) => ({ categoria, total: arredondar(total) })).sort((a, b) => b.total - a.total);
}

/** Mês vizinho de "AAAA-MM" (passo -1 = anterior, 1 = seguinte). */
export function mesVizinho(mes: string, passo: number): string {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(a ?? 2000, (m ?? 1) - 1 + passo, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
