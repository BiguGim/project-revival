import { createFileRoute } from "@tanstack/react-router";
import { PaginaEmBreve } from "@/components/pagina-em-breve";

export const Route = createFileRoute("/administracao")({
  head: () => ({
    meta: [
      { title: "Administração — Instituto Passo a Passo" },
      { name: "description", content: "Administração do Instituto Passo a Passo." },
      { property: "og:title", content: "Administração — Instituto Passo a Passo" },
      { property: "og:description", content: "Administração do Instituto Passo a Passo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PaginaEmBreve titulo="Administração" />,
});
