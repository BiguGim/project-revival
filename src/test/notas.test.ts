import { describe, expect, it } from "vitest";
import { OPCOES_NOTA, adicionarAvaliacao, adicionarPeriodo, boletimInicial, definirNota, lerNota, mediaAnual, mediaPeriodo, normalizarBoletim, trocarTipo } from "../lib/notas";

describe("notas por bimestre ou trimestre", () => {
  it("começa com o 1º bimestre e Teste, Prova / AV1 e Trabalhos", () => {
    const b = boletimInicial();
    expect(b.periodos.map((p) => p.nome)).toEqual(["1º Bimestre"]);
    expect(b.avaliacoes).toEqual(["Teste", "Prova / AV1", "Trabalhos"]);
    expect(boletimInicial("trimestre").periodos[0]?.nome).toBe("1º Trimestre");
  });
  it("os pontos prontos vão de 0,5 em 0,5 até 10", () => {
    expect(OPCOES_NOTA.slice(0, 3)).toEqual([0, 0.5, 1]);
    expect(OPCOES_NOTA.at(-1)).toBe(10);
    expect(OPCOES_NOTA).toHaveLength(21);
  });
  it("aceita nota quebrada como 8,6 e recusa fora de 0 a 10", () => {
    expect(lerNota("8,6")).toBe(8.6);
    expect(lerNota("10")).toBe(10);
    expect(lerNota("10,5")).toBeNull();
    expect(lerNota("-1")).toBeNull();
    expect(lerNota("abc")).toBeNull();
    expect(lerNota("")).toBeNull();
  });
  it("a média do período é aritmética e ignora avaliação sem nota", () => {
    expect(mediaPeriodo([8, 9, 10])).toBe(9);
    expect(mediaPeriodo([8.6, 7.5, null])).toBe(8.05);
    expect(mediaPeriodo([null, null])).toBeNull();
  });
  it("acrescenta o próximo período ao lado e uma nova avaliação em todos", () => {
    let b = adicionarPeriodo(boletimInicial());
    expect(b.periodos.map((p) => p.nome)).toEqual(["1º Bimestre", "2º Bimestre"]);
    b = adicionarAvaliacao(b, "Simulado");
    expect(b.periodos.every((p) => p.notas.length === 4)).toBe(true);
  });
  it("calcula a média do ano pelas médias dos períodos com nota", () => {
    let b = adicionarPeriodo(adicionarPeriodo(boletimInicial()));
    b = definirNota(definirNota(b, 0, 0, 8), 0, 1, 6);
    b = definirNota(b, 1, 0, 9);
    expect(mediaAnual(b)).toBe(8);
  });
  it("troca para trimestre renomeando os períodos padrão", () => {
    expect(trocarTipo(adicionarPeriodo(boletimInicial()), "trimestre").periodos.map((p) => p.nome)).toEqual(["1º Trimestre", "2º Trimestre"]);
  });
  it("normaliza o que vem vazio ou torto do banco", () => {
    expect(normalizarBoletim({})).toEqual(boletimInicial());
    expect(normalizarBoletim({ tipo: "trimestre", avaliacoes: ["Prova"], periodos: [{ nome: "", notas: [11, 7] }] })).toEqual({ tipo: "trimestre", avaliacoes: ["Prova"], periodos: [{ nome: "1º Trimestre", notas: [null] }] });
  });
});
