import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/servicos/")({
  head: () => cabeca("Serviços"),
  component: () => (
    <PaginaInterna titulo="Serviços" trilha={[{ label: "Cadastros" }, { label: "Serviços" }]} acao={<Link to="/cadastros/servicos/novo" className={btnPrimario}>Novo serviço</Link>}>
      {(userId) => <Servicos userId={userId} />}
    </PaginaInterna>
  ),
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Servicos({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: lista, isPending } = useQuery({
    queryKey: ["servicos", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("servicos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const excluir = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir o serviço ${nome}?`)) return;
    await supabase.from("servicos").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["servicos"] });
  };
  if (isPending || !lista) return null;
  return (
    <div className="overflow-x-auto rounded-3xl border bg-card p-6">
      <h2 className="text-base font-bold text-foreground">Lista de Serviços</h2>
      {lista.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nenhum serviço cadastrado ainda. Clique em "Novo serviço" para começar.</p>
      ) : (
        <table className="mt-3 w-full min-w-[36rem] text-sm">
          <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2 font-semibold">Serviço</th><th className="py-2 font-semibold">Status</th><th className="py-2 font-semibold">Valor</th><th /><th /></tr></thead>
          <tbody>
            {lista.map((s) => (
              <tr key={s.id} className="border-b last:border-0 text-muted-foreground">
                <td className="py-3 font-medium text-foreground">{s.nome}</td>
                <td className="py-3">{s.disponivel ? "Disponível" : "Indisponível"}</td>
                <td className="py-3">{brl(Number(s.valor))}</td>
                <td className="py-3 text-right"><Link to="/cadastros/servicos/$id" params={{ id: s.id }} className="inline-flex items-center gap-1 text-primary-foreground"><Pencil className="h-3.5 w-3.5" />Alterar</Link></td>
                <td className="py-3 text-right"><button onClick={() => excluir(s.id, s.nome)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
