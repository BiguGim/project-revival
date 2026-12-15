import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { brl, dataBR, hojeISO } from "@/lib/cobranca";
import type { Mensalidade } from "@/lib/mensalidade";
import { q } from "@/lib/consultas";

export const Route = createFileRoute("/cobrancas/mensalidades/")({
  head: () => cabeca("Mensalidades"),
  component: () => (
    <PaginaInterna titulo="Mensalidades" trilha={[{ label: "Cobranças" }, { label: "Mensalidades" }]} acao={<Link to="/cobrancas/mensalidades/nova" className={btnPrimario}>Nova mensalidade</Link>}>
      {(userId) => <Mensalidades userId={userId} />}
    </PaginaInterna>
  ),
});

function Mensalidades({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: clientes } = useQuery(q.clientes(userId));
  if (!clientes) return null;
  const com = clientes.flatMap((c) => (c.mensalidade ? [{ c, m: c.mensalidade as unknown as Mensalidade }] : []));
  const remover = async (id: string) => {
    if (!window.confirm("Remover a mensalidade deste cliente?")) return;
    await supabase.from("clientes").update({ mensalidade: null }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["clientes"] });
  };
  if (com.length === 0)
    return (
      <Vazio titulo="Adicione uma nova mensalidade" acao={<Link to="/cobrancas/mensalidades/nova" className={btnPrimario}>Adicionar mensalidade</Link>}>
        <p>Cobre todo mês o mesmo valor de um cliente, com vencimentos já definidos.</p>
      </Vazio>
    );
  const hoje = hojeISO();
  return (
    <div className="overflow-x-auto rounded-3xl border bg-card p-6">
      <h2 className="text-base font-bold text-foreground">Lista de Mensalidades</h2>
      <table className="mt-3 w-full min-w-[40rem] text-sm">
        <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2">Cliente</th><th className="py-2">Plano/Serviço</th><th className="py-2">Meses</th><th className="py-2">Próximo vencimento</th><th className="py-2">Valor mensal</th><th /></tr></thead>
        <tbody>{com.map(({ c, m }) => {
          const prox = m.meses.find((x) => x.vencimento >= hoje);
          return (
            <tr key={c.id} className="border-b last:border-0 text-muted-foreground">
              <td className="py-3 font-medium text-foreground">{c.nome}{m.referencia && <span className="block text-xs text-muted-foreground">Ref.: {m.referencia}</span>}</td>
              <td className="py-3">{m.servico}</td>
              <td className="py-3">{m.meses.length}</td>
              <td className="py-3">{prox ? dataBR(prox.vencimento) : "—"}</td>
              <td className="py-3">{brl(Number(m.valor))}</td>
              <td className="py-3 text-right"><button onClick={() => remover(c.id)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Remover</button></td>
            </tr>);
        })}</tbody>
      </table>
    </div>
  );
}
