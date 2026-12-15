export type Banco = { id: string; nome: string; dominio: string; aliases: string[] };

/** Catálogo de bancos e carteiras usados no Brasil, com seus sites oficiais para os ícones. */
export const BANCOS: Banco[] = [
  { id: "nubank", nome: "Nubank", dominio: "nubank.com.br", aliases: ["nu", "nu pagamentos"] },
  { id: "picpay", nome: "PicPay", dominio: "picpay.com", aliases: ["pic pay"] },
  { id: "neon", nome: "Neon", dominio: "neon.com.br", aliases: ["banco neon"] },
  { id: "infinitepay", nome: "InfinitePay", dominio: "infinitepay.io", aliases: ["infinite pay", "cloudwalk", "cloud walk"] },
  { id: "inter", nome: "Banco Inter", dominio: "bancointer.com.br", aliases: ["inter"] },
  { id: "c6", nome: "C6 Bank", dominio: "c6bank.com.br", aliases: ["c6"] },
  { id: "original", nome: "Banco Original", dominio: "original.com.br", aliases: ["original"] },
  { id: "pagbank", nome: "PagBank / PagSeguro", dominio: "pagseguro.uol.com.br", aliases: ["pagbank", "pagseguro"] },
  { id: "mercadopago", nome: "Mercado Pago", dominio: "mercadopago.com.br", aliases: ["mercado pago"] },
  { id: "stone", nome: "Stone / Ton", dominio: "stone.com.br", aliases: ["stone", "ton"] },
  { id: "safra", nome: "Banco Safra", dominio: "safra.com.br", aliases: ["safra"] },
  { id: "bmg", nome: "Banco BMG", dominio: "bancobmg.com.br", aliases: ["bmg"] },
  { id: "pan", nome: "Banco Pan", dominio: "bancopan.com.br", aliases: ["pan"] },
  { id: "btg", nome: "BTG Pactual", dominio: "btgpactual.com", aliases: ["btg", "pactual"] },
  { id: "xp", nome: "XP", dominio: "xp.com.br", aliases: ["xp investimentos"] },
  { id: "genial", nome: "Genial Investimentos", dominio: "genialinvestimentos.com.br", aliases: ["genial"] },
  { id: "modal", nome: "Banco Modal", dominio: "bancomodal.com.br", aliases: ["modal"] },
  { id: "rico", nome: "Rico", dominio: "rico.com.vc", aliases: ["rico investimentos"] },
  { id: "clear", nome: "Clear Corretora", dominio: "clear.com.br", aliases: ["clear"] },
  { id: "orama", nome: "Órama", dominio: "orama.com.br", aliases: ["orama"] },
  { id: "sofisa", nome: "Sofisa Direto", dominio: "sofisadireto.com.br", aliases: ["sofisa"] },
  { id: "daycoval", nome: "Banco Daycoval", dominio: "daycoval.com.br", aliases: ["daycoval"] },
  { id: "brb", nome: "BRB", dominio: "brb.com.br", aliases: ["banco de brasilia"] },
  { id: "banestes", nome: "Banestes", dominio: "banestes.com.br", aliases: ["banestes"] },
  { id: "banrisul", nome: "Banrisul", dominio: "banrisul.com.br", aliases: ["banrisul"] },
  { id: "bb", nome: "Banco do Brasil", dominio: "bb.com.br", aliases: ["banco do brasil", "bb"] },
  { id: "caixa", nome: "Caixa Econômica Federal", dominio: "caixa.gov.br", aliases: ["caixa", "cef"] },
  { id: "bradesco", nome: "Bradesco", dominio: "bradesco.com.br", aliases: ["banco bradesco"] },
  { id: "itau", nome: "Itaú Unibanco", dominio: "itau.com.br", aliases: ["itau", "unibanco"] },
  { id: "santander", nome: "Santander", dominio: "santander.com.br", aliases: ["banco santander"] },
  { id: "sicoob", nome: "Sicoob", dominio: "sicoob.com.br", aliases: ["bancoob"] },
  { id: "sicredi", nome: "Sicredi", dominio: "sicredi.com.br", aliases: ["sicredi"] },
  { id: "bnb", nome: "Banco do Nordeste", dominio: "bnb.gov.br", aliases: ["banco do nordeste"] },
  { id: "basa", nome: "Banco da Amazônia", dominio: "bancoamazonia.com.br", aliases: ["banco da amazonia", "basa"] },
  { id: "abc", nome: "Banco ABC Brasil", dominio: "abcbrasil.com.br", aliases: ["abc brasil"] },
  { id: "rendimento", nome: "Banco Rendimento", dominio: "bancorendimento.com.br", aliases: ["rendimento"] },
  { id: "bs2", nome: "Banco BS2", dominio: "bs2.com", aliases: ["bs2"] },
  { id: "agi", nome: "Agibank", dominio: "agibank.com.br", aliases: ["agibank", "agi"] },
  { id: "digio", nome: "Digio", dominio: "digio.com.br", aliases: ["banco digio"] },
  { id: "next", nome: "Banco Next", dominio: "next.me", aliases: ["next"] },
  { id: "99pay", nome: "99Pay", dominio: "99app.com", aliases: ["99pay", "99 pay"] },
  { id: "iti", nome: "iti Itaú", dominio: "iti.itau", aliases: ["iti"] },
  { id: "ame", nome: "Ame Digital", dominio: "amedigital.com", aliases: ["ame"] },
  { id: "paypal", nome: "PayPal", dominio: "paypal.com", aliases: ["pay pal"] },
];

export const normalizarTexto = (valor: string) => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function encontrarBanco(valor: string) {
  const texto = ` ${normalizarTexto(valor)} `;
  if (!texto.trim()) return undefined;
  return [...BANCOS]
    .sort((a, b) => Math.max(...b.aliases.map((x) => x.length), b.nome.length) - Math.max(...a.aliases.map((x) => x.length), a.nome.length))
    .find((banco) => [banco.nome, ...banco.aliases].some((alias) => texto.includes(` ${normalizarTexto(alias)} `)));
}

export const logoBancoUrl = (banco: Banco) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(banco.dominio)}&sz=128`;
