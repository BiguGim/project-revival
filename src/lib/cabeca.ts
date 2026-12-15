/** Título e descrição de cada página interna. */
export const cabeca = (titulo: string) => ({
  meta: [
    { title: `${titulo} — Instituto Passo a Passo` },
    { name: "description", content: `${titulo} do Instituto Passo a Passo.` },
    { property: "og:title", content: `${titulo} — Instituto Passo a Passo` },
    { property: "og:description", content: `${titulo} do Instituto Passo a Passo.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
