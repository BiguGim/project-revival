import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { EmpresaForm } from "@/components/empresa-form";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/empresa")({
  head: () => cabeca("Empresa"),
  component: () => (
    <PaginaInterna titulo="Empresa" trilha={[{ label: "Cadastros" }, { label: "Empresa" }]}>
      {(userId) => <Empresa userId={userId} />}
    </PaginaInterna>
  ),
});

function Empresa({ userId }: { userId: string }) {
  const { data, isPending } = useQuery({
    queryKey: ["empresa", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresas").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (isPending) return null;
  return <EmpresaForm userId={userId} inicial={data ?? undefined} />;
}
