/** Gênero do aluno e a concordância dos textos (contrato, recibo, declaração, cobrança) com ele. */
export type Genero = "" | "masculino" | "feminino" | "outro";

export const GENEROS: { id: Genero; label: string }[] = [
  { id: "masculino", label: "Masculino" },
  { id: "feminino", label: "Feminino" },
  { id: "outro", label: "Outro" },
];

export const lerGenero = (v: unknown): Genero => (v === "masculino" || v === "feminino" || v === "outro" ? v : "");

// "aluno(a)", "do(a)", "ao(à)", "nascido(a)", "professor(a)"…
const MARCA = /(\p{L}+)\s?\(([aà])\)/giu;
// Palavras que falam de outra pessoa (responsável, professor, a empresa): ficam como estão.
const DE_OUTRA_PESSOA = /^(professor|senhor|sr|contratad|contratante|respons[aá]ve|representante|pai|m[ãa]e|coordenador|diretor)/i;
const PARES: [RegExp, string, string][] = [
  [/\bseu\s?\(sua\)/gi, "seu", "sua"],
  [/\bele\s?\(ela\)/gi, "ele", "ela"],
  [/\bdele\s?\(dela\)/gi, "dele", "dela"],
  [/\bfilho\s?\(filha\)/gi, "filho", "filha"],
];

/**
 * Tira o "(a)" do texto conforme o gênero do aluno: "do(a) aluno(a)" vira "do aluno" ou "da aluna".
 * Sem gênero informado (ou "outro"), o texto fica como foi escrito.
 */
export function flexionar(texto: string, genero: Genero | null | undefined): string {
  if (genero !== "masculino" && genero !== "feminino") return texto;
  const fem = genero === "feminino";
  let t = texto;
  for (const [re, m, f] of PARES) t = t.replace(re, (achado) => { const p = fem ? f : m; return achado.charAt(0) === achado.charAt(0).toUpperCase() ? p.charAt(0).toUpperCase() + p.slice(1) : p; });
  return t.replace(MARCA, (tudo: string, palavra: string, sufixo: string, pos: number) => {
    const seguinte = /^\s*\**(\p{L}+)/u.exec(t.slice(pos + tudo.length))?.[1] ?? "";
    if (DE_OUTRA_PESSOA.test(palavra) || DE_OUTRA_PESSOA.test(seguinte)) return tudo;
    if (!fem) return palavra;
    const maiuscula = sufixo === sufixo.toUpperCase();
    if (/^ao$/i.test(palavra)) return maiuscula ? "À" : "à";
    const a = maiuscula ? "A" : "a";
    return /[oe]$/i.test(palavra) ? palavra.slice(0, -1) + a : palavra + a;
  });
}

/** Quantos alunos, quantas alunas e quantos sem essa informação (outro ou não informado). */
export function contarGeneros(alunos: { genero?: string | null }[]): { alunos: number; alunas: number; outros: number } {
  const r = { alunos: 0, alunas: 0, outros: 0 };
  for (const a of alunos) {
    if (a.genero === "masculino") r.alunos += 1;
    else if (a.genero === "feminino") r.alunas += 1;
    else r.outros += 1;
  }
  return r;
}
