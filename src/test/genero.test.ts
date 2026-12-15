import { describe, expect, it } from "vitest";
import { contarGeneros, flexionar } from "../lib/genero";
import { MODELO_CONTRATO_PADRAO, preencherContrato, type DadosContrato } from "../lib/contrato";
import { MODELO_PADRAO, preencherModelo } from "../lib/recibo";
import { textoDeclaracao } from "../lib/declaracao";
import { mensagemCobranca } from "../lib/whatsapp";

const frase = "responsável pelo(a) aluno(a) Ana, nascido(a) em 2015. A CONTRATADA prestará ao(à) aluno(a) aulas; faltas do(a) aluno(a) matriculado(a).";

describe("concordância com o gênero do aluno", () => {
  it("aluna: troca todo (a) pelo feminino", () => {
    expect(flexionar(frase, "feminino")).toBe("responsável pela aluna Ana, nascida em 2015. A CONTRATADA prestará à aluna aulas; faltas da aluna matriculada.");
  });
  it("aluno: fica no masculino, sem (a)", () => {
    expect(flexionar(frase, "masculino")).toBe("responsável pelo aluno Ana, nascido em 2015. A CONTRATADA prestará ao aluno aulas; faltas do aluno matriculado.");
  });
  it("outro ou não informado: o texto fica como foi escrito", () => {
    expect(flexionar(frase, "outro")).toBe(frase);
    expect(flexionar(frase, "")).toBe(frase);
  });
  it("respeita maiúsculas e não mexe em Recebi(emos) nem telefone(s)", () => {
    expect(flexionar("O(A) ALUNO(A) — Recebi(emos), telefone(s)", "feminino")).toBe("A ALUNA — Recebi(emos), telefone(s)");
  });
  it("não muda o que fala do responsável ou do professor", () => {
    expect(flexionar("o(a) CONTRATANTE, o(a) responsável e o(a) professor(a) do(a) aluno(a)", "feminino")).toBe("o(a) CONTRATANTE, o(a) responsável e o(a) professor(a) da aluna");
  });
  it("contrato, recibo, declaração e cobrança saem sem (a) para aluna", () => {
    const d: DadosContrato = { aluno: "Ana", responsavel: "Maria", documento: "1", telefones: ["2"], endereco: "Rua A", nascimento: "2015-03-02", ano_letivo: "5º ano", colegio: "Alfa", turma: "15h", servico: "Reforço", valor: 130, vencimento: "2026-12-10", data_matricula: "2026-12-09", empresa: "Instituto", cnpj: "0", endereco_empresa: "Rua B", cidade: "Meriti", emissao: "2026-12-09", genero: "feminino" };
    const contrato = preencherContrato(MODELO_CONTRATO_PADRAO, d);
    expect(contrato).toContain("responsável pela aluna **Ana**, nascida em");
    expect(contrato).not.toContain("(a)");
    const recibo = preencherModelo(MODELO_PADRAO, { cliente: "Maria", aluno: "Ana", valor: 130, tipo: "PIX", data: "2026-11-30", genero: "feminino" });
    expect(recibo).toContain("da aluna matriculada");
    expect(recibo).toContain("Recebi(emos)");
    expect(textoDeclaracao({ empresa: "Instituto", cnpj: "", responsavel: "Maria", documento: "", aluno: "Ana", ano: 2026, total: 10, genero: "masculino" })).toContain("responsável pelo aluno **Ana**");
    expect(mensagemCobranca({ responsavel: "Maria", aluno: "Ana", referencia: "2026-11", vencimento: "2026-11-10", valor: 130, empresa: { nome: "", chavePix: "" }, genero: "feminino" })).toContain("da aluna Ana");
  });
  it("o nome do aluno não é alterado pela concordância", () => {
    expect(preencherModelo("do(a) aluno(a) {aluno}", { cliente: "M", aluno: "Caio(a)", valor: 1, tipo: "PIX", data: "2026-11-30", genero: "feminino" })).toBe("da aluna Caio(a)");
  });
});

describe("contagem do painel", () => {
  it("separa alunos, alunas e os sem gênero informado", () => {
    expect(contarGeneros([{ genero: "masculino" }, { genero: "feminino" }, { genero: "feminino" }, { genero: "" }, { genero: "outro" }])).toEqual({ alunos: 1, alunas: 2, outros: 2 });
  });
});
