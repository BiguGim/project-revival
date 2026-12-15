import { describe, expect, it } from "vitest";
import { chaveMensalidade, chavePagamento, cobrancasVencidas, mensalidadesAVencer, resumoEnvios, situacaoCobranca } from "@/lib/envios";

const envios = [
  { chave: "pagamento:a", enviada_em: "2026-12-01T15:00:00+00:00" },
  { chave: "pagamento:a", enviada_em: "2026-12-04T15:00:00+00:00" },
  { chave: "pagamento:b", enviada_em: "2026-12-02T15:00:00+00:00" },
];

describe("acompanhar cobranças enviadas", () => {
  it("conta quantas vezes a cobrança foi enviada e guarda a última", () => {
    expect(resumoEnvios(envios, "pagamento:a")).toEqual({ vezes: 2, ultima: "2026-12-04T15:00:00+00:00" });
    expect(resumoEnvios(envios, "pagamento:z")).toEqual({ vezes: 0, ultima: null });
  });
});

describe("cobrança recorrente (lembrete de cobrar de novo)", () => {
  it("quem nunca foi cobrado entra para cobrar hoje", () => {
    expect(situacaoCobranca(envios, "pagamento:z", "2026-12-08", 7).estado).toBe("nunca");
  });
  it("cobrado há menos dias que o intervalo fica aguardando, com a data da próxima cobrança", () => {
    expect(situacaoCobranca(envios, "pagamento:a", "2026-12-08", 7)).toMatchObject({ estado: "aguardando", proxima: "2026-12-11", vezes: 2 });
  });
  it("quando o intervalo passa, volta para cobrar de novo", () => {
    expect(situacaoCobranca(envios, "pagamento:a", "2026-12-11", 7).estado).toBe("cobrar_de_novo");
    expect(situacaoCobranca(envios, "pagamento:b", "2026-12-08", 3).estado).toBe("cobrar_de_novo");
  });
  it("intervalo zero desliga o lembrete", () => {
    expect(situacaoCobranca(envios, "pagamento:a", "2027-01-30", 0)).toMatchObject({ estado: "aguardando", proxima: null });
  });
});

describe("o que está vencido para cobrar", () => {
  const clientes = [
    { id: "c1", nome: "Helena", responsavel: "Priscila", mensalidade: { servico_id: "s", servico: "Reforço", valor: 130, meses: [{ mes: "2026-11", vencimento: "2026-11-05" }, { mes: "2026-12", vencimento: "2026-12-05" }, { mes: "2027-01", vencimento: "2027-01-05" }] } },
    { id: "c2", nome: "Caio", mensalidade: null },
  ];
  const pagamentos = [
    { id: "p1", cliente: "Priscila", aluno: "Helena", valor: 100, data: "2026-12-01", status: "pendente" },
    { id: "p2", cliente: "Caio", aluno: "", valor: 90, data: "2026-12-20", status: "pendente" },
    { id: "p3", cliente: "Caio", aluno: "", valor: 90, data: "2026-11-20", status: "pago" },
  ];
  it("traz só pendentes atrasados e meses de mensalidade vencidos no mês atual", () => {
    const lista = cobrancasVencidas(pagamentos, clientes, "2026-12-08");
    expect(lista.map((v) => v.chave)).toEqual([chavePagamento("p1"), chaveMensalidade("c1", "2026-12")]);
    expect(lista[0]?.cliente?.id).toBe("c1");
    expect(lista[1]).toMatchObject({ nome: "Helena", valor: 130, vencimento: "2026-12-05" });
  });
  it("mostra a vencer o próximo mês marcado de cada aluno, incluindo o que vence hoje", () => {
    expect(mensalidadesAVencer(clientes, "2026-12-03")).toMatchObject([{ chave: chaveMensalidade("c1", "2026-12"), vencimento: "2026-12-05", restantes: 2 }]);
    expect(mensalidadesAVencer(clientes, "2026-12-05")[0]?.referencia).toBe("2026-12");
  });
  it("assim que o mês vence ele sai de a vencer e vai para o sino", () => {
    expect(mensalidadesAVencer(clientes, "2026-12-06")[0]?.referencia).toBe("2027-01");
    expect(cobrancasVencidas([], clientes, "2026-12-06").map((v) => v.referencia)).toEqual(["2026-12"]);
    expect(cobrancasVencidas([], clientes, "2026-12-05")).toEqual([]);
  });
});
