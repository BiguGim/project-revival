export type CelularResponsavel = { nome: string; numero: string };

export const nomePadrao = (posicao: number) => `Celular Responsável ${posicao}`;

/** Lista para o formulário: o que está salvo, ou o celular antigo, ou uma linha vazia. */
export function celularesIniciais(salvos: unknown, celularAntigo = ""): CelularResponsavel[] {
  const lista = Array.isArray(salvos)
    ? salvos.flatMap((c) => {
        const r = c as Partial<CelularResponsavel> | null;
        return r && typeof r.numero === "string" ? [{ nome: typeof r.nome === "string" ? r.nome : "", numero: r.numero }] : [];
      })
    : [];
  if (lista.length) return lista;
  return [{ nome: nomePadrao(1), numero: celularAntigo }];
}

export const adicionarCelular = (lista: CelularResponsavel[]): CelularResponsavel[] => [...lista, { nome: nomePadrao(lista.length + 1), numero: "" }];

/** Lista para salvar: sem linhas sem número; nome em branco volta ao padrão da posição. */
export function celularesParaSalvar(lista: CelularResponsavel[]): CelularResponsavel[] {
  return lista
    .map((c, i) => ({ nome: c.nome.trim() || nomePadrao(i + 1), numero: c.numero.trim() }))
    .filter((c) => c.numero);
}
