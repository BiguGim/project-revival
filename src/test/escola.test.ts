import { describe, expect, it } from "vitest";
import { ANOS_LETIVOS, sugerirColegios } from "@/lib/escola";

describe("anos letivos e sugestão de colégio", () => {
  it("tem do 1º ao 9º ano e os três do Ensino Médio", () => {
    expect(ANOS_LETIVOS).toHaveLength(12);
    expect(ANOS_LETIVOS[0]).toBe("1º ano");
    expect(ANOS_LETIVOS[8]).toBe("9º ano");
    expect(ANOS_LETIVOS[11]).toBe("3º ano do Ensino Médio");
  });
  it("sem digitar nada mostra todos os colégios", () => {
    expect(sugerirColegios(["Santa Maria", "Colégio Ágape"], "")).toEqual(["Colégio Ágape", "Santa Maria"]);
  });
  it("ao digitar, sugere ignorando acentos e maiúsculas, começando pelos que iniciam com o texto", () => {
    const nomes = ["Escola Santa Maria", "Santa Mônica", "Colégio Ágape"];
    expect(sugerirColegios(nomes, "san")).toEqual(["Santa Mônica", "Escola Santa Maria"]);
    expect(sugerirColegios(nomes, "agape")).toEqual(["Colégio Ágape"]);
    expect(sugerirColegios(nomes, "xyz")).toEqual([]);
  });
});
