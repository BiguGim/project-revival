import { createFileRoute } from "@tanstack/react-router";
import { PaginaInterna } from "@/components/pagina-interna";
import { CarneForm } from "@/components/carne-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cobrancas/carnes/novo")({
  head: () => cabeca("Novo Carnê"),
  component: () => (
    <PaginaInterna titulo="Novo Carnê" trilha={[{ label: "Cobranças" }, { label: "Carnês", to: "/cobrancas/carnes" }, { label: "Novo Carnê" }]}>
      {(userId) => <CarneForm userId={userId} />}
    </PaginaInterna>
  ),
});
