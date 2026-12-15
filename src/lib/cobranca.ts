export type ItemCobranca = { descricao: string; valor: number };
export type ClienteCobranca = { id: string; nome: string };
export type Metodo = "cartao" | "boleto" | "pix";
export type Avancado = {
  multa: { ativo: boolean; tipo: "%" | "R$"; valor: number };
  juros: { ativo: boolean; periodo: "mes" | "dia"; valor: number };
  desconto: { ativo: boolean; tipo: "%" | "R$"; valor: number; dias: number };
  aviso: { ativo: boolean; texto: string };
};

export const MAX_CLIENTES = 10;
export const METODOS: { id: Metodo; label: string }[] = [
  { id: "cartao", label: "Cartão de Crédito" },
  { id: "boleto", label: "Boleto" },
  { id: "pix", label: "Pix" },
];
export const labelMetodo = (m: string) => METODOS.find((x) => x.id === m)?.label ?? m;

/** Lê um valor digitado no formato brasileiro ("1.250,50") ou simples ("120.5"). */
export function parseValor(texto: string): number {
  const limpo = texto.replace(/[^\d,.-]/g, "");
  const n = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
  return Number.isFinite(n) ? n : 0;
}

export const totalCobranca = (itens: ItemCobranca[]) => Math.round(itens.reduce((s, i) => s + i.valor, 0) * 100) / 100;

export function validarCobranca(c: { clientes: ClienteCobranca[]; itens: ItemCobranca[]; metodos: Metodo[]; vencimento: string }): string[] {
  const erros: string[] = [];
  if (c.clientes.length === 0) erros.push("Escolha pelo menos um cliente.");
  if (c.clientes.length > MAX_CLIENTES) erros.push(`Você pode escolher até ${MAX_CLIENTES} clientes a cada cobrança.`);
  if (!c.itens.some((i) => i.descricao.trim() && i.valor > 0)) erros.push("Descreva o que está cobrando e informe o valor.");
  if (c.metodos.length === 0) erros.push("Selecione pelo menos um método de cobrança.");
  if (!c.vencimento) erros.push("Informe a data de vencimento.");
  return erros;
}

const diaMs = 86400000;
/** Dias corridos de `de` até `ate` (datas "AAAA-MM-DD"). */
export const diasEntre = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / diaMs);
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Valor a pagar em `hoje`: depois do vencimento soma multa (uma vez) e juros por dia de atraso
 * (juros "ao mês" contam 1/30 por dia); até X dias antes do vencimento tira o desconto.
 */
export function valorAtualizado(valor: number, vencimento: string, hoje: string, av?: Partial<Avancado> | null): number {
  const atraso = diasEntre(vencimento, hoje);
  let v = valor;
  if (atraso > 0) {
    if (av?.multa?.ativo) v += av.multa.tipo === "R$" ? av.multa.valor : (valor * av.multa.valor) / 100;
    if (av?.juros?.ativo) v += (valor * av.juros.valor * atraso) / 100 / (av.juros.periodo === "dia" ? 1 : 30);
  } else if (av?.desconto?.ativo && -atraso >= av.desconto.dias) {
    v -= av.desconto.tipo === "R$" ? av.desconto.valor : (valor * av.desconto.valor) / 100;
  }
  return Math.max(0, r2(v));
}

export type Parcela = { numero: number; vencimento: string; valor: number };
/**
 * Parcelas do carnê. "fixo": cada parcela vale `valor`. "total": `valor` dividido pelas parcelas,
 * com os centavos que sobram na última. Vencimentos mensais no mesmo dia do primeiro.
 */
export function parcelasCarne(modo: "fixo" | "total", valor: number, quantidade: number, primeiro: string): Parcela[] {
  const n = Math.max(1, Math.trunc(quantidade) || 1);
  const base = modo === "fixo" ? r2(valor) : Math.floor((valor * 100) / n) / 100;
  const [a, m, d] = primeiro.split("-").map(Number) as [number, number, number];
  return Array.from({ length: n }, (_, i) => {
    const t = a * 12 + (m - 1) + i;
    const ano = Math.floor(t / 12), mes = (t % 12) + 1;
    const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const venc = `${ano}-${String(mes).padStart(2, "0")}-${String(Math.min(d, ultimo)).padStart(2, "0")}`;
    const val = modo === "total" && i === n - 1 ? r2(valor - base * (n - 1)) : base;
    return { numero: i + 1, vencimento: venc, valor: val };
  });
}

export const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dataBR = (d: string) => d.split("-").reverse().join("/");
