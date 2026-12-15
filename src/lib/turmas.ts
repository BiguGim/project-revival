import { contarGeneros } from "./genero";
export const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
export type Periodo = "manha" | "tarde" | "noite";
export const PERIODOS: { id: Periodo; nome: string; faixa: string }[] = [
  { id: "manha", nome: "Manhã", faixa: "antes das 12h" },
  { id: "tarde", nome: "Tarde", faixa: "do meio-dia às 17h" },
  { id: "noite", nome: "Noite", faixa: "das 17h em diante" },
];

type AlunoTurma = { turma: string; mensalidade: unknown; genero?: string | null };
export type ResumoTurma = { turma: string; alunos: number; mensal: number };

/** Minutos desde a meia-noite de um horário "HH:MM"; NaN quando inválido. */
const minutos = (h: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(h.trim());
  if (!m) return NaN;
  const hh = Number(m[1]), mm = Number(m[2]);
  return hh > 23 || mm > 59 ? NaN : hh * 60 + mm;
};

/** Manhã começa antes das 12h, noite das 17h em diante, tarde no intervalo entre as duas. */
export function periodoDe(inicio: string): Periodo {
  const m = minutos(inicio);
  if (m < 12 * 60) return "manha";
  return m >= 17 * 60 ? "noite" : "tarde";
}

const hm = (h: string) => { const m = minutos(h); return `${String(Math.floor(m / 60)).padStart(2, "0")}h${String(m % 60).padStart(2, "0")}`; };
/** Nome do horário como aparece no aluno: "09h30 às 11h00". */
export const rotuloHorario = (inicio: string, fim: string) => `${hm(inicio)} às ${hm(fim)}`;

/** Duração da aula: "1h30", "2h" ou "45min". */
export function duracao(inicio: string, fim: string) {
  const d = minutos(fim) - minutos(inicio);
  if (!(d > 0)) return "";
  const h = Math.floor(d / 60), m = d % 60;
  return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

/** Mensagem de erro de um horário novo ou editado, ou null quando está certo. */
export function validarHorario(inicio: string, fim: string, outros: readonly string[]) {
  const a = minutos(inicio), b = minutos(fim);
  if (Number.isNaN(a) || Number.isNaN(b)) return "Informe o início e o fim do horário.";
  if (b <= a) return "O fim precisa ser depois do início.";
  if (outros.includes(rotuloHorario(inicio, fim))) return "Esse horário já está cadastrado.";
  return null;
}

/** Vagas que sobram; null quando o horário não tem limite de vagas. */
export const vagasLivres = (vagas: number | null, alunos: number) => (vagas == null ? null : Math.max(0, vagas - alunos));
/** Só entra aluno novo enquanto houver vaga (ou quando não há limite). */
export const temVaga = (vagas: number | null, alunos: number) => vagas == null || alunos < vagas;

const valorMensal = (m: unknown) => {
  const v = (m as { valor?: unknown } | null)?.valor;
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
};

/** Quantidade de alunos e soma das mensalidades por horário cadastrado; o anual é o mensal × 12. */
export function resumoTurmas(alunos: AlunoTurma[], horarios: readonly string[]) {
  const turmas: ResumoTurma[] = horarios.map((t) => ({ turma: t, alunos: 0, mensal: 0 }));
  const semTurma: ResumoTurma = { turma: "Sem turma", alunos: 0, mensal: 0 };
  let mensal = 0;
  for (const a of alunos) {
    const v = valorMensal(a.mensalidade);
    const alvo = turmas.find((t) => t.turma === a.turma) ?? semTurma;
    alvo.alunos += 1; alvo.mensal += v; mensal += v;
  }
  return { total: alunos.length, ...contarGeneros(alunos), turmas, semTurma, mensal, anual: mensal * 12 };
}
