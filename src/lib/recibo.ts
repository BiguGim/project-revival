import { flexionar, type Genero } from "./genero";
const U = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const D = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const C = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function ate999(n: number): string {
  if (n === 100) return "cem";
  const c = Math.floor(n / 100), r = n % 100;
  const partes: string[] = [];
  if (c) partes.push((C[c] ?? ""));
  if (r < 20) { if (r) partes.push((U[r] ?? "")); }
  else { partes.push((D[Math.floor(r / 10)] ?? "") + (r % 10 ? " e " + U[r % 10] : "")); }
  return partes.join(" e ");
}

function inteiro(n: number): string {
  if (n === 0) return "zero";
  const mil = Math.floor(n / 1000), resto = n % 1000;
  const partes: string[] = [];
  if (mil) partes.push(mil === 1 ? "mil" : ate999(mil) + " mil");
  if (resto) partes.push(ate999(resto));
  return partes.join(resto && (resto < 100 || resto % 100 === 0) ? " e " : " ");
}

export function valorPorExtenso(v: number): string {
  const reais = Math.floor(v + 1e-9);
  const cent = Math.round((v - reais) * 100);
  const r = reais ? `${inteiro(reais)} ${reais === 1 ? "real" : "reais"}` : "";
  const c = cent ? `${inteiro(cent)} ${cent === 1 ? "centavo" : "centavos"}` : "";
  return [r, c].filter(Boolean).join(" e ") || "zero reais";
}

export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const dataExtenso = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[(m ?? 1) - 1]} de ${y}`; };

export const MODELO_PADRAO = `Recebi(emos) de **{cliente}**, responsável pelo(a) aluno(a) **{aluno}**, a importância de **{valor_extenso}** ({valor}), referente à **mensalidade do Reforço Escolar de {mes_referencia}** do(a) aluno(a) matriculado(a).
Para maior clareza, firmo(amos) o presente recibo, que comprova o recebimento integral do valor mencionado, concedendo **quitação plena, geral e irrevogável** pela quantia recebida.
Pagamento recebido através de: **{tipo}**, em {data}.`;

/** Mês de referência ("AAAA-MM") por extenso, ex.: "dezembro de 2026". */
export const mesReferenciaExtenso = (mes: string) => { const [y, m] = mes.split("-").map(Number); return `${MESES[(m ?? 1) - 1]} de ${y}`; };

export function preencherModelo(modelo: string, d: { cliente: string; valor: number; tipo: string; data: string; aluno?: string; referencia?: string; emissao?: string; genero?: Genero | null }) {
  return flexionar(modelo, d.genero)
    .replaceAll("{mes_referencia}", mesReferenciaExtenso(d.referencia || d.data.slice(0, 7)))
    .replaceAll("{data_emissao}", dataExtenso(d.emissao || d.data))
    .replaceAll("{cliente}", d.cliente)
    .replaceAll("{aluno}", d.aluno || d.cliente)
    .replaceAll("{valor_extenso}", valorPorExtenso(d.valor))
    .replaceAll("{valor}", d.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }))
    .replaceAll("{tipo}", d.tipo)
    .replaceAll("{data}", dataExtenso(d.data));
}

export const estaAtrasado = (p: { status: string; data: string }, hoje: string) => p.status === "pendente" && p.data < hoje;
