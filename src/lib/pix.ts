export type PartePix = { banco: string; titular: string; documento: string; agencia: string; conta: string };
export type DadosPix = {
  pagador: PartePix;
  recebedor: PartePix & { chave_pix: string };
  hora: string;
  transacao: string;
};

export const PARTE_PIX_VAZIA: PartePix = { banco: "", titular: "", documento: "", agencia: "", conta: "" };
export const DADOS_PIX_VAZIOS: DadosPix = {
  pagador: PARTE_PIX_VAZIA,
  recebedor: { ...PARTE_PIX_VAZIA, chave_pix: "" },
  hora: "",
  transacao: "",
};

const texto = (valor: unknown) => typeof valor === "string" ? valor : "";
const parte = (valor: unknown): PartePix => {
  const p = valor && typeof valor === "object" ? valor as Record<string, unknown> : {};
  const titular = texto(p["titular"]);
  const banco = texto(p["banco"]);
  const ehCloudWalk = (v: string) => /cloud\s*walk/i.test(v);
  const bancoFinal = ehCloudWalk(banco) || (!banco.trim() && ehCloudWalk(titular)) ? "InfinitePay" : banco;
  return { banco: bancoFinal, titular, documento: texto(p["documento"]), agencia: texto(p["agencia"]), conta: texto(p["conta"]) };
};

export function normalizarDadosPix(valor: unknown): DadosPix {
  const d = valor && typeof valor === "object" ? valor as Record<string, unknown> : {};
  const recebedor = d["recebedor"] && typeof d["recebedor"] === "object" ? d["recebedor"] as Record<string, unknown> : {};
  return {
    pagador: parte(d["pagador"]),
    recebedor: { ...parte(d["recebedor"]), chave_pix: texto(recebedor["chave_pix"]) },
    hora: texto(d["hora"]),
    transacao: texto(d["transacao"]),
  };
}

export function temDadosPix(dados: DadosPix) {
  return Boolean(dados.hora || dados.transacao || dados.pagador.banco || dados.pagador.titular || dados.recebedor.banco || dados.recebedor.titular);
}

export function carteiraPorTitular(titular: string, carteiras: { id: string; nome: string }[]) {
  const textoTitular = ` ${normalizarTexto(titular)} `;
  if (!textoTitular.trim()) return "";
  return carteiras.find((carteira) => {
    const nome = normalizarTexto(carteira.nome);
    return nome && textoTitular.includes(` ${nome} `);
  })?.id ?? "";
}

/** Nome da nova carteira a partir do titular do PIX: espaços limpos e iniciais maiúsculas ("MARIA DA SILVA" → "Maria da Silva"). */
export function nomeCarteiraDoTitular(titular: string) {
  const minusculas = new Set(["da", "de", "do", "das", "dos", "e"]);
  return titular.trim().replace(/\s+/g, " ").toLowerCase().split(" ").filter(Boolean)
    .map((p, i) => (i > 0 && minusculas.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(" ");
}

function normalizarTexto(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const normalizarTransacao = (valor: string) => valor.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Finds an earlier payment with the same PIX transaction ID, ignoring spaces, punctuation and case. */
export function pagamentoDuplicado<P extends { id: string; dados_pix: unknown }>(transacao: string, pagamentos: P[], ignorarId?: string): P | null {
  const alvo = normalizarTransacao(transacao);
  if (!alvo) return null;
  return pagamentos.find((p) => p.id !== ignorarId && normalizarTransacao(normalizarDadosPix(p.dados_pix).transacao) === alvo) ?? null;
}
