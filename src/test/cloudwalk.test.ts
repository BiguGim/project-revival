import { describe, expect, it } from "vitest";
import { normalizarDadosPix } from "@/lib/pix";
import { encontrarBanco } from "@/lib/bancos";

describe("CloudWalk é InfinitePay", () => {
  it("guarda o banco do pagador ou recebedor CloudWalk como InfinitePay", () => {
    const d = normalizarDadosPix({ pagador: { banco: "CLOUDWALK IP LTDA" }, recebedor: { banco: "", titular: "Cloud Walk Instituição de Pagamento" } });
    expect(d.pagador.banco).toBe("InfinitePay");
    expect(d.recebedor.banco).toBe("InfinitePay");
  });
  it("mantém outros bancos e reconhece CloudWalk no catálogo", () => {
    expect(normalizarDadosPix({ pagador: { banco: "Nubank" } }).pagador.banco).toBe("Nubank");
    expect(encontrarBanco("CloudWalk")?.id).toBe("infinitepay");
  });
});
