import { describe, expect, it } from "vitest";
import { encontrarBanco, logoBancoUrl } from "@/lib/bancos";
import { DADOS_PIX_VAZIOS, carteiraPorTitular, nomeCarteiraDoTitular, normalizarDadosPix, temDadosPix } from "@/lib/pix";

describe("dados bancários do PIX", () => {
  it("reconhece bancos digitais mesmo com a razão social no comprovante", () => {
    expect(encontrarBanco("NU PAGAMENTOS S.A.")?.nome).toBe("Nubank");
    expect(encontrarBanco("Banco Itaú Unibanco")?.dominio).toBe("itau.com.br");
    expect(logoBancoUrl(encontrarBanco("InfinitePay")!)).toContain("infinitepay.io");
  });

  it("aceita dados vazios sem inventar banco, titular, hora ou transação", () => {
    expect(normalizarDadosPix(null)).toEqual(DADOS_PIX_VAZIOS);
    expect(temDadosPix(DADOS_PIX_VAZIOS)).toBe(false);
  });

  it("seleciona a carteira quando o titular contém o nome do recebedor", () => {
    const carteiras = [{ id: "f", nome: "Flaviane" }, { id: "m", nome: "Melck" }];
    expect(carteiraPorTitular("FLAVIANE SOUSA", carteiras)).toBe("f");
    expect(carteiraPorTitular("MELCK SILVA", carteiras)).toBe("m");
    expect(carteiraPorTitular("OUTRA PESSOA", carteiras)).toBe("");
  });
});

describe("nova carteira pelo titular", () => {
  it("cria o nome da carteira a partir do recebedor sem cadastro", () => {
    expect(nomeCarteiraDoTitular("  MARIA  DA SILVA ")).toBe("Maria da Silva");
    expect(nomeCarteiraDoTitular("")).toBe("");
  });
});
