import { valorAtualizado } from "./cobranca";
import type { Mensalidade } from "./mensalidade";
import { clienteDoPagamento, type ClienteContato } from "./whatsapp";

export type Envio = { chave: string; enviada_em: string };
export type EstadoCobranca = "nunca" | "cobrar_de_novo" | "aguardando";

/** Identifica a mesma cobrança em todos os envios: um pagamento pendente ou um mês da mensalidade de um aluno. */
export const chavePagamento = (id: string) => `pagamento:${id}`;
export const chaveMensalidade = (clienteId: string, mes: string) => `mensalidade:${clienteId}:${mes}`;

const diaLocal = (instante: string) => new Date(instante).toLocaleDateString("sv-SE");
const somarDias = (dia: string, n: number) => { const d = new Date(`${dia}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Quantas vezes a cobrança já foi enviada e quando foi a última. */
export function resumoEnvios(envios: Envio[], chave: string): { vezes: number; ultima: string | null } {
  const datas = envios.filter((e) => e.chave === chave).map((e) => e.enviada_em).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  return { vezes: datas.length, ultima: datas.at(-1) ?? null };
}

/**
 * Cobrança recorrente: nunca cobrada entra para cobrar hoje; já cobrada volta para a lista
 * quando passam `intervalo` dias desde o último envio. Intervalo 0 desliga o lembrete.
 */
export function situacaoCobranca(envios: Envio[], chave: string, hoje: string, intervalo: number): { vezes: number; ultima: string | null; estado: EstadoCobranca; proxima: string | null } {
  const { vezes, ultima } = resumoEnvios(envios, chave);
  if (!ultima) return { vezes, ultima, estado: "nunca", proxima: null };
  const dias = Math.trunc(intervalo);
  const proxima = dias > 0 ? somarDias(diaLocal(ultima), dias) : null;
  return { vezes, ultima, estado: proxima !== null && proxima <= hoje ? "cobrar_de_novo" : "aguardando", proxima };
}

type ClienteMensal = ClienteContato & { id: string; mensalidade?: unknown };
type PagamentoAberto = { id: string; cliente: string; aluno: string; valor: number | string; data: string; status: string };
export type Vencida<C> = { chave: string; nome: string; aluno: string; pagador: string; descricao: string; referencia: string; vencimento: string; valor: number; cliente: C | undefined };

/** Tudo o que está vencido e pode ser cobrado: pagamentos pendentes atrasados e meses de mensalidade vencidos no mês atual. */
export function cobrancasVencidas<C extends ClienteMensal>(pagamentos: PagamentoAberto[], clientes: C[], hoje: string): Vencida<C>[] {
  const inicioMes = `${hoje.slice(0, 8)}01`;
  const dePagamentos = pagamentos.filter((p) => p.status === "pendente" && p.data < hoje).map((p): Vencida<C> => ({
    chave: chavePagamento(p.id), nome: p.aluno || p.cliente, aluno: p.aluno, pagador: p.cliente, descricao: "Pagamento pendente",
    referencia: p.data.slice(0, 7), vencimento: p.data, valor: Number(p.valor), cliente: clienteDoPagamento(p, clientes),
  }));
  const deMensalidades = clientes.flatMap((c) => {
    const m = c.mensalidade as Mensalidade | null | undefined;
    if (!m?.meses) return [];
    return m.meses.filter((x) => x.vencimento >= inicioMes && x.vencimento < hoje).map((x): Vencida<C> => ({
      chave: chaveMensalidade(c.id, x.mes), nome: c.nome, aluno: c.nome, pagador: "", descricao: `Mensalidade · ${m.servico}`,
      referencia: x.mes, vencimento: x.vencimento, valor: valorAtualizado(Number(m.valor), x.vencimento, hoje, m.avancado), cliente: c,
    }));
  });
  return [...dePagamentos, ...deMensalidades].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}

export type AVencer<C> = { chave: string; nome: string; descricao: string; referencia: string; vencimento: string; valor: number; restantes: number; cliente: C };

/** Pendências a vencer: o próximo mês marcado de cada aluno que ainda não venceu (vence hoje ou depois), com quantos meses ainda faltam. */
export function mensalidadesAVencer<C extends ClienteMensal>(clientes: C[], hoje: string): AVencer<C>[] {
  return clientes.flatMap((c) => {
    const m = c.mensalidade as Mensalidade | null | undefined;
    const futuros = (m?.meses ?? []).filter((x) => x.vencimento >= hoje).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    const x = futuros[0];
    if (!m || !x) return [];
    return [{ chave: chaveMensalidade(c.id, x.mes), nome: c.nome, descricao: `Mensalidade · ${m.servico}`, referencia: x.mes, vencimento: x.vencimento, valor: Number(m.valor), restantes: futuros.length, cliente: c }];
  }).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}
