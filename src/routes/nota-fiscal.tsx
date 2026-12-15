import { createFileRoute } from "@tanstack/react-router";
import { PaginaEmBreve } from "@/components/pagina-em-breve";

export const Route = createFileRoute("/nota-fiscal")({
  head: () => ({
    meta: [
      { title: "Nota Fiscal — Instituto Passo a Passo" },
      { name: "description", content: "Nota Fiscal do Instituto Passo a Passo." },
      { property: "og:title", content: "Nota Fiscal — Instituto Passo a Passo" },
      { property: "og:description", content: "Nota Fiscal do Instituto Passo a Passo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PaginaEmBreve titulo="Nota Fiscal" />,
});
