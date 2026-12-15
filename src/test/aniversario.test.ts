import { describe, expect, it } from "vitest";
import { aniversarioEm, aniversariantes } from "@/lib/aniversario";

describe("lembrete de aniversário", () => {
  it("no dia do aniversário avisa 'hoje' com a idade", () => {
    expect(aniversarioEm("2016-12-03", "2026-12-03")).toEqual({ quando: "hoje", idade: 10 });
  });
  it("um dia antes avisa 'amanha'", () => {
    expect(aniversarioEm("2016-12-04", "2026-12-03")).toEqual({ quando: "amanha", idade: 10 });
    expect(aniversarioEm("2015-01-01", "2026-12-31")).toEqual({ quando: "amanha", idade: 12 });
  });
  it("depois que passa, e nos outros dias, some", () => {
    expect(aniversarioEm("2016-12-02", "2026-12-03")).toBeNull();
    expect(aniversarioEm("2016-12-05", "2026-12-03")).toBeNull();
    expect(aniversarioEm(null, "2026-12-03")).toBeNull();
  });
  it("quem nasceu em 29/02 comemora em 28/02 nos anos comuns", () => {
    expect(aniversarioEm("2016-02-29", "2027-02-28")?.quando).toBe("hoje");
    expect(aniversarioEm("2016-02-29", "2028-02-29")?.quando).toBe("hoje");
  });
  it("lista só quem faz hoje ou amanhã, os de hoje primeiro", () => {
    const r = aniversariantes([
      { id: "1", nome: "Bia", data_nascimento: "2015-12-04" },
      { id: "2", nome: "Caio", data_nascimento: "2014-12-03" },
      { id: "3", nome: "Duda", data_nascimento: "2014-06-10" },
      { id: "4", nome: "Edu", data_nascimento: null },
    ], "2026-12-03");
    expect(r.map((x) => [x.nome, x.quando])).toEqual([["Caio", "hoje"], ["Bia", "amanha"]]);
  });
});
