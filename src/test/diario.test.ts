import { describe, expect, it } from "vitest";
import { diasDoMes, diaAtivo, referencia, rotuloTurmaDiario, totais } from "@/lib/diario";

describe("diário de frequência", () => {
  const dez = diasDoMes("2026-12");
  it("tem todos os dias corridos do mês", () => expect(dez).toHaveLength(31));
  it("classifica dias da semana (1/12/2026 é terça)", () => {
    expect(dez[0]!.tipo).toBe("letivo");
    expect(dez[3]!.tipo).toBe("sexta");
    expect(dez[4]!.tipo).toBe("sabado");
    expect(dez[5]!.tipo).toBe("domingo");
  });
  it("sexta só conta quando ativada", () => {
    expect(diaAtivo(dez[3]!, [])).toBe(false);
    expect(diaAtivo(dez[3]!, [4])).toBe(true);
    expect(diaAtivo(dez[4]!, [5])).toBe(false);
  });
  it("totais ignoram fins de semana e sextas inativas", () => {
    // dezembro/2026: 19 dias de seg a qui
    expect(totais(dez, [], [1, 2])).toEqual({ presencas: 17, faltas: 2, pctPresenca: 89.5, pctAusencia: 10.5 });
    expect(totais(dez, [4], [4]).faltas).toBe(1);
    expect(totais(dez, [], [4, 5]).faltas).toBe(0);
  });
  it("referência e turma", () => {
    expect(referencia("2026-12")).toBe("DEZEMBRO/2026");
    expect(rotuloTurmaDiario("Tarde 1", "15:00", "17:00")).toBe("Tarde 1 (15h às 17h)");
  });
});
