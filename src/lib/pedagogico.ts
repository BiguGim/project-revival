import { lerMes, mesAtual } from "@/lib/diario";

/** Busca sem diferenciar maiúsculas, minúsculas ou acentos. */
export function filtrarAlunos<T extends { nome: string }>(alunos: T[], busca: string): T[] {
  const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
  const termo = normalizar(busca);
  return termo ? alunos.filter((a) => normalizar(a.nome).includes(termo)) : alunos;
}

/** Último dia do mês "AAAA-MM", também em "AAAA-MM-DD". */
export function ultimoDiaMes(mes: string): string {
  const { ano, mes: m } = lerMes(mes);
  return `${mes}-${String(new Date(Date.UTC(ano, m, 0)).getUTCDate()).padStart(2, "0")}`;
}

/** Hoje quando o mês aberto é o atual; caso contrário, o primeiro dia do mês. */
export function dataInicialRegistro(mes: string, agora = new Date()): string {
  return mesAtual(agora) === mes ? mesAtual(agora) + `-${String(agora.getDate()).padStart(2, "0")}` : `${mes}-01`;
}

export const dataPertenceAoMes = (data: string, mes: string) => data.startsWith(`${mes}-`) && data >= `${mes}-01` && data <= ultimoDiaMes(mes);

export type ResumoFicha = {
  aluno: string; responsavel?: string; mesExtenso: string; escola?: string;
  dificuldades: string[]; facilidades: string[]; desenvolvimento: string;
  estudos: { data: string; materia: string; assunto: string }[];
};

/** Texto do resumo pedagógico do mês enviado ao responsável pelo WhatsApp. */
export function mensagemFicha(r: ResumoFicha): string {
  const br = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
  const l: string[] = [`Olá${r.responsavel ? `, ${r.responsavel}` : ""}! Segue o resumo pedagógico de *${r.aluno}* referente a *${r.mesExtenso}*.`];
  if (r.facilidades.length) l.push("", `✅ *Mais facilidade:* ${r.facilidades.join(", ")}`);
  if (r.dificuldades.length) l.push("", `⚠️ *Mais dificuldade:* ${r.dificuldades.join(", ")}`);
  if (r.desenvolvimento.trim()) l.push("", "📝 *Desenvolvimento geral:*", r.desenvolvimento.trim());
  if (r.estudos.length) {
    l.push("", `📚 *Estudos do mês (${r.estudos.length}):*`);
    for (const e of [...r.estudos].sort((a, b) => a.data.localeCompare(b.data))) l.push(`• ${br(e.data)} — ${e.materia}: ${e.assunto}`);
  }
  l.push("", `Qualquer dúvida, estamos à disposição.${r.escola ? `\n${r.escola}` : ""}`);
  return l.join("\n");
}
