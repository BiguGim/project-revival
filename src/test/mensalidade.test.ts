import { describe, expect, it } from "vitest";
import { adicionarAnoSeguinte, adicionarProximoMes, alternarMes, mesesAteDezembroSeguinte, nomeMes, proximosMeses, vencimentoPadrao } from "../lib/mensalidade";

describe("cobrança mensal do cliente", () => {
  it("lista os meses um após o outro, virando o ano", () => {
    expect(proximosMeses("2026-11", 3)).toEqual(["2026-11", "2026-12", "2027-01"]);
    expect(nomeMes("2026-12")).toBe("Dezembro de 2026");
  });
  it("oferece os meses até dezembro do ano seguinte, mesmo quando passa de doze", () => {
    const desdeNov2026 = mesesAteDezembroSeguinte("2026-11");
    expect(desdeNov2026).toHaveLength(14);
    expect(desdeNov2026[0]).toBe("2026-11");
    expect(desdeNov2026.at(-1)).toBe("2027-12");
    const desdeMar2027 = mesesAteDezembroSeguinte("2027-03");
    expect(desdeMar2027).toHaveLength(22);
    expect(desdeMar2027.at(-1)).toBe("2028-12");
  });
  it("adiciona o ano seguinte inteiro sem duplicar ou mudar vencimentos existentes", () => {
    const existente = [{ mes: "2027-01", vencimento: "2027-01-05" }];
    const todos = adicionarAnoSeguinte(existente, "2026-11", 10);
    expect(todos).toHaveLength(12);
    expect(todos[0]).toEqual({ mes: "2027-01", vencimento: "2027-01-05" });
    expect(todos.at(-1)).toEqual({ mes: "2027-12", vencimento: "2027-12-10" });
    expect(adicionarAnoSeguinte(todos, "2026-11", 10)).toHaveLength(12);
  });
  it("adiciona apenas o próximo mês ainda não marcado", () => {
    const primeiro = adicionarProximoMes([], "2026-11", 10);
    expect(primeiro).toEqual([{ mes: "2026-11", vencimento: "2026-11-10" }]);
    const segundo = adicionarProximoMes(primeiro, "2026-11", 10);
    expect(segundo.map((m) => m.mes)).toEqual(["2026-11", "2026-12"]);
    expect(adicionarProximoMes(segundo, "2026-11", 10).at(-1)?.mes).toBe("2027-01");
  });
  it("usa o dia de vencimento escolhido, sem passar do fim do mês", () => {
    expect(vencimentoPadrao("2026-12", 10)).toBe("2026-12-10");
    expect(vencimentoPadrao("2027-02", 31)).toBe("2027-02-28");
  });
  it("cada clique adiciona o mês e outro clique tira", () => {
    const um = alternarMes([], "2027-01", 10);
    const dois = alternarMes(um, "2026-12", 10);
    expect(dois).toEqual([{ mes: "2026-12", vencimento: "2026-12-10" }, { mes: "2027-01", vencimento: "2027-01-10" }]);
    expect(alternarMes(dois, "2027-01", 10)).toEqual([{ mes: "2026-12", vencimento: "2026-12-10" }]);
  });
});
