export type EventoAgenda =
  | { id: string; data: string; titulo: string; detalhe: string; tipo: "aniversario" | "vencimento" | "aula"; hora?: string }
  | { id: string; data: string; titulo: string; detalhe: string; tipo: "personalizado"; hora?: string; cor: "lilas" | "azul" | "amarelo" | "rosa" | "verde" | "laranja" };

/** Todos os vencimentos configurados, sem limitar ao próximo mês por estudante. */
export function agendaMensalidades(alunos: { id: string; nome: string; mensalidade: unknown }[]): EventoAgenda[] {
  return alunos.flatMap((aluno) => {
    const mensalidade = aluno.mensalidade;
    if (!mensalidade || typeof mensalidade !== "object" || !("meses" in mensalidade) || !Array.isArray(mensalidade.meses)) return [];
    const valor = "valor" in mensalidade && typeof mensalidade.valor === "number" && Number.isFinite(mensalidade.valor) ? mensalidade.valor : 0;
    return mensalidade.meses.flatMap((mes: unknown) => {
      if (!mes || typeof mes !== "object" || !("vencimento" in mes) || typeof mes.vencimento !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(mes.vencimento)) return [];
      return [{ id: `mensalidade-${aluno.id}-${mes.vencimento}`, data: mes.vencimento, titulo: `Mensalidade de ${aluno.nome}`, detalhe: valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), tipo: "vencimento" as const }];
    });
  });
}

/** Aniversários recorrentes no ano exibido, incluindo 29/02 em anos comuns. */
export function agendaAniversarios(alunos: { id: string; nome: string; data_nascimento: string | null }[], ano: number): EventoAgenda[] {
  return alunos.flatMap((aluno) => {
    if (!aluno.data_nascimento || !/^\d{4}-\d{2}-\d{2}$/.test(aluno.data_nascimento)) return [];
    let md = aluno.data_nascimento.slice(5);
    if (md === "02-29" && new Date(ano, 1, 29).getMonth() !== 1) md = "02-28";
    return [{ id: `aniversario-${aluno.id}`, data: `${ano}-${md}`, titulo: `Aniversário de ${aluno.nome}`, detalhe: "Aniversário do estudante", tipo: "aniversario" as const }];
  });
}

export const dataAgenda = (data: Date) => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;

export function eventosDoDia(eventos: EventoAgenda[], data: string) {
  return eventos.filter((evento) => evento.data === data).sort((a, b) => (a.hora ?? "").localeCompare(b.hora ?? "") || a.titulo.localeCompare(b.titulo, "pt-BR"));
}