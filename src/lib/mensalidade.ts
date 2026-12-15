export type MesCobrado = { mes: string; vencimento: string };
export type Mensalidade = { servico_id: string; servico: string; valor: number; meses: MesCobrado[]; referencia?: string; avancado?: import("./cobranca").Avancado };

const NOMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const partes = (mes: string) => { const [a, m] = mes.split("-"); return { ano: Number(a), m: Number(m) }; };
const dois = (n: number) => String(n).padStart(2, "0");

/** "2026-12" → "Dezembro de 2026" */
export function nomeMes(mes: string): string {
  const { ano, m } = partes(mes);
  return `${NOMES[m - 1] ?? mes} de ${ano}`;
}

/** Lista de meses ("AAAA-MM") a partir do mês inicial, um após o outro. */
export function proximosMeses(inicio: string, quantos = 12): string[] {
  const { ano, m } = partes(inicio);
  return Array.from({ length: quantos }, (_, i) => {
    const t = ano * 12 + (m - 1) + i;
    return `${Math.floor(t / 12)}-${dois((t % 12) + 1)}`;
  });
}

/** Data de vencimento no dia escolhido; se o mês não tem esse dia, usa o último dia do mês. */
export function vencimentoPadrao(mes: string, dia: number): string {
  const { ano, m } = partes(mes);
  const ultimo = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  const d = Math.min(Math.max(Math.trunc(dia) || 1, 1), ultimo);
  return `${mes}-${dois(d)}`;
}

/** Cada clique adiciona o mês (com o vencimento padrão) ou tira o mês já marcado. */
export function alternarMes(meses: MesCobrado[], mes: string, dia: number): MesCobrado[] {
  if (meses.some((x) => x.mes === mes)) return meses.filter((x) => x.mes !== mes);
  return [...meses, { mes, vencimento: vencimentoPadrao(mes, dia) }].sort((a, b) => a.mes.localeCompare(b.mes));
}

/** Meses oferecidos no cadastro: do mês atual até dezembro do ano seguinte, inclusive. */
export function mesesAteDezembroSeguinte(inicio: string): string[] {
  const { ano, m } = partes(inicio);
  const quantos = (ano + 1) * 12 + 12 - (ano * 12 + m - 1);
  return proximosMeses(inicio, quantos);
}

/** Inclui sem apagar nem alterar o vencimento de quem já estava marcado. */
export function incluirMes(meses: MesCobrado[], mes: string, dia: number): MesCobrado[] {
  if (meses.some((x) => x.mes === mes)) return meses;
  return [...meses, { mes, vencimento: vencimentoPadrao(mes, dia) }].sort((a, b) => a.mes.localeCompare(b.mes));
}

/** Marca janeiro a dezembro do ano seguinte ao mês inicial do cadastro. */
export function adicionarAnoSeguinte(meses: MesCobrado[], inicio: string, dia: number): MesCobrado[] {
  const anoSeguinte = partes(inicio).ano + 1;
  return proximosMeses(`${anoSeguinte}-01`, 12).reduce((lista, mes) => incluirMes(lista, mes, dia), meses);
}

/** Marca somente o primeiro mês ainda não selecionado, em ordem cronológica. */
export function adicionarProximoMes(meses: MesCobrado[], inicio: string, dia: number): MesCobrado[] {
  const opcoes = proximosMeses(inicio, meses.length + 1);
  const proximo = opcoes.find((mes) => !meses.some((x) => x.mes === mes));
  return proximo ? incluirMes(meses, proximo, dia) : meses;
}
