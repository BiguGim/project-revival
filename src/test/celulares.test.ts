import { describe, expect, it } from "vitest";
import { adicionarCelular, celularesIniciais, celularesParaSalvar } from "@/lib/celulares";

describe("celulares dos responsáveis", () => {
  it("começa com Celular Responsável 1", () => {
    expect(celularesIniciais([])).toEqual([{ nome: "Celular Responsável 1", numero: "" }]);
  });
  it("aproveita o celular antigo do cadastro", () => {
    expect(celularesIniciais(null, "11 99999-0000")).toEqual([{ nome: "Celular Responsável 1", numero: "11 99999-0000" }]);
  });
  it("cada clique adiciona o próximo número", () => {
    const tres = adicionarCelular(adicionarCelular(celularesIniciais([])));
    expect(tres.map((c) => c.nome)).toEqual(["Celular Responsável 1", "Celular Responsável 2", "Celular Responsável 3"]);
  });
  it("mantém o nome real do responsável e descarta linhas sem número", () => {
    expect(celularesParaSalvar([{ nome: "Mãe - Ana", numero: " 11 98888-1111 " }, { nome: "Celular Responsável 2", numero: "" }, { nome: " ", numero: "11 97777-2222" }]))
      .toEqual([{ nome: "Mãe - Ana", numero: "11 98888-1111" }, { nome: "Celular Responsável 3", numero: "11 97777-2222" }]);
  });
});
