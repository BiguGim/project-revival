import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { ColegioForm } from "@/components/colegio-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/colegios/$id")({
  head: () => cabeca("Alterar Colégio"),
  component: Pagina,
});

function Pagina() {
  const { id } = Route.useParams();
  return (
    <PaginaInterna titulo="Alterar Colégio" trilha={[{ label: "Cadastros" }, { label: "Colégios", to: "/cadastros/colegios" }, { label: "Alterar Colégio" }]}>
      {() => <Editar id={id} />}
    </PaginaInterna>
  );
}

function Editar({ id }: { id: string }) {
  const { data, isPending } = useQuery({
    queryKey: ["colegios", "um", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("colegios").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    gcTime: 0,
  });
  if (isPending) return null;
  if (!data) return <p className="rounded-3xl border bg-card p-8 text-center text-muted-foreground">Colégio não encontrado.</p>;
  return <ColegioForm inicial={data} />;
}
