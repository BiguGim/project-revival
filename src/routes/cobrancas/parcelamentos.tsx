import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnPrimario, inputCls } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { brl, parcelasCarne, type ClienteCobranca, type ItemCobranca } from "@/lib/cobranca";
import { q } from "@/lib/consultas";

const STATUS = [{ id: "todas", label: "Todas" }, { id: "ativa", label: "Ativas" }, { id: "concluida", label: "Concluídas" }, { id: "cancelada", label: "Canceladas" }] as const;

export const Route = createFileRoute("/cobrancas/parcelamentos")({
  head: () => cabeca("Parcelamentos"),
  validateSearch: (s: Record<string, unknown>) => ({ busca: typeof s["busca"] === "string" ? s["busca"] : "", status: typeof s["status"] === "string" ? s["status"] : "todas" }),
  component: () => (
    <PaginaInterna titulo="Parcelamentos" trilha={[{ label: "Cobranças" }, { label: "Parcelamentos" }]}>
      {(userId) => <Parcelamentos userId={userId} />}
    </PaginaInterna>
  ),
});

const so = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.\-/\s]/g, "");

function Parcelamentos({ userId }: { userId: string }) {
  const { busca, status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const { data: carnes } = useQuery(q.carnes(userId));
  const { data: clientes = [] } = useQuery(q.clientes(userId));
  if (!carnes) return null;
  if (carnes.length === 0)
    return <Vazio titulo="Nenhum parcelamento ainda" acao={<Link to="/cobrancas/carnes/novo" className={btnPrimario}>Criar um carnê</Link>}><p>Os carnês que você criar aparecem aqui, com as parcelas pagas e restantes.</p></Vazio>;

  const termo = so(busca);
  const lista = carnes.filter((c) => {
    if (status !== "todas" && c.status !== status) return false;
    if (!termo) return true;
    const cs = c.clientes as unknown as ClienteCobranca[];
    return cs.some((x) => { const cad = clientes.find((k) => k.id === x.id); return [x.nome, cad?.documento ?? "", cad?.email ?? ""].some((t) => so(t).includes(termo)); });
  });
  const atualizar = async (id: string, mudanca: { pagas?: number; status?: string }) => {
    await supabase.from("carnes").update(mudanca).eq("id", id);
    qc.invalidateQueries({ queryKey: ["carnes"] });
  };

  return (
    <div className="rounded-3xl border bg-card p-6">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="relative block text-sm font-semibold text-foreground">Pesquisar
          <Search className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-muted-foreground" />
          <input placeholder="Nome, CPF/CNPJ ou e-mail" value={busca} onChange={(e) => navigate({ search: (p) => ({ ...p, busca: e.target.value }), replace: true })} className={`${inputCls} pl-9`} />
        </label>
        <label className="block text-sm font-semibold text-foreground">Status da cobrança
          <select value={status} onChange={(e) => navigate({ search: (p) => ({ ...p, status: e.target.value }) })} className={inputCls}>
            {STATUS.map((s) => (<option key={s.id} value={s.id}>{s.label}</option>))}
          </select>
        </label>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-sm">
          <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2">Cliente</th><th className="py-2">Serviço</th><th className="py-2">Pagas</th><th className="py-2">Restantes</th><th className="py-2">Recebido</th><th className="py-2">A receber</th><th className="py-2">Status</th><th /></tr></thead>
          <tbody>{lista.map((c) => {
            const ps = parcelasCarne(c.modo === "fixo" ? "fixo" : "total", Number((c.itens as unknown as ItemCobranca[])[0]?.valor ?? c.valor_total), c.parcelas, c.primeiro_vencimento);
            const recebido = ps.slice(0, c.pagas).reduce((s, p) => s + p.valor, 0);
            return (
              <tr key={c.id} className="border-b last:border-0 text-muted-foreground">
                <td className="py-3 font-medium text-foreground">{(c.clientes as unknown as ClienteCobranca[]).map((x) => x.nome).join(", ")}</td>
                <td className="py-3">{(c.itens as unknown as ItemCobranca[]).map((x) => x.descricao).join(", ")}</td>
                <td className="py-3">{c.pagas}</td>
                <td className="py-3">{c.parcelas - c.pagas}</td>
                <td className="py-3">{brl(recebido)}</td>
                <td className="py-3">{brl(Number(c.valor_total) - recebido)}</td>
                <td className="py-3">{STATUS.find((s) => s.id === c.status)?.label.replace(/s$/, "") ?? c.status}</td>
                <td className="whitespace-nowrap py-3 text-right">
                  {c.status === "ativa" && <>
                    <button onClick={() => atualizar(c.id, { pagas: c.pagas + 1, status: c.pagas + 1 >= c.parcelas ? "concluida" : "ativa" })} className="mr-3 font-medium text-primary-foreground">Dar baixa na parcela</button>
                    <button onClick={() => window.confirm("Cancelar este parcelamento?") && atualizar(c.id, { status: "cancelada" })} className="text-destructive">Cancelar</button>
                  </>}
                </td>
              </tr>);
          })}</tbody>
        </table>
        {lista.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nenhum parcelamento encontrado.</p>}
      </div>
    </div>
  );
}
