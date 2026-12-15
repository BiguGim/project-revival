import { describe, expect, it } from "vitest";
import { valorPorExtenso, preencherModelo, estaAtrasado } from "../lib/recibo";

describe("recibo", () => {
  it("escreve valores por extenso", () => {
    expect(valorPorExtenso(130)).toBe("cento e trinta reais");
    expect(valorPorExtenso(100)).toBe("cem reais");
    expect(valorPorExtenso(1250.5)).toBe("mil duzentos e cinquenta reais e cinquenta centavos");
    expect(valorPorExtenso(2000)).toBe("dois mil reais");
  });
  it("preenche cliente, valor, data e tipo", () => {
    expect(preencherModelo("{cliente}|{valor}|{data}|{tipo}", { cliente: "Beatriz", valor: 130, tipo: "PIX", data: "2026-11-30" }))
      .toBe("Beatriz|R$\u00a0130,00|30 de novembro de 2026|PIX");
  });
  it("recibo cita o responsável e o aluno", () => {
    expect(preencherModelo("{cliente}/{aluno}", { cliente: "Maria", aluno: "Pedro", valor: 1, tipo: "PIX", data: "2026-11-30" })).toBe("Maria/Pedro");
  });
  it("só pendentes com data passada estão atrasados", () => {
    expect(estaAtrasado({ status: "pendente", data: "2026-11-01" }, "2026-11-30")).toBe(true);
    expect(estaAtrasado({ status: "pendente", data: "2026-11-30" }, "2026-11-30")).toBe(false);
    expect(estaAtrasado({ status: "pago", data: "2026-11-01" }, "2026-11-30")).toBe(false);
  });
});

import { preencherModelo as pm2 } from "@/lib/recibo";
describe("recibo completo", () => {
  it("usa o mês do pagamento como referência quando não escolhido", () => {
    expect(pm2("{mes_referencia}", { cliente: "A", valor: 1, tipo: "PIX", data: "2026-12-08" })).toBe("dezembro de 2026");
  });
  it("preenche referência e emissão escolhidas", () => {
    expect(pm2("{mes_referencia} | {data_emissao} | {data}", { cliente: "A", valor: 1, tipo: "PIX", data: "2026-12-08", referencia: "2027-01", emissao: "2026-12-10" })).toBe("janeiro de 2027 | 10 de dezembro de 2026 | 8 de dezembro de 2026");
  });
});
