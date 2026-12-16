import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Campo, Escolha, btnNeutro, btnPrimario, inputCls } from "@/components/campos";

type Rede = "particular" | "publica";
const REDES: { id: Rede; label: string }[] = [{ id: "particular", label: "Particular" }, { id: "publica", label: "Pública" }];

export function ColegioForm({ inicial, onSaved, onCancel }: { inicial?: Tables<"colegios">; onSaved?: (colegio: Tables<"colegios">) => void; onCancel?: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [c, setC] = useState({
    nome: inicial?.nome ?? "", cnpj: inicial?.cnpj ?? "", telefone: inicial?.telefone ?? "", email: inicial?.email ?? "", contato: inicial?.contato ?? "",
    cep: inicial?.cep ?? "", endereco: inicial?.endereco ?? "", numero: inicial?.numero ?? "", complemento: inicial?.complemento ?? "",
    bairro: inicial?.bairro ?? "", cidade: inicial?.cidade ?? "", estado: inicial?.estado ?? "", observacoes: inicial?.observacoes ?? "",
  });
  const [rede, setRede] = useState<Rede>(inicial?.rede === "publica" ? "publica" : "particular");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const campo = (k: keyof typeof c) => ({ value: c[k], onChange: (e: { target: { value: string } }) => setC((v) => ({ ...v, [k]: e.target.value })) });

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true); setErro("");
    const reg = { ...c, nome: c.nome.trim(), estado: c.estado.toUpperCase(), rede };
    const r = inicial ? await supabase.from("colegios").update(reg).eq("id", inicial.id) : await supabase.from("colegios").insert(reg).select().single();
    setSalvando(false);
    if (r.error) return setErro("Não foi possível salvar o colégio. Tente de novo.");
    await qc.invalidateQueries({ queryKey: ["colegios"] });
    if (onSaved && !inicial && r.data) {
      onSaved(r.data);
      return;
    }
    navigate({ to: "/cadastros/colegios" });
  };

  return (
    <form onSubmit={salvar} className="max-w-3xl divide-y rounded-3xl border bg-card">
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Dados do colégio</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Campo wrap="sm:col-span-2" label="Nome do Colégio" placeholder="Nome do Colégio" required {...campo("nome")} />
          <div>
            <p className="text-sm font-semibold text-foreground">Rede de ensino</p>
            <Escolha rotulo="Rede de ensino" valor={rede} opcoes={REDES} onChange={setRede} />
          </div>
          <Campo label="CNPJ" placeholder="CNPJ (opcional)" {...campo("cnpj")} />
        </div>
      </section>
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Contato</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Campo label="Telefone" type="tel" placeholder="Telefone do colégio" {...campo("telefone")} />
          <Campo label="E-mail" type="email" placeholder="E-mail do colégio" {...campo("email")} />
          <Campo wrap="sm:col-span-2" label="Pessoa de contato" placeholder="Diretor(a) ou coordenador(a)" {...campo("contato")} />
        </div>
      </section>
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Endereço</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-6">
          <Campo wrap="sm:col-span-2" label="CEP" {...campo("cep")} />
          <Campo wrap="sm:col-span-4" label="Endereço" {...campo("endereco")} />
          <Campo wrap="sm:col-span-2" label="Número" {...campo("numero")} />
          <Campo wrap="sm:col-span-2" label="Complemento" {...campo("complemento")} />
          <Campo wrap="sm:col-span-2" label="Bairro" {...campo("bairro")} />
          <Campo wrap="sm:col-span-4" label="Cidade" {...campo("cidade")} />
          <Campo wrap="sm:col-span-2" label="Estado" maxLength={2} {...campo("estado")} />
        </div>
      </section>
      <section className="p-6">
        <label className="block text-sm font-semibold text-foreground">
          Observações
          <textarea rows={3} placeholder="Anotações sobre o colégio" className={inputCls} {...campo("observacoes")} />
        </label>
      </section>
      <div className="flex flex-wrap items-center justify-end gap-3 p-6">
        {erro && <p role="alert" className="mr-auto text-sm text-destructive">{erro}</p>}
        {onCancel ? <button type="button" onClick={onCancel} className={btnNeutro}>Cancelar</button> : <Link to="/cadastros/colegios" className={btnNeutro}>Cancelar</Link>}
        <button type="submit" disabled={salvando} className={btnPrimario}>{inicial ? "Salvar Colégio" : "Adicionar Colégio"}</button>
      </div>
    </form>
  );
}
