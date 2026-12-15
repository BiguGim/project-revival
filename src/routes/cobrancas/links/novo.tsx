import { createFileRoute } from "@tanstack/react-router";
import { PaginaInterna } from "@/components/pagina-interna";
import { LinkForm } from "@/components/link-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cobrancas/links/novo")({
  head: () => cabeca("Novo Link"),
  component: () => (
    <PaginaInterna titulo="Novo Link" trilha={[{ label: "Cobranças" }, { label: "Links de Pagamento", to: "/cobrancas/links" }, { label: "Novo Link" }]}>
      {(userId) => <LinkForm userId={userId} />}
    </PaginaInterna>
  ),
});
