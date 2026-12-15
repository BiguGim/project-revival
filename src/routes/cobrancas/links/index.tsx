import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { brl, dataBR, hojeISO } from "@/lib/cobranca";
import { q } from "@/lib/consultas";

export const Route = createFileRoute("/cobrancas/links/")({
  head: () => cabeca("Links de Pagamento"),
  component: () => (
    <PaginaInterna titulo="Links de Pagamento" trilha={[{ label: "Cobranças" }, { label: "Links de Pagamento" }]} acao={<Link to="/cobrancas/links/novo" className={btnPrimario}>Novo link</Link>}>
      {(userId) => <Links userId={userId} />}
    </PaginaInterna>
  ),
});

function Links({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: lista } = useQuery(q.links(userId));
  if (!lista) return null;
  const excluir = async (id: string) => {
    if (!window.confirm("Excluir este link?")) return;
    await supabase.from("links_pagamento").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["links"] });
  };
  if (lista.length === 0)
    return (
      <Vazio titulo="Crie seu primeiro link de pagamento" acao={<Link to="/cobrancas/links/novo" className={btnPrimario}>Criar um link</Link>}>
        <p>Monte um link com seus serviços para enviar aos clientes.</p>
      </Vazio>
    );
  const hoje = hojeISO();
  return (
    <div className="overflow-x-auto rounded-3xl border bg-card p-6">
      <h2 className="text-base font-bold text-foreground">Links criados</h2>
      <table className="mt-3 w-full min-w-[36rem] text-sm">
        <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2">Nome</th><th className="py-2">Tipo</th><th className="py-2">Validade</th><th className="py-2">Valor</th><th /></tr></thead>
        <tbody>{lista.map((l) => {
          const vencido = l.expira && l.validade && l.validade < hoje;
          return (
            <tr key={l.id} className="border-b last:border-0 text-muted-foreground">
              <td className="py-3 font-medium text-foreground">{l.nome}</td>
              <td className="py-3">{l.tipo === "recorrente" ? "Recorrente" : "Avulsa"}</td>
              <td className={`py-3 ${vencido ? "text-destructive" : ""}`}>{l.expira && l.validade ? `${vencido ? "Expirou em" : "até"} ${dataBR(l.validade)}` : "Não expira"}</td>
              <td className="py-3">{brl(Number(l.valor_total))}</td>
              <td className="py-3 text-right"><button onClick={() => excluir(l.id)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button></td>
            </tr>);
        })}</tbody>
      </table>
    </div>
  );
}
