import { createFileRoute } from "@tanstack/react-router";
import { PaginaInterna } from "@/components/pagina-interna";
import { CobrancaForm } from "@/components/cobranca-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cobrancas/avulsas/nova")({
  head: () => cabeca("Nova Cobrança"),
  component: () => (
    <PaginaInterna titulo="Nova Cobrança" trilha={[{ label: "Cobranças" }, { label: "Avulsas", to: "/cobrancas/avulsas" }, { label: "Nova Cobrança" }]}>
      {(userId) => <CobrancaForm userId={userId} />}
    </PaginaInterna>
  ),
});
