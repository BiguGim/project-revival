import { describe, expect, it } from "vitest";
import { anosDisponiveis, declaracaoAnual, textoDeclaracao } from "../lib/declaracao";

const clientes = [{ id: "a", nome: "Ana Souza", responsavel: "Maria Souza" }, { id: "b", nome: "Bruno Lima", responsavel: "Carla Lima" }];
const pag = (id: string, cliente: string, aluno: string, valor: number, data: string, status = "pago") => ({ id, cliente, aluno, valor, data, status, tipo: "pix" });

describe("declaração anual de quitação", () => {
  const pagamentos = [
    pag("1", "Maria Souza", "Ana Souza", 130, "2026-03-10"),
    pag("2", "Maria Souza", "Ana Souza", 130.5, "2026-01-10"),
    pag("3", "Maria Souza", "Ana Souza", 130, "2025-12-10"),
    pag("4", "Maria Souza", "Ana Souza", 130, "2026-04-10", "pendente"),
    pag("5", "Carla Lima", "Bruno Lima", 200, "2026-02-10"),
  ];
  it("soma só os pagamentos quitados do aluno dentro do ano-calendário", () => {
    const d = declaracaoAnual(clientes[0]!, pagamentos, clientes, 2026);
    expect(d.itens.map((i) => i.id)).toEqual(["2", "1"]);
    expect(d.total).toBe(260.5);
  });
  it("ano sem pagamento dá total zero", () => {
    expect(declaracaoAnual(clientes[1]!, pagamentos, clientes, 2025)).toEqual({ itens: [], total: 0 });
  });
  it("oferece o ano atual, o anterior e os anos com pagamento", () => {
    expect(anosDisponiveis([{ data: "2023-05-01" }], 2026)).toEqual([2026, 2025, 2023]);
  });
  it("o texto traz responsável, aluno, ano e total por extenso", () => {
    const t = textoDeclaracao({ empresa: "Instituto", cnpj: "00.000.000/0001-00", responsavel: "Maria Souza", documento: "123", aluno: "Ana Souza", ano: 2026, total: 260.5 });
    expect(t).toContain("**Maria Souza**, CPF/CNPJ nº 123,");
    expect(t).toContain("ano-calendário de 2026");
    expect(t).toContain("duzentos e sessenta reais e cinquenta centavos");
  });
});
