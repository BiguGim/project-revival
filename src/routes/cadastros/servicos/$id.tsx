import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { ServicoForm } from "@/components/servico-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/servicos/$id")({
  head: () => cabeca("Alterar Serviço"),
  component: Pagina,
});

function Pagina() {
  const { id } = Route.useParams();
  return (
    <PaginaInterna titulo="Alterar Serviço" trilha={[{ label: "Cadastros" }, { label: "Serviços", to: "/cadastros/servicos" }, { label: "Alterar Serviço" }]}>
      {(userId) => <Editar id={id} userId={userId} />}
    </PaginaInterna>
  );
}

function Editar({ id, userId }: { id: string; userId: string }) {
  const { data, isPending } = useQuery({
    queryKey: ["servicos", "um", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("servicos").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    gcTime: 0,
  });
  if (isPending) return null;
  if (!data) return <p className="rounded-3xl border bg-card p-8 text-center text-muted-foreground">Serviço não encontrado.</p>;
  return <ServicoForm userId={userId} inicial={data} />;
}
