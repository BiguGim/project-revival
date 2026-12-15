import { flexionar, type Genero } from "@/lib/genero";
import { dataExtenso, valorPorExtenso } from "@/lib/recibo";

/** Modelo inicial do contrato; a dona edita o texto na aba "Modelo do texto". */
export const MODELO_CONTRATO_PADRAO = `**CONTRATADA:** **{empresa}**, inscrita no CNPJ sob o nº {cnpj}, com sede em {endereco_empresa}.
**CONTRATANTE:** **{responsavel}**, CPF/CNPJ nº {documento}, residente em {endereco}, telefone(s) {telefones}, responsável pelo(a) aluno(a) **{aluno}**, nascido(a) em {nascimento}, cursando {ano_letivo} no colégio {colegio}.
**CLÁUSULA 1ª – DO OBJETO.** A CONTRATADA prestará ao(à) aluno(a) serviços de **{servico}**, com acompanhamento das atividades escolares, no horário **{turma}**, a partir de {data_matricula}.
**CLÁUSULA 2ª – DO VALOR E DO PAGAMENTO.** O CONTRATANTE pagará mensalidade de **{valor}** ({valor_extenso}), com vencimento todo dia **{dia_vencimento}** de cada mês, por PIX, cartão ou dinheiro, mediante recibo.
**CLÁUSULA 3ª – DO ATRASO.** O pagamento após o vencimento poderá ser cobrado pela CONTRATADA, e a permanência do(a) aluno(a) depende da regularidade das mensalidades.
**CLÁUSULA 4ª – DAS FALTAS.** As faltas do(a) aluno(a) não dão direito a desconto nem a reposição de aulas, salvo acordo prévio entre as partes.
**CLÁUSULA 5ª – DAS OBRIGAÇÕES DO CONTRATANTE.** Manter os dados de contato atualizados, respeitar os horários de entrada e saída e enviar o material escolar necessário às atividades.
**CLÁUSULA 6ª – DA RESCISÃO.** Qualquer das partes poderá encerrar este contrato mediante aviso com 30 (trinta) dias de antecedência, permanecendo devidas as mensalidades vencidas até a data do encerramento.
**CLÁUSULA 7ª – DO FORO.** Fica eleito o foro da comarca de {cidade} para resolver as questões deste contrato.
E, por estarem de acordo, as partes assinam o presente contrato em duas vias de igual teor.`;

export type DadosContrato = {
  aluno: string;
  responsavel: string;
  documento: string;
  telefones: string[];
  endereco: string;
  nascimento: string | null;
  ano_letivo: string;
  colegio: string;
  turma: string;
  servico: string;
  valor: number;
  /** Primeiro vencimento marcado ("AAAA-MM-DD"), de onde sai o dia do vencimento. */
  vencimento: string;
  data_matricula: string | null;
  empresa: string;
  cnpj: string;
  endereco_empresa: string;
  cidade: string;
  emissao: string;
  /** Gênero do aluno: troca "aluno(a)" por "aluno" ou "aluna" no texto. */
  genero?: Genero | null;
};

const LACUNA = "______________";
const ou = (v: string) => v.trim() || LACUNA;
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Junta as partes de um endereço numa linha só, pulando o que está vazio. */
export function enderecoEmLinha(e: { endereco?: string; numero?: string; complemento?: string; bairro?: string; cidade?: string; estado?: string; cep?: string } | null | undefined): string {
  if (!e) return "";
  const rua = [e.endereco, e.numero].map((x) => (x ?? "").trim()).filter(Boolean).join(", ");
  const cidade = [e.cidade, e.estado].map((x) => (x ?? "").trim()).filter(Boolean).join("/");
  const cep = (e.cep ?? "").trim();
  return [rua, (e.complemento ?? "").trim(), (e.bairro ?? "").trim(), cidade, cep ? `CEP ${cep}` : ""].filter(Boolean).join(", ");
}

/** Troca os campos entre chaves pelos dados do aluno, do responsável e da empresa; o que falta vira uma lacuna para preencher à mão. */
export function preencherContrato(modelo: string, d: DadosContrato): string {
  const responsavel = d.responsavel.trim() || d.aluno;
  const dia = d.vencimento ? String(Number(d.vencimento.slice(8, 10))) : "";
  const campos: Record<string, string> = {
    aluno: ou(d.aluno),
    responsavel: ou(responsavel),
    documento: ou(d.documento),
    telefones: ou(d.telefones.map((t) => t.trim()).filter(Boolean).join(" / ")),
    endereco: ou(d.endereco),
    nascimento: d.nascimento ? dataExtenso(d.nascimento) : LACUNA,
    ano_letivo: ou(d.ano_letivo),
    colegio: ou(d.colegio),
    turma: ou(d.turma),
    servico: ou(d.servico),
    valor: d.valor > 0 ? brl(d.valor) : `R$ ${LACUNA}`,
    valor_extenso: d.valor > 0 ? valorPorExtenso(d.valor) : LACUNA,
    dia_vencimento: dia && dia !== "0" && dia !== "NaN" ? dia : "____",
    data_matricula: d.data_matricula ? dataExtenso(d.data_matricula) : LACUNA,
    empresa: ou(d.empresa),
    cnpj: ou(d.cnpj),
    endereco_empresa: ou(d.endereco_empresa),
    cidade: ou(d.cidade),
    data_emissao: dataExtenso(d.emissao),
  };
  return flexionar(modelo, d.genero).replace(/\{(\w+)\}/g, (tudo, chave: string) => campos[chave] ?? tudo);
}
