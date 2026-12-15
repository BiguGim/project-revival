import { describe, expect, it } from "vitest";
import { pagamentoTemRecebedor, resumoCarteiras } from "@/lib/carteiras";

const carteiras = [
  { id: "f", nome: "Flaviane" },
  { id: "m", nome: "Melck" },
];

describe("carteiras de recebimento", () => {
  it("soma Flaviane e Melck exatamente no total recebido", () => {
    const r = resumoCarteiras([
      { valor: 120.5, status: "pago", carteira_id: "f" },
      { valor: 79.5, status: "pago", carteira_id: "m" },
      { valor: 500, status: "pendente", carteira_id: "f" },
    ], carteiras);
    expect(r.total).toBe(200);
    expect(r.porCarteira).toEqual({ f: 120.5, m: 79.5 });
    expect(Object.values(r.porCarteira).reduce((a, v) => a + v, 0)).toBe(r.total);
  });

  it("inclui novas carteiras no total sem perder os valores anteriores", () => {
    const r = resumoCarteiras([
      { valor: 100, status: "pago", carteira_id: "f" },
      { valor: 50, status: "pago", carteira_id: "m" },
      { valor: 25, status: "pago", carteira_id: "nova" },
    ], [...carteiras, { id: "nova", nome: "Outra carteira" }]);
    expect(r.porCarteira["nova"]).toBe(25);
    expect(Object.values(r.porCarteira).reduce((a, v) => a + v, 0)).toBe(175);
    expect(r.total).toBe(175);
  });

  it("exige a escolha de quem recebeu", () => {
    expect(pagamentoTemRecebedor(null)).toBe(false);
    expect(pagamentoTemRecebedor("")).toBe(false);
    expect(pagamentoTemRecebedor("f")).toBe(true);
  });
});

import { mesesComPagamentos, pagamentosDoMes } from "../lib/carteiras";
describe("fechamento por mês", () => {
  const ps = [{ data: "2026-11-05" }, { data: "2026-12-01" }, { data: "2026-11-30" }];
  it("lista os meses do mais recente ao mais antigo, sem repetir", () => expect(mesesComPagamentos(ps)).toEqual(["2026-12", "2026-11"]));
  it("filtra só o mês escolhido", () => expect(pagamentosDoMes(ps, "2026-11")).toHaveLength(2));
  it("sem mês, mantém todos", () => expect(pagamentosDoMes(ps, "")).toHaveLength(3));
});
