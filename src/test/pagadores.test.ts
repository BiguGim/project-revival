import { describe, expect, it } from "vitest";
import { alunosDoPagador, pagadorNovo } from "@/lib/pagadores";

const alunos = [
  { id: "1", nome: "Ana", responsavel: "Maria Souza" },
  { id: "2", nome: "Pedro", responsavel: "Maria Souza" },
  { id: "3", nome: "Lia", responsavel: "Carla" },
];
const pagadores = [{ cliente_id: "3", nome: "José Avô" }];

describe("vínculo pagador ↔ aluno", () => {
  it("acha o aluno pelo pagador cadastrado, sem ligar para acento ou maiúscula", () => {
    expect(alunosDoPagador("JOSE AVO", pagadores, alunos).map((a) => a.nome)).toEqual(["Lia"]);
  });
  it("acha pelo responsável padrão e devolve irmãos juntos", () => {
    expect(alunosDoPagador("maria souza", pagadores, alunos).map((a) => a.nome)).toEqual(["Ana", "Pedro"]);
  });
  it("não acha ninguém para nome desconhecido ou vazio", () => {
    expect(alunosDoPagador("Fulano", pagadores, alunos)).toEqual([]);
    expect(alunosDoPagador("", pagadores, alunos)).toEqual([]);
  });
  it("só considera novo o pagador ainda não ligado ao aluno", () => {
    expect(pagadorNovo("Tio Rui", alunos[2]!, pagadores)).toBe(true);
    expect(pagadorNovo("José Avô", alunos[2]!, pagadores)).toBe(false);
    expect(pagadorNovo("Carla", alunos[2]!, pagadores)).toBe(false);
  });
});
