import { describe, expect, it } from "vitest";
import { agendaAniversarios, agendaMensalidades, eventosDoDia } from "@/lib/agenda";
import { ESTUDANTES_DEMO, resumoDemonstracao } from "@/lib/painel-demo";
import { resumoTurmas } from "@/lib/turmas";

describe("demonstração dos estudantes", () => {
  it("mostra 20 estudantes separados em 10 meninos e 10 meninas sem alterar valores reais", () => {
    const real = resumoTurmas([{ turma: "A", genero: "feminino", mensalidade: { valor: 200 } }], ["A"]);
    expect(ESTUDANTES_DEMO).toHaveLength(20);
    expect(resumoDemonstracao(real, true)).toMatchObject({ total: 20, alunos: 10, alunas: 10, mensal: 200, anual: 2400 });
    expect(resumoDemonstracao(real, false)).toEqual(real);
    expect(real.total).toBe(1);
  });
});

describe("agenda por data", () => {
  it("inclui os vencimentos de meses posteriores do mesmo estudante", () => {
    const eventos = agendaMensalidades([{ id: "a", nome: "Ana", mensalidade: { valor: 200, meses: [{ mes: "2026-12", vencimento: "2026-12-20" }, { mes: "2027-01", vencimento: "2027-01-20" }] } }]);
    expect(eventos).toHaveLength(2);
    expect(eventosDoDia(eventos, "2027-01-20")[0]?.titulo).toBe("Mensalidade de Ana");
    expect(agendaMensalidades([{ id: "teste", nome: "Teste", mensalidade: null }])).toEqual([]);
  });
  it("mostra apenas os eventos do dia selecionado, ordenados por hora", () => {
    const eventos = [
      { id: "2", data: "2026-12-15", hora: "10:00", titulo: "Leitura", detalhe: "A", tipo: "aula" as const },
      { id: "1", data: "2026-12-15", hora: "08:00", titulo: "Acolhimento", detalhe: "A", tipo: "aula" as const },
      { id: "3", data: "2026-12-16", titulo: "Outro dia", detalhe: "A", tipo: "aula" as const },
    ];
    expect(eventosDoDia(eventos, "2026-12-15").map((e) => e.id)).toEqual(["1", "2"]);
    expect(eventosDoDia(eventos, "2026-12-17")).toEqual([]);
  });
  it("organiza aniversários no ano exibido e preserva a regra de 29 de fevereiro", () => {
    const alunos = [{ id: "a", nome: "Ana", data_nascimento: "2016-02-29" }, { id: "b", nome: "Bia", data_nascimento: null }];
    expect(agendaAniversarios(alunos, 2026)[0]?.data).toBe("2026-02-28");
    expect(agendaAniversarios(alunos, 2028)[0]?.data).toBe("2028-02-29");
    expect(agendaAniversarios(alunos, 2026)).toHaveLength(1);
  });
});