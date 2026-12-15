export type TipoPeriodo = "bimestre" | "trimestre";
export type PeriodoNotas = { nome: string; notas: (number | null)[] };
/** Notas de um aluno em um ano: uma coluna por período, uma linha por avaliação. */
export type Boletim = { tipo: TipoPeriodo; avaliacoes: string[]; periodos: PeriodoNotas[] };

export const AVALIACOES_PADRAO = ["Teste", "Prova / AV1", "Trabalhos"];
/** Pontos já prontos para escolher: de 0,5 em 0,5 até 10. */
export const OPCOES_NOTA = Array.from({ length: 21 }, (_, i) => i / 2);

export const nomePeriodo = (tipo: TipoPeriodo, numero: number) => `${numero}º ${tipo === "bimestre" ? "Bimestre" : "Trimestre"}`;
const vazias = (b: { avaliacoes: string[] }) => b.avaliacoes.map(() => null);

/** Começa só com o 1º período e as três avaliações prontas; o resto a dona acrescenta. */
export function boletimInicial(tipo: TipoPeriodo = "bimestre"): Boletim {
  return { tipo, avaliacoes: [...AVALIACOES_PADRAO], periodos: [{ nome: nomePeriodo(tipo, 1), notas: AVALIACOES_PADRAO.map(() => null) }] };
}

/** Acrescenta o próximo período ao lado (2º, 3º…), sem notas. */
export function adicionarPeriodo(b: Boletim): Boletim {
  return { ...b, periodos: [...b.periodos, { nome: nomePeriodo(b.tipo, b.periodos.length + 1), notas: vazias(b) }] };
}

export function removerPeriodo(b: Boletim, indice: number): Boletim {
  return { ...b, periodos: b.periodos.filter((_, i) => i !== indice) };
}

/** Acrescenta uma avaliação (linha) em todos os períodos. */
export function adicionarAvaliacao(b: Boletim, nome: string): Boletim {
  const n = nome.trim();
  if (!n) return b;
  return { ...b, avaliacoes: [...b.avaliacoes, n], periodos: b.periodos.map((p) => ({ ...p, notas: [...p.notas, null] })) };
}

export function removerAvaliacao(b: Boletim, indice: number): Boletim {
  return { ...b, avaliacoes: b.avaliacoes.filter((_, i) => i !== indice), periodos: b.periodos.map((p) => ({ ...p, notas: p.notas.filter((_, i) => i !== indice) })) };
}

/** Troca bimestre ↔ trimestre, renomeando só os períodos que ainda têm o nome padrão. */
export function trocarTipo(b: Boletim, tipo: TipoPeriodo): Boletim {
  return { ...b, tipo, periodos: b.periodos.map((p, i) => (p.nome === nomePeriodo(b.tipo, i + 1) ? { ...p, nome: nomePeriodo(tipo, i + 1) } : p)) };
}

export function definirNota(b: Boletim, periodo: number, avaliacao: number, nota: number | null): Boletim {
  return { ...b, periodos: b.periodos.map((p, i) => (i === periodo ? { ...p, notas: p.notas.map((n, j) => (j === avaliacao ? nota : n)) } : p)) };
}

const arredondar = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Lê o que foi digitado ("8,6", "8.6", "10"); fora de 0 a 10 ou texto inválido não vale como nota. */
export function lerNota(texto: string): number | null {
  const t = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= 10 ? arredondar(n) : null;
}

export const formatarNota = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));

/** Média aritmética das notas lançadas no período; avaliação sem nota não entra na conta. */
export function mediaPeriodo(notas: readonly (number | null)[]): number | null {
  const lancadas = notas.filter((n): n is number => n != null);
  return lancadas.length ? arredondar(lancadas.reduce((s, n) => s + n, 0) / lancadas.length) : null;
}

/** Média do ano: média aritmética das médias dos períodos que já têm nota. */
export function mediaAnual(b: Boletim): number | null {
  return mediaPeriodo(b.periodos.map((p) => mediaPeriodo(p.notas)));
}

/** Aceita o que veio do banco e devolve um boletim sempre bem formado. */
export function normalizarBoletim(valor: unknown): Boletim {
  const v = (valor ?? {}) as Partial<Boletim>;
  const tipo: TipoPeriodo = v.tipo === "trimestre" ? "trimestre" : "bimestre";
  const avaliacoes = Array.isArray(v.avaliacoes) ? v.avaliacoes.filter((a): a is string => typeof a === "string" && !!a.trim()) : [];
  if (!avaliacoes.length || !Array.isArray(v.periodos) || !v.periodos.length) return boletimInicial(tipo);
  const periodos = v.periodos.map((p, i) => {
    const notas = Array.isArray(p?.notas) ? p.notas : [];
    return { nome: typeof p?.nome === "string" && p.nome.trim() ? p.nome : nomePeriodo(tipo, i + 1), notas: avaliacoes.map((_, j) => { const n = notas[j]; return typeof n === "number" && n >= 0 && n <= 10 ? n : null; }) };
  });
  return { tipo, avaliacoes, periodos };
}
