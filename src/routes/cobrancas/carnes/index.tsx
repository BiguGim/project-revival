import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { brl, dataBR, type ClienteCobranca, type ItemCobranca } from "@/lib/cobranca";
import { q } from "@/lib/consultas";

export const Route = createFileRoute("/cobrancas/carnes/")({
  head: () => cabeca("Carnês"),
  component: () => (
    <PaginaInterna titulo="Carnês" trilha={[{ label: "Cobranças" }, { label: "Carnês" }]} acao={<Link to="/cobrancas/carnes/novo" className={btnPrimario}>Novo carnê</Link>}>
      {(userId) => <Carnes userId={userId} />}
    </PaginaInterna>
  ),
});

function Carnes({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: lista } = useQuery(q.carnes(userId));
  const { data: clientes = [] } = useQuery(q.clientes(userId));
  if (!lista) return null;
  const excluir = async (id: string) => {
    if (!window.confirm("Excluir este carnê?")) return;
    await supabase.from("carnes").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["carnes"] });
  };
  if (lista.length === 0)
    return (
      <Vazio titulo="Vamos fazer seu primeiro carnê?" acao={<Link to="/cobrancas/carnes/novo" className={btnPrimario}>Começar um carnê</Link>}>
        {clientes.length === 0 ? <p>Para começar, primeiro cadastre seus clientes. <Link to="/cadastros/clientes/novo" className="font-medium text-primary-foreground underline">Clique aqui</Link></p> : <p>Divida um valor em parcelas mensais para seus clientes.</p>}
      </Vazio>
    );
  return (
    <div className="overflow-x-auto rounded-3xl border bg-card p-6">
      <h2 className="text-base font-bold text-foreground">Lista de Carnês</h2>
      <table className="mt-3 w-full min-w-[40rem] text-sm">
        <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2">Clientes</th><th className="py-2">Serviço</th><th className="py-2">Parcelas</th><th className="py-2">1º vencimento</th><th className="py-2">Total</th><th /></tr></thead>
        <tbody>{lista.map((c) => (
          <tr key={c.id} className="border-b last:border-0 text-muted-foreground">
            <td className="py-3 font-medium text-foreground">{(c.clientes as unknown as ClienteCobranca[]).map((x) => x.nome).join(", ")}{c.referencia && <span className="block text-xs text-muted-foreground">Ref.: {c.referencia}</span>}</td>
            <td className="py-3">{(c.itens as unknown as ItemCobranca[]).map((x) => x.descricao).join(", ")}</td>
            <td className="py-3">{c.pagas}/{c.parcelas} pagas</td>
            <td className="py-3">{dataBR(c.primeiro_vencimento)}</td>
            <td className="py-3">{brl(Number(c.valor_total))}</td>
            <td className="py-3 text-right"><button onClick={() => excluir(c.id)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button></td>
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}
