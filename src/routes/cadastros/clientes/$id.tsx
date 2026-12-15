import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { ClienteForm } from "@/components/cliente-form";
import { HistoricoAluno } from "@/components/historico-aluno";
import { PagadoresAluno } from "@/components/pagadores-aluno";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/clientes/$id")({
  head: () => cabeca("Alterar Aluno"),
  component: Pagina,
});

function Pagina() {
  const { id } = Route.useParams();
  return (
    <PaginaInterna titulo="Alterar Aluno" trilha={[{ label: "Cadastros" }, { label: "Alunos", to: "/cadastros/clientes" }, { label: "Alterar Aluno" }]}>
      {(userId) => <Editar id={id} userId={userId} />}
    </PaginaInterna>
  );
}

function Editar({ id, userId }: { id: string; userId: string }) {
  const { data, isPending } = useQuery({
    queryKey: ["clientes", "um", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    gcTime: 0,
  });
  if (isPending) return null;
  if (!data) return <p className="rounded-3xl border bg-card p-8 text-center text-muted-foreground">Aluno não encontrado.</p>;
  return (<><HistoricoAluno userId={userId} aluno={data} /><ClienteForm userId={userId} inicial={data} /><PagadoresAluno userId={userId} clienteId={data.id} /></>);
}
