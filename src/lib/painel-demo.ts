import { contarGeneros } from "./genero";
import type { resumoTurmas } from "./turmas";

/** Dados exclusivamente visuais: nunca enviados ao cadastro ou às cobranças. */
export const ESTUDANTES_DEMO = [
  "Miguel", "Arthur", "Heitor", "Davi", "Gabriel", "Bernardo", "Samuel", "Pedro", "Lucas", "Rafael",
  "Helena", "Alice", "Laura", "Maria", "Sophia", "Manuela", "Cecília", "Isabela", "Luiza", "Valentina",
].map((nome, i) => ({ id: `demo-${i}`, nome: `${nome} (teste)`, genero: i < 10 ? "masculino" : "feminino", turma: "Turma de demonstração", mensalidade: { valor: 0 } }));

export function resumoDemonstracao(real: ReturnType<typeof resumoTurmas>, demonstracao: boolean) {
  return demonstracao ? { ...real, total: ESTUDANTES_DEMO.length, ...contarGeneros(ESTUDANTES_DEMO) } : real;
}