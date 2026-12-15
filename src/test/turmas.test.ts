import { describe, it, expect } from "vitest";
import { duracao, periodoDe, resumoTurmas, rotuloHorario, temVaga, vagasLivres, validarHorario } from "@/lib/turmas";

const H = ["09h30 às 11h00", "13h00 às 15h00", "15h00 às 17h00", "17h00 às 19h00"];

describe("resumoTurmas", () => {
  it("conta alunos e soma mensalidades por horário cadastrado, com total mensal e anual", () => {
    const r = resumoTurmas([
      { turma: H[0]!, mensalidade: { valor: 200 } },
      { turma: H[0]!, mensalidade: { valor: 150 } },
      { turma: H[3]!, mensalidade: null },
      { turma: "", mensalidade: { valor: 100 } },
      { turma: "horário apagado", mensalidade: null },
    ], H);
    expect(r.total).toBe(5);
    expect(r.turmas[0]).toEqual({ turma: H[0], alunos: 2, mensal: 350 });
    expect(r.turmas[3]?.alunos).toBe(1);
    expect(r.semTurma.alunos).toBe(2);
    expect(r.mensal).toBe(450);
    expect(r.anual).toBe(5400);
  });
});

describe("períodos", () => {
  it("manhã é antes das 12h", () => {
    expect(periodoDe("09:30")).toBe("manha");
    expect(periodoDe("11:59")).toBe("manha");
  });
  it("tarde vai até antes das 17h", () => {
    expect(periodoDe("13:00")).toBe("tarde");
    expect(periodoDe("15:00")).toBe("tarde");
    expect(periodoDe("16:59")).toBe("tarde");
  });
  it("noite é das 17h em diante", () => {
    expect(periodoDe("17:00")).toBe("noite");
    expect(periodoDe("19:30")).toBe("noite");
  });
});

describe("horários", () => {
  it("monta o nome do horário e a duração", () => {
    expect(rotuloHorario("09:30", "11:00")).toBe("09h30 às 11h00");
    expect(duracao("09:30", "11:00")).toBe("1h30");
    expect(duracao("13:00", "15:00")).toBe("2h");
  });
  it("recusa fim antes do início, horário repetido e campos vazios", () => {
    expect(validarHorario("10:00", "09:00", [])).toMatch(/depois do início/);
    expect(validarHorario("09:30", "11:00", H)).toMatch(/já está cadastrado/);
    expect(validarHorario("", "11:00", [])).toMatch(/Informe/);
    expect(validarHorario("19:00", "21:00", H)).toBeNull();
  });
  it("só aceita aluno enquanto houver vaga", () => {
    expect(temVaga(null, 50)).toBe(true);
    expect(temVaga(10, 9)).toBe(true);
    expect(temVaga(10, 10)).toBe(false);
    expect(vagasLivres(10, 7)).toBe(3);
    expect(vagasLivres(null, 7)).toBeNull();
  });
});
