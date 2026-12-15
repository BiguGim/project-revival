import { createFileRoute } from "@tanstack/react-router";
import { PaginaInterna } from "@/components/pagina-interna";
import { ClienteForm } from "@/components/cliente-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/clientes/novo")({
  head: () => cabeca("Novo Aluno"),
  component: () => (
    <PaginaInterna titulo="Novo Aluno" trilha={[{ label: "Cadastros" }, { label: "Alunos", to: "/cadastros/clientes" }, { label: "Novo Aluno" }]}>
      {(userId) => <ClienteForm userId={userId} />}
    </PaginaInterna>
  ),
});
