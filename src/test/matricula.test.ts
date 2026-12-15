import { describe, expect, it } from "vitest";
import { cadastradoEm, diaDaSemana } from "@/lib/matricula";

describe("matrícula", () => {
  it("mostra o dia da semana da data da matrícula", () => {
    expect(diaDaSemana("2026-12-08")).toBe("terça-feira");
    expect(diaDaSemana("2026-12-13")).toBe("domingo");
  });
  it("não mostra dia da semana para data vazia ou inválida", () => {
    expect(diaDaSemana("")).toBe("");
    expect(diaDaSemana("2026-02-31")).toBe("");
  });
  it("mostra dia da semana, data e hora do cadastro", () => {
    expect(cadastradoEm(new Date(2026, 11, 8, 22, 17))).toBe("terça-feira, 08/12/2026 às 22:17");
  });
});
