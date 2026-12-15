import { describe, expect, it } from "vitest";
import { CATEGORIAS_PADRAO, categoriasDisponiveis, mesVizinho, resumoDoMes, totalPorCategoria, validarDespesa } from "../lib/despesas";

const pagamentos = [
  { valor: 130, data: "2026-12-05", status: "pago" },
  { valor: "130.50", data: "2026-12-20", status: "pago" },
  { valor: 500, data: "2026-12-10", status: "pendente" },
  { valor: 90, data: "2026-11-30", status: "pago" },
];
const despesas = [
  { categoria: "Aluguel", valor: 100, data: "2026-12-01" },
  { categoria: "Lanches", valor: "20.25", data: "2026-12-03" },
  { categoria: "Lanches", valor: 10, data: "2026-12-15" },
  { categoria: "Internet", valor: 99, data: "2026-11-10" },
];

describe("despesas", () => {
  it("saldo líquido do mês = total recebido − total de despesas", () => {
    expect(resumoDoMes(pagamentos, despesas, "2026-12")).toEqual({ recebido: 260.5, despesas: 130.25, saldo: 130.25 });
  });
  it("pagamento a receber não entra no recebido e o saldo pode ficar negativo", () => {
    expect(resumoDoMes(pagamentos, despesas, "2026-11")).toEqual({ recebido: 90, despesas: 99, saldo: -9 });
  });
  it("soma as despesas do mês por tipo, do maior para o menor", () => {
    expect(totalPorCategoria(despesas, "2026-12")).toEqual([{ categoria: "Aluguel", total: 100 }, { categoria: "Lanches", total: 30.25 }]);
  });
  it("traz os tipos comuns prontos e acrescenta os criados pela dona, sem repetir", () => {
    for (const c of ["Material escolar", "Lanches", "Internet", "Aluguel"]) expect(CATEGORIAS_PADRAO).toContain(c);
    expect(categoriasDisponiveis(["aluguel", "Marketing", " Marketing ", ""])).toEqual([...CATEGORIAS_PADRAO, "Marketing"]);
  });
  it("exige tipo, valor maior que zero e data", () => {
    expect(validarDespesa({ categoria: "Aluguel", valor: 10, data: "2026-12-01" })).toEqual([]);
    expect(validarDespesa({ categoria: " ", valor: 0, data: "" })).toHaveLength(3);
  });
  it("anda entre os meses virando o ano", () => {
    expect(mesVizinho("2026-12", 1)).toBe("2027-01");
    expect(mesVizinho("2026-01", -1)).toBe("2025-12");
  });
});
