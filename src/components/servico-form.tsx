import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Campo, Escolha, SIM_NAO, btnNeutro, btnPrimario } from "@/components/campos";
import { parseValor } from "@/lib/cobranca";

const num = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2 });

export function ServicoForm({ userId, inicial, onSaved, onCancel }: { userId: string; inicial?: Tables<"servicos">; onSaved?: (servico: Tables<"servicos">) => void; onCancel?: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [valor, setValor] = useState(inicial ? num(Number(inicial.valor)) : "");
  const [fixo, setFixo] = useState(inicial?.valor_fixo ?? false);
  const [disponivel, setDisponivel] = useState(inicial?.disponivel ?? true);
  const [nbs, setNbs] = useState(inicial?.codigo_nbs ?? "");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const { data: ultimos = [] } = useQuery({
    queryKey: ["servicos", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("servicos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true); setErro("");
    const reg = { nome: nome.trim(), valor: parseValor(valor), valor_fixo: fixo, disponivel, codigo_nbs: nbs };
    const r = inicial ? await supabase.from("servicos").update(reg).eq("id", inicial.id) : await supabase.from("servicos").insert(reg).select().single();
    setSalvando(false);
    if (r.error) return setErro("Não foi possível salvar o serviço. Tente de novo.");
    await qc.invalidateQueries({ queryKey: ["servicos"] });
    if (onSaved && !inicial && r.data) { onSaved(r.data as Tables<"servicos">); return; }
    navigate({ to: "/cadastros/servicos" });
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <form onSubmit={salvar} className="rounded-3xl border bg-card p-6">
        <div className="grid gap-5">
          <Campo wrap="sm:max-w-sm" label="Nome do serviço" required value={nome} onChange={(e) => setNome(e.target.value)} />
          <Campo wrap="max-w-40" label="Valor" inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} />
          <div>
            <p className="text-sm font-semibold text-primary-foreground">Valor fixo?</p>
            <Escolha rotulo="Valor fixo?" valor={fixo ? "sim" : "nao"} opcoes={SIM_NAO} onChange={(v) => setFixo(v === "sim")} />
            <p className="mt-2 text-xs text-muted-foreground">Quando selecionado "Não" as modificações de valores feitas neste serviço, não alterarão as mensalidades, planos e itens adicionais que utilizarem este serviço.</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-primary-foreground">Serviço Disponível?</p>
            <Escolha rotulo="Serviço Disponível?" valor={disponivel ? "sim" : "nao"} opcoes={SIM_NAO} onChange={(v) => setDisponivel(v === "sim")} />
          </div>
          <div>
            <Campo wrap="sm:max-w-xs" label="Código NBS" value={nbs} onChange={(e) => setNbs(e.target.value)} />
            <p className="mt-2 text-xs text-muted-foreground">Código da Nomenclatura Brasileira de Serviços (NBS). Consulte seu contador para saber qual utilizar.</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t pt-6">
          {erro && <p role="alert" className="mr-auto text-sm text-destructive">{erro}</p>}
          {onCancel ? <button type="button" onClick={onCancel} className={btnNeutro}>Cancelar</button> : <Link to="/cadastros/servicos" className={btnNeutro}>Cancelar</Link>}
          <button type="submit" disabled={salvando} className={btnPrimario}>{inicial ? "Salvar Serviço" : "Adicionar Serviço"}</button>
        </div>
      </form>
      <aside className="rounded-3xl border bg-card p-6">
        <h2 className="text-base font-bold text-foreground">Últimos serviços cadastrados</h2>
        {ultimos.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nenhum serviço cadastrado ainda.</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b text-left text-primary-foreground"><th className="py-2 font-semibold">Serviço</th><th className="py-2 text-right font-semibold">Valor</th></tr></thead>
            <tbody>{ultimos.slice(0, 5).map((s) => (<tr key={s.id} className="text-muted-foreground"><td className="py-2">{s.nome}</td><td className="py-2 text-right">{num(Number(s.valor))}</td></tr>))}</tbody>
          </table>
        )}
      </aside>
    </div>
  );
}
