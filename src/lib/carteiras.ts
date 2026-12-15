export type Carteira = { id: string; nome: string };
export type PagamentoComCarteira = {
  valor: number;
  status: string;
  carteira_id: string | null;
};

/** Só pagamentos concluídos entram no painel; cada valor fica ligado a quem recebeu. */
export function resumoCarteiras(pagamentos: PagamentoComCarteira[], carteiras: Carteira[]) {
  const porCarteira = Object.fromEntries(carteiras.map((c) => [c.id, 0])) as Record<string, number>;
  let total = 0;
  let semCarteira = 0;
  for (const p of pagamentos) {
    if (p.status !== "pago") continue;
    total += p.valor;
    if (!p.carteira_id) semCarteira += p.valor;
    else porCarteira[p.carteira_id] = (porCarteira[p.carteira_id] ?? 0) + p.valor;
  }
  return { total, porCarteira, semCarteira };
}

export const pagamentoTemRecebedor = (carteiraId: string | null) => Boolean(carteiraId);

/** Meses (AAAA-MM) que têm pagamentos, do mais recente ao mais antigo. */
export const mesesComPagamentos = (pagamentos: { data: string }[]) =>
  [...new Set(pagamentos.map((p) => p.data.slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)))].sort().reverse();

/** Fechamento da carteira: só os pagamentos com data no mês escolhido; mês vazio = todos. */
export const pagamentosDoMes = <T extends { data: string }>(pagamentos: T[], mes: string) =>
  mes ? pagamentos.filter((p) => p.data.startsWith(`${mes}-`)) : pagamentos;
