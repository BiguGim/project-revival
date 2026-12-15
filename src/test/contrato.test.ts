import { describe, expect, it } from "vitest";
import { MODELO_CONTRATO_PADRAO, enderecoEmLinha, preencherContrato, type DadosContrato } from "../lib/contrato";

const dados: DadosContrato = {
  aluno: "Ana Souza", responsavel: "Maria Souza", documento: "123.456.789-00", telefones: ["(21) 99999-0000", "", "(21) 98888-1111"],
  endereco: "Rua A, 10, Centro", nascimento: "2015-03-02", ano_letivo: "5º ano", colegio: "Colégio Alfa", turma: "15h às 17h",
  servico: "Reforço Escolar", valor: 130, vencimento: "2026-12-10", data_matricula: "2026-12-09",
  empresa: "Instituto Passo a Passo", cnpj: "00.000.000/0001-00", endereco_empresa: "Rua B, 20", cidade: "São João de Meriti", emissao: "2026-12-09",
};

describe("contrato de matrícula", () => {
  it("preenche os dados do responsável, do aluno e da mensalidade", () => {
    const t = preencherContrato("{responsavel} / {aluno} / {telefones} / {valor} ({valor_extenso}) / dia {dia_vencimento} / {data_matricula} / {empresa} {cnpj}", dados);
    expect(t).toContain("Maria Souza / Ana Souza / (21) 99999-0000 / (21) 98888-1111");
    expect(t).toContain("(cento e trinta reais) / dia 10 / 9 de dezembro de 2026 / Instituto Passo a Passo 00.000.000/0001-00");
    expect(t).toMatch(/R\$\s130,00/);
  });
  it("o modelo pronto não deixa nenhum campo entre chaves sem preencher", () => {
    expect(preencherContrato(MODELO_CONTRATO_PADRAO, dados)).not.toMatch(/\{\w+\}/);
  });
  it("deixa uma lacuna para preencher à mão quando o dado falta", () => {
    const t = preencherContrato("{documento} | {valor} | {dia_vencimento} | {nascimento}", { ...dados, documento: "", valor: 0, vencimento: "", nascimento: null });
    expect(t).toBe("______________ | R$ ______________ | ____ | ______________");
  });
  it("sem responsável informado, o próprio aluno é o contratante", () => {
    expect(preencherContrato("{responsavel}", { ...dados, responsavel: "" })).toBe("Ana Souza");
  });
  it("mantém campos desconhecidos como foram escritos", () => {
    expect(preencherContrato("{qualquer_coisa}", dados)).toBe("{qualquer_coisa}");
  });
  it("junta o endereço em uma linha, pulando partes vazias", () => {
    expect(enderecoEmLinha({ endereco: "Rua A", numero: "10", complemento: "", bairro: "Centro", cidade: "Meriti", estado: "RJ", cep: "25500-000" })).toBe("Rua A, 10, Centro, Meriti/RJ, CEP 25500-000");
    expect(enderecoEmLinha(null)).toBe("");
  });
});
