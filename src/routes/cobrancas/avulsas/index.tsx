import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { hojeISO, labelMetodo, valorAtualizado, type Avancado, type ClienteCobranca, type ItemCobranca } from "@/lib/cobranca";

export const Route = createFileRoute("/cobrancas/avulsas/")({
  head: () => cabeca("Cobranças"),
  component: () => (
    <PaginaInterna titulo="Cobranças" trilha={[{ label: "Cobranças" }, { label: "Avulsas" }]} acao={<Link to="/cobrancas/avulsas/nova" className={btnPrimario}>Nova cobrança</Link>}>
      {(userId) => <Avulsas userId={userId} />}
    </PaginaInterna>
  ),
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => d.split("-").reverse().join("/");

function Avulsas({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: lista, isPending } = useQuery({
    queryKey: ["cobrancas", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("cobrancas").select("*").order("vencimento", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const excluir = async (id: string) => {
    if (!window.confirm("Excluir esta cobrança?")) return;
    await supabase.from("cobrancas").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["cobrancas"] });
  };
  if (isPending || !lista) return null;
  if (lista.length === 0)
    return (
      <Vazio titulo="Vamos fazer sua primeira cobrança?" acao={<Link to="/cobrancas/avulsas/nova" className={btnPrimario}>Começar uma cobrança</Link>}>
        <p>Para começar a emitir suas cobranças, primeiro precisamos cadastrar seus clientes, ok?</p>
        <p>Caso ainda não tenha cadastrado seus clientes <Link to="/cadastros/clientes/novo" className="font-medium text-primary-foreground underline">clique aqui</Link></p>
      </Vazio>
    );
  return (
    <div className="overflow-x-auto rounded-3xl border bg-card p-6">
      <h2 className="text-base font-bold text-foreground">Lista de Cobranças</h2>
      <table className="mt-3 w-full min-w-[42rem] text-sm">
        <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2 font-semibold">Clientes</th><th className="py-2 font-semibold">Produto/Serviço</th><th className="py-2 font-semibold">Método</th><th className="py-2 font-semibold">Vencimento</th><th className="py-2 font-semibold">Valor</th><th className="py-2 font-semibold">Valor hoje</th><th /></tr></thead>
        <tbody>
          {lista.map((c) => (
            <tr key={c.id} className="border-b last:border-0 align-top text-muted-foreground">
              <td className="py-3 font-medium text-foreground">{(c.clientes as unknown as ClienteCobranca[]).map((x) => x.nome).join(", ")}</td>
              <td className="py-3">{(c.itens as unknown as ItemCobranca[]).map((x) => x.descricao).join(", ")}</td>
              <td className="py-3">{c.metodos.map(labelMetodo).join(", ")}</td>
              <td className="py-3">{dataBR(c.vencimento)}</td>
              <td className="py-3">{brl(Number(c.valor))}</td>
              <td className={`py-3 ${c.vencimento < hojeISO() ? "font-semibold text-destructive" : ""}`}>{brl(valorAtualizado(Number(c.valor), c.vencimento, hojeISO(), c.avancado as unknown as Avancado))}</td>
              <td className="py-3 text-right"><button onClick={() => excluir(c.id)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
