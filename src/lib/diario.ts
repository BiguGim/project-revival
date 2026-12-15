export type TipoDia = "letivo" | "sexta" | "sabado" | "domingo";
export type DiaDiario = { dia: number; tipo: TipoDia };

const MESES = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];

/** "2026-12" → { ano: 2026, mes: 12 } (mês de 1 a 12). */
export const lerMes = (m: string) => { const [a, b] = m.split("-").map(Number); return { ano: a ?? 0, mes: b ?? 1 }; };
export const mesAtual = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Referência do diário: "DEZEMBRO/2026". */
export const referencia = (m: string) => { const { ano, mes } = lerMes(m); return `${MESES[mes - 1]}/${ano}`; };

/** Todos os dias corridos do mês: seg–qui letivos, sexta opcional, sábado e domingo separadores. */
export function diasDoMes(m: string): DiaDiario[] {
  const { ano, mes } = lerMes(m);
  const total = new Date(ano, mes, 0).getDate();
  return Array.from({ length: total }, (_, i) => {
    const dow = new Date(ano, mes - 1, i + 1).getDay();
    const tipo: TipoDia = dow === 0 ? "domingo" : dow === 6 ? "sabado" : dow === 5 ? "sexta" : "letivo";
    return { dia: i + 1, tipo };
  });
}

/** Dia conta para frequência: seg–qui sempre; sexta só quando ativada; sábado e domingo nunca. */
export const diaAtivo = (d: DiaDiario, sextasAtivas: readonly number[]) => d.tipo === "letivo" || (d.tipo === "sexta" && sextasAtivas.includes(d.dia));

const pct = (n: number, t: number) => (t ? Math.round((n / t) * 1000) / 10 : 0);

/** Totais do aluno considerando só os dias letivos ativos; dia ativo sem falta conta como presença. */
export function totais(dias: DiaDiario[], sextasAtivas: readonly number[], faltas: readonly number[]) {
  const ativos = dias.filter((d) => diaAtivo(d, sextasAtivas));
  const f = ativos.filter((d) => faltas.includes(d.dia)).length;
  const p = ativos.length - f;
  return { presencas: p, faltas: f, pctPresenca: pct(p, ativos.length), pctAusencia: pct(f, ativos.length) };
}

const hora = (h: string) => { const [a, b] = h.split(":"); return `${Number(a)}h${b && b !== "00" ? b : ""}`; };
/** Turma no cabeçalho: "Tarde 1 (15h às 17h)"; sem nome, só o horário. */
export const rotuloTurmaDiario = (nome: string, inicio: string, fim: string) => {
  const h = `${hora(inicio)} às ${hora(fim)}`;
  return nome.trim() ? `${nome.trim()} (${h})` : h;
};
