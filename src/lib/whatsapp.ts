import { celularesIniciais } from "./celulares";
import { flexionar, lerGenero, type Genero } from "./genero";
import { mesReferenciaExtenso } from "./recibo";

export type ClienteContato = { nome: string; responsavel?: string | null; telefone?: string | null; celular?: string | null; celulares?: unknown; genero?: string | null };
export type EmpresaCobranca = { nome: string; chavePix: string };

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\s/g, " ");
const dataBR = (d: string) => d.split("-").reverse().join("/");
const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Número no formato do WhatsApp (só dígitos, com 55 na frente); vazio quando falta o DDD ou o número é inválido. */
export function numeroWhatsApp(numero: string): string {
  let d = numero.replace(/\D/g, "").replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return d.startsWith("55") && (d.length === 12 || d.length === 13) ? d : "";
}

/** Para quem enviar: o primeiro celular de responsável com número válido; sem nenhum, o telefone do próprio aluno. */
export function contatoCobranca(cliente: ClienteContato): { numero: string; nome: string } {
  const responsavel = (cliente.responsavel ?? "").trim();
  for (const c of celularesIniciais(cliente.celulares, cliente.celular ?? "")) {
    const numero = numeroWhatsApp(c.numero);
    if (numero) return { numero, nome: /^Celular Responsável \d+$/.test(c.nome.trim()) ? responsavel : c.nome.trim() || responsavel };
  }
  return { numero: numeroWhatsApp(cliente.telefone ?? ""), nome: responsavel };
}

/** Acha o cadastro do aluno de um pagamento pelo nome do aluno ou, sem ele, pelo nome de quem paga. */
export function clienteDoPagamento<T extends ClienteContato>(p: { cliente: string; aluno: string }, clientes: T[]): T | undefined {
  const aluno = semAcento(p.aluno), pagador = semAcento(p.cliente);
  return (aluno ? clientes.find((c) => semAcento(c.nome) === aluno) : undefined)
    ?? clientes.find((c) => semAcento(c.nome) === pagador)
    ?? clientes.find((c) => !!c.responsavel && semAcento(c.responsavel) === pagador);
}

export type DadosCobranca = { responsavel: string; aluno: string; referencia: string; vencimento: string; valor: number; empresa: EmpresaCobranca; genero?: Genero | null };

/** Texto educado da cobrança: sempre com mês, vencimento e valor; a chave PIX entra quando está no Cadastro da Empresa. */
export function mensagemCobranca(d: DadosCobranca): string {
  const chave = d.empresa.chavePix.trim();
  return [
    `Olá${d.responsavel.trim() ? `, ${d.responsavel.trim()}` : ""}! Tudo bem?`,
    "",
    `${d.empresa.nome.trim() ? `Aqui é do ${d.empresa.nome.trim()}. ` : ""}Passando para lembrar, com carinho, que a mensalidade de ${mesReferenciaExtenso(d.referencia)}${d.aluno.trim() ? ` ${flexionar("do(a) aluno(a)", d.genero)} ${d.aluno.trim()}` : ""}, no valor de ${brl(d.valor)}, venceu em ${dataBR(d.vencimento)} e ainda consta em aberto.`,
    "",
    ...(chave ? [`Para facilitar, o pagamento pode ser feito por PIX nesta chave: ${chave}`, ""] : []),
    "Se o pagamento já foi feito, por favor desconsidere esta mensagem e, se puder, envie o comprovante por aqui.",
    "",
    "Qualquer dúvida, estou à disposição. Muito obrigado!",
  ].join("\n");
}

/** Link que abre a conversa com o texto pronto; sem número cadastrado, o WhatsApp pede para escolher o contato. */
export function linkCobranca(d: Omit<DadosCobranca, "responsavel"> & { cliente?: ClienteContato | undefined; pagador?: string }): string {
  const contato = d.cliente ? contatoCobranca(d.cliente) : { numero: "", nome: "" };
  const texto = mensagemCobranca({ ...d, genero: lerGenero(d.cliente?.genero), responsavel: contato.nome || (d.pagador ?? "") });
  return `https://wa.me/${contato.numero}?text=${encodeURIComponent(texto)}`;
}
