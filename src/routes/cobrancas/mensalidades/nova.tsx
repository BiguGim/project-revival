import { createFileRoute } from "@tanstack/react-router";
import { PaginaInterna } from "@/components/pagina-interna";
import { MensalidadeForm } from "@/components/mensalidade-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cobrancas/mensalidades/nova")({
  head: () => cabeca("Nova Mensalidade"),
  component: () => (
    <PaginaInterna titulo="Nova Mensalidade" trilha={[{ label: "Cobranças" }, { label: "Mensalidades", to: "/cobrancas/mensalidades" }, { label: "Nova Mensalidade" }]}>
      {(userId) => <MensalidadeForm userId={userId} />}
    </PaginaInterna>
  ),
});
