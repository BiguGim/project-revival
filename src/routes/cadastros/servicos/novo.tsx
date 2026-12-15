import { createFileRoute } from "@tanstack/react-router";
import { PaginaInterna } from "@/components/pagina-interna";
import { ServicoForm } from "@/components/servico-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/servicos/novo")({
  head: () => cabeca("Novo Serviço"),
  component: () => (
    <PaginaInterna titulo="Novo Serviço" trilha={[{ label: "Cadastros" }, { label: "Serviços", to: "/cadastros/servicos" }, { label: "Novo Serviço" }]}>
      {(userId) => <ServicoForm userId={userId} />}
    </PaginaInterna>
  ),
});
