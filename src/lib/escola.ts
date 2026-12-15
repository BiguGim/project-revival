export const ANOS_LETIVOS = [
  "1º ano", "2º ano", "3º ano", "4º ano", "5º ano", "6º ano", "7º ano", "8º ano", "9º ano",
  "1º ano do Ensino Médio", "2º ano do Ensino Médio", "3º ano do Ensino Médio",
] as const;

const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Sugestões de colégio para o que foi digitado: sem diferenciar acentos/maiúsculas; os que começam com o texto vêm primeiro. */
export function sugerirColegios(nomes: string[], texto: string): string[] {
  const t = simples(texto);
  const ordenados = [...new Set(nomes)].sort((a, b) => a.localeCompare(b, "pt-BR"));
  if (!t) return ordenados;
  const comeca = ordenados.filter((n) => simples(n).startsWith(t));
  const contem = ordenados.filter((n) => !simples(n).startsWith(t) && simples(n).includes(t));
  return [...comeca, ...contem];
}
