import { describe, expect, it } from "vitest";
import { parseValor, totalCobranca, validarCobranca, type ClienteCobranca } from "../lib/cobranca";

const cliente = (n: number): ClienteCobranca => ({ id: String(n), nome: `Cliente ${n}` });
const base = { clientes: [cliente(1)], itens: [{ descricao: "Reforço escolar", valor: 120 }], metodos: ["pix" as const], vencimento: "2026-12-10" };

describe("cobrança", () => {
  it("lê valores digitados", () => {
    expect(parseValor("120,00")).toBe(120);
    expect(parseValor("1.250,50")).toBe(1250.5);
    expect(parseValor("R$ 80")).toBe(80);
    expect(parseValor("")).toBe(0);
  });
  it("soma os itens no valor da cobrança", () => {
    expect(totalCobranca([{ descricao: "a", valor: 120 }, { descricao: "b", valor: 30.5 }])).toBe(150.5);
  });
  it("aceita uma cobrança completa", () => {
    expect(validarCobranca(base)).toEqual([]);
  });
  it("permite no máximo 10 clientes", () => {
    expect(validarCobranca({ ...base, clientes: Array.from({ length: 10 }, (_, i) => cliente(i)) })).toEqual([]);
    expect(validarCobranca({ ...base, clientes: Array.from({ length: 11 }, (_, i) => cliente(i)) })).toHaveLength(1);
  });
  it("exige cliente, item, método e vencimento", () => {
    expect(validarCobranca({ clientes: [], itens: [{ descricao: "", valor: 0 }], metodos: [], vencimento: "" })).toHaveLength(4);
  });
});
