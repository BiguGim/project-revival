import { describe, expect, it } from "vitest";
import { parcelasCarne, valorAtualizado, type Avancado } from "@/lib/cobranca";

const av: Avancado = {
  multa: { ativo: true, tipo: "%", valor: 2 },
  juros: { ativo: true, periodo: "mes", valor: 3 },
  desconto: { ativo: true, tipo: "R$", valor: 10, dias: 5 },
  aviso: { ativo: false, texto: "" },
};

describe("valor atualizado", () => {
  it("soma multa e juros proporcionais aos dias de atraso", () => {
    // 100 + 2% multa + 3% ao mês por 10 dias (1%) = 103
    expect(valorAtualizado(100, "2026-11-01", "2026-11-11", av)).toBe(103);
  });
  it("dá o desconto pagando com antecedência suficiente", () => {
    expect(valorAtualizado(100, "2026-11-20", "2026-11-10", av)).toBe(90);
  });
  it("sem desconto perto do vencimento e sem acréscimo no dia", () => {
    expect(valorAtualizado(100, "2026-11-20", "2026-11-18", av)).toBe(100);
    expect(valorAtualizado(100, "2026-11-20", "2026-11-20", av)).toBe(100);
  });
});

describe("parcelas do carnê", () => {
  it("divide o total e põe os centavos na última", () => {
    const p = parcelasCarne("total", 100, 3, "2026-01-31");
    expect(p.map((x) => x.valor)).toEqual([33.33, 33.33, 33.34]);
    expect(p.map((x) => x.vencimento)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
  });
  it("valor fixo repete o valor em cada parcela", () => {
    expect(parcelasCarne("fixo", 50, 2, "2026-12-10").map((x) => [x.vencimento, x.valor])).toEqual([["2026-12-10", 50], ["2027-01-10", 50]]);
  });
});
