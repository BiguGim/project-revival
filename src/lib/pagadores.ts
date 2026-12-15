export type PagadorVinculo = { cliente_id: string; nome: string };
export type AlunoBasico = { id: string; nome: string; responsavel: string };

export const normalizarNome = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Students linked to a payer name: saved payers first, then each student's default guardian. Names compare without accents, case or punctuation. */
export function alunosDoPagador<A extends AlunoBasico>(nomePagador: string, pagadores: PagadorVinculo[], alunos: A[]): A[] {
  const alvo = normalizarNome(nomePagador);
  if (!alvo) return [];
  const ids = new Set(pagadores.filter((p) => normalizarNome(p.nome) === alvo).map((p) => p.cliente_id));
  for (const a of alunos) if (normalizarNome(a.responsavel) === alvo) ids.add(a.id);
  return alunos.filter((a) => ids.has(a.id));
}

/** True when this payer is not yet linked to the student (neither saved nor the default guardian). */
export function pagadorNovo(nomePagador: string, aluno: AlunoBasico, pagadores: PagadorVinculo[]) {
  const alvo = normalizarNome(nomePagador);
  if (!alvo || normalizarNome(aluno.responsavel) === alvo) return false;
  return !pagadores.some((p) => p.cliente_id === aluno.id && normalizarNome(p.nome) === alvo);
}
