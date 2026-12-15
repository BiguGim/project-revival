/** Regras da data de matrícula e do registro de cadastro do aluno. */
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"] as const;

/** Dia da semana de uma data "AAAA-MM-DD" (sem depender do fuso), ou "" se a data for inválida. */
export function diaDaSemana(data: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime()) || d.getUTCDate() !== Number(m[3])) return "";
  return DIAS[d.getUTCDay()] ?? "";
}

/** Momento do cadastro por extenso no horário local, ex.: "terça-feira, 08/12/2026 às 22:17". */
export function cadastradoEm(instante: string | Date): string {
  const d = new Date(instante);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${DIAS[d.getDay()]}, ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} às ${p(d.getHours())}:${p(d.getMinutes())}`;
}
