import { describe, expect, it } from "vitest";
import { EMPRESA_VAZIA, dadosEmpresaParaSalvar } from "@/lib/empresa";

describe("cadastro da empresa", () => {
  it("permite salvar sem logo, CNPJ ou qualquer outro dado preenchido", () => {
    expect(dadosEmpresaParaSalvar(EMPRESA_VAZIA)).toEqual(EMPRESA_VAZIA);
  });

  it("organiza os textos sem exigir CNPJ ou razão social", () => {
    const salvo = dadosEmpresaParaSalvar({ ...EMPRESA_VAZIA, nome_fantasia: "  Passo a Passo  ", estado: " sp " });

    expect(salvo.nome_fantasia).toBe("Passo a Passo");
    expect(salvo.estado).toBe("SP");
    expect(salvo.cnpj).toBe("");
    expect(salvo.razao_social).toBe("");
  });
});
