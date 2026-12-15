import { createFileRoute } from "@tanstack/react-router";
import { PaginaEmBreve } from "@/components/pagina-em-breve";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/planos")({
  head: () => cabeca("Planos"),
  component: () => <PaginaEmBreve titulo="Planos" trilha={[{ label: "Cadastros" }, { label: "Planos" }]} />,
});
