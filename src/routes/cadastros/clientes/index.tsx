import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnContorno, btnPrimario } from "@/components/campos";
import { cabeca } from "@/lib/cabeca";
import { FotoAluno } from "@/components/foto-aluno";
import type { Mensalidade } from "@/lib/mensalidade";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function resumoMensal(m: Mensalidade | null) {
  if (!m) return "—";
  return `${m.servico} · ${brl(m.valor)} · ${m.meses.length} ${m.meses.length === 1 ? "mês" : "meses"}`;
}

export const Route = createFileRoute("/cadastros/clientes/")({
  head: () => cabeca("Alunos"),
  component: () => (
    <PaginaInterna titulo="Alunos" trilha={[{ label: "Cadastros" }, { label: "Alunos" }]} acao={<Link to="/cadastros/clientes/novo" className={btnPrimario}>Novo aluno</Link>}>
      {(userId) => <Clientes userId={userId} />}
    </PaginaInterna>
  ),
});

function Clientes({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: lista, isPending } = useQuery({
    queryKey: ["clientes", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const excluir = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir o aluno ${nome}?`)) return;
    await supabase.from("clientes").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["clientes"] });
  };
  if (isPending || !lista) return null;
  if (lista.length === 0)
    return (
      <Vazio titulo="Vamos cadastrar seus alunos?" acao={<Link to="/cadastros/clientes/novo" className={btnContorno}>Cadastrar</Link>}>
        <p>Para começar a emitir suas cobranças, primeiro precisamos cadastrar seus alunos, ok?</p>
        <p>Clique no botão abaixo para começar.</p>
      </Vazio>
    );
  return (
    <div className="overflow-x-auto rounded-3xl border bg-card p-6">
      <h2 className="text-base font-bold text-foreground">Lista de Alunos</h2>
      <table className="mt-3 w-full min-w-[44rem] text-sm">
        <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2 font-semibold">Aluno</th><th className="py-2 font-semibold">Responsável</th><th className="py-2 font-semibold">CPF/CNPJ</th><th className="py-2 font-semibold">Contato</th><th className="py-2 font-semibold">Cobrança mensal</th><th /><th /></tr></thead>
        <tbody>
          {lista.map((c) => (
            <tr key={c.id} className="border-b last:border-0 text-muted-foreground">
              <td className="py-3 font-medium text-foreground"><span className="flex items-center gap-2">{c.foto ? <FotoAluno path={c.foto} /> : null}{c.nome}</span></td>
              <td className="py-3">{c.responsavel || "—"}</td>
              <td className="py-3">{c.documento || "—"}</td>
              <td className="py-3">{c.celular || c.telefone || c.email || "—"}</td>
              <td className="py-3">{resumoMensal(c.mensalidade as unknown as Mensalidade | null)}</td>
              <td className="py-3 text-right"><Link to="/cadastros/clientes/$id" params={{ id: c.id }} className="inline-flex items-center gap-1 text-primary-foreground"><Pencil className="h-3.5 w-3.5" />Alterar</Link></td>
              <td className="py-3 text-right"><button onClick={() => excluir(c.id, c.nome)} className="inline-flex items-center gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" />Excluir</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
