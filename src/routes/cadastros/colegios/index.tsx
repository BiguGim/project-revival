import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { q } from "@/lib/consultas";

export const Route = createFileRoute("/cadastros/colegios/")({
  head: () => cabeca("Colégios"),
  component: () => (
    <PaginaInterna titulo="Colégios" trilha={[{ label: "Cadastros" }, { label: "Colégios" }]} acao={<Link to="/cadastros/colegios/novo" className={btnPrimario}>Novo colégio</Link>}>
      {(userId) => <Colegios userId={userId} />}
    </PaginaInterna>
  ),
});

function Colegios({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: lista, isPending } = useQuery(q.colegios(userId));
  const excluir = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir o colégio ${nome}?`)) return;
    await supabase.from("colegios").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["colegios"] });
  };
  if (isPending || !lista) return null;
  return (
    <div className="overflow-x-auto rounded-3xl border bg-card p-6">
      <h2 className="text-base font-bold text-foreground">Lista de Colégios</h2>
      {lista.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nenhum colégio cadastrado ainda. Clique em "Novo colégio" para começar.</p>
      ) : (
        <table className="mt-3 w-full min-w-[40rem] text-sm">
          <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2 font-semibold">Colégio</th><th className="py-2 font-semibold">Rede</th><th className="py-2 font-semibold">Telefone</th><th className="py-2 font-semibold">Cidade</th><th /><th /></tr></thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.id} className="border-b text-muted-foreground last:border-0">
                <td className="py-3 font-medium text-foreground">{c.nome}</td>
                <td className="py-3">{c.rede === "publica" ? "Pública" : "Particular"}</td>
                <td className="py-3">{c.telefone || "—"}</td>
                <td className="py-3">{c.cidade || "—"}</td>
                <td className="py-3 text-right"><Link to="/cadastros/colegios/$id" params={{ id: c.id }} className="inline-flex items-center gap-1 text-primary-foreground"><Pencil className="h-3.5 w-3.5" />Alterar</Link></td>
                <td className="py-3 text-right"><button onClick={() => excluir(c.id, c.nome)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
