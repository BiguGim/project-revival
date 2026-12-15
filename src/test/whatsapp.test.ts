import { describe, expect, it } from "vitest";
import { clienteDoPagamento, contatoCobranca, linkCobranca, mensagemCobranca, numeroWhatsApp } from "@/lib/whatsapp";

const empresa = { nome: "Instituto Passo a Passo", chavePix: "21999990000" };
const base = { responsavel: "Priscila", aluno: "Helena", referencia: "2026-12", vencimento: "2026-12-10", valor: 130, empresa };

describe("cobrança pelo WhatsApp", () => {
  it("a mensagem traz o valor e a chave PIX, com tom educado", () => {
    const texto = mensagemCobranca(base);
    expect(texto).toContain("R$ 130,00");
    expect(texto).toContain("21999990000");
    expect(texto).toContain("Olá, Priscila!");
    expect(texto).toContain("dezembro de 2026");
    expect(texto).toContain("10/12/2026");
    expect(texto).toContain("por favor desconsidere");
  });

  it("sem chave PIX cadastrada, a mensagem sai sem a linha do PIX", () => {
    expect(mensagemCobranca({ ...base, empresa: { nome: "", chavePix: " " } })).not.toContain("PIX");
  });

  it("prepara o número com o código do Brasil e recusa número sem DDD", () => {
    expect(numeroWhatsApp("(21) 98888-7777")).toBe("5521988887777");
    expect(numeroWhatsApp("+55 21 98888-7777")).toBe("5521988887777");
    expect(numeroWhatsApp("98888-7777")).toBe("");
  });

  it("envia para o primeiro celular de responsável válido e usa o nome dele", () => {
    const aluno = { nome: "Helena", responsavel: "Priscila", telefone: "21 97777-0000", celulares: [{ nome: "Celular Responsável 1", numero: "" }, { nome: "Marcos", numero: "21 98888-7777" }] };
    expect(contatoCobranca(aluno)).toEqual({ numero: "5521988887777", nome: "Marcos" });
    expect(contatoCobranca({ ...aluno, celulares: [{ nome: "Celular Responsável 1", numero: "21 96666-5555" }] })).toEqual({ numero: "5521966665555", nome: "Priscila" });
    expect(contatoCobranca({ ...aluno, celulares: [] }).numero).toBe("5521977770000");
  });

  it("acha o aluno do pagamento pelo nome do aluno ou de quem paga", () => {
    const alunos = [{ nome: "Helena", responsavel: "Priscila" }, { nome: "Pietro", responsavel: "" }];
    expect(clienteDoPagamento({ cliente: "Fulano", aluno: "helena" }, alunos)?.nome).toBe("Helena");
    expect(clienteDoPagamento({ cliente: "priscila", aluno: "" }, alunos)?.nome).toBe("Helena");
    expect(clienteDoPagamento({ cliente: "Outro", aluno: "" }, alunos)).toBeUndefined();
  });

  it("o link abre a conversa do responsável com o texto pronto; sem número, deixa escolher o contato", () => {
    const link = linkCobranca({ ...base, cliente: { nome: "Helena", celulares: [{ nome: "Priscila", numero: "21988887777" }] } });
    expect(link.startsWith("https://wa.me/5521988887777?text=")).toBe(true);
    expect(decodeURIComponent(link.split("?text=")[1] ?? "")).toContain("R$ 130,00");
    expect(linkCobranca({ ...base, pagador: "Priscila" }).startsWith("https://wa.me/?text=Ol%C3%A1%2C%20Priscila")).toBe(true);
  });
});
