import { describe, expect, it } from "vitest";
import { dataInicialRegistro, dataPertenceAoMes, filtrarAlunos, ultimoDiaMes } from "../lib/pedagogico";

describe("acompanhamento pedagógico", () => {
  it("pesquisa por parte do nome, sem diferenciar acentos e maiúsculas", () => {
    const alunos = [{ nome: "João Pedro" }, { nome: "Maria Clara" }, { nome: "JOSEFA" }];
    expect(filtrarAlunos(alunos, "joao").map((a) => a.nome)).toEqual(["João Pedro"]);
    expect(filtrarAlunos(alunos, "jose").map((a) => a.nome)).toEqual(["JOSEFA"]);
    expect(filtrarAlunos(alunos, "")).toHaveLength(3);
  });

  it("limita o registro diário ao mês aberto na ficha", () => {
    expect(ultimoDiaMes("2027-02")).toBe("2027-02-28");
    expect(dataPertenceAoMes("2027-02-10", "2027-02")).toBe(true);
    expect(dataPertenceAoMes("2027-03-01", "2027-02")).toBe(false);
    expect(dataInicialRegistro("2026-12", new Date(2026, 11, 9))).toBe("2026-12-09");
    expect(dataInicialRegistro("2027-01", new Date(2026, 11, 9))).toBe("2027-01-01");
  });
});

import { mensagemFicha } from "@/lib/pedagogico";
describe("mensagemFicha", () => {
  it("monta o resumo com matérias, desenvolvimento e estudos em ordem", () => {
    const m = mensagemFicha({ aluno: "Ana", responsavel: "Maria", mesExtenso: "março de 2026", escola: "Instituto", dificuldades: ["Matemática"], facilidades: ["Português"], desenvolvimento: "Participativa.", estudos: [{ data: "2026-03-10", materia: "Matemática", assunto: "Frações" }, { data: "2026-03-02", materia: "Português", assunto: "Leitura" }] });
    expect(m).toContain("Olá, Maria!");
    expect(m).toContain("*Mais dificuldade:* Matemática");
    expect(m.indexOf("02/03")).toBeLessThan(m.indexOf("10/03"));
  });
  it("omite seções vazias", () => {
    const m = mensagemFicha({ aluno: "Ana", mesExtenso: "março", dificuldades: [], facilidades: [], desenvolvimento: " ", estudos: [] });
    expect(m).not.toContain("dificuldade");
    expect(m).not.toContain("Desenvolvimento");
  });
});
