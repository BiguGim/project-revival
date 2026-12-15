import { describe, expect, it } from "vitest";
import { pagamentoDuplicado } from "@/lib/pix";

const pix = (transacao: string) => ({ pagador: {}, recebedor: {}, hora: "", transacao });
const registros = [
  { id: "a", dados_pix: pix("E12345678 2026-ABC") },
  { id: "b", dados_pix: pix("") },
];

describe("pagamentoDuplicado", () => {
  it("encontra pagamento anterior com o mesmo ID de transação, ignorando espaços, pontuação e maiúsculas", () => {
    expect(pagamentoDuplicado("e123456782026abc", registros)?.id).toBe("a");
  });
  it("não acusa quando a transação é diferente ou vazia", () => {
    expect(pagamentoDuplicado("E999", registros)).toBeNull();
    expect(pagamentoDuplicado("", registros)).toBeNull();
  });
  it("ignora o próprio pagamento ao editar", () => {
    expect(pagamentoDuplicado("E12345678 2026-ABC", registros, "a")).toBeNull();
  });
});
