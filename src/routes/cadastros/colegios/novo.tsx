import { createFileRoute } from "@tanstack/react-router";
import { PaginaInterna } from "@/components/pagina-interna";
import { ColegioForm } from "@/components/colegio-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/colegios/novo")({
  head: () => cabeca("Novo Colégio"),
  component: () => (
    <PaginaInterna titulo="Novo Colégio" trilha={[{ label: "Cadastros" }, { label: "Colégios", to: "/cadastros/colegios" }, { label: "Novo Colégio" }]}>
      {() => <ColegioForm />}
    </PaginaInterna>
  ),
});
