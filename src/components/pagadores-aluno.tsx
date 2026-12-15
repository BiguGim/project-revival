import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { q } from "@/lib/consultas";
import { inputCls } from "@/components/campos";
import { normalizarNome } from "@/lib/pagadores";

export function PagadoresAluno({ userId, clienteId }: { userId: string; clienteId: string }) {
  const qc = useQueryClient();
  const { data: todos = [] } = useQuery(q.pagadores(userId));
  const lista = todos.filter((p) => p.cliente_id === clienteId);
  const [nome, setNome] = useState("");
  const [parentesco, setParentesco] = useState("");
  const [erro, setErro] = useState("");
  const recarregar = () => qc.invalidateQueries({ queryKey: ["pagadores", userId] });

  const adicionar = async () => {
    const n = nome.trim().replace(/\s+/g, " ");
    if (!n) return;
    if (lista.some((p) => normalizarNome(p.nome) === normalizarNome(n))) { setErro("Este pagador já está ligado ao aluno."); return; }
    setErro("");
    const { error } = await supabase.from("pagadores").insert({ user_id: userId, cliente_id: clienteId, nome: n, parentesco: parentesco.trim() });
    if (error) { setErro("Não foi possível salvar o pagador."); return; }
    setNome(""); setParentesco(""); recarregar();
  };
  const remover = async (id: string) => { await supabase.from("pagadores").delete().eq("id", id); recarregar(); };

  return (
    <section className="mt-6 rounded-3xl border bg-card p-6">
      <h2 className="text-lg font-bold text-foreground">Quem paga por este aluno</h2>
      <p className="mt-1 text-sm text-muted-foreground">Mãe, pai, avós ou outros. Quando a IA ler um desses nomes num comprovante, o aluno é preenchido sozinho.</p>
      {lista.length > 0 && (
        <ul className="mt-4 divide-y rounded-2xl border">
          {lista.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
              <span className="min-w-0 truncate text-sm"><span className="font-semibold text-foreground">{p.nome}</span>{p.parentesco && <span className="text-muted-foreground"> · {p.parentesco}</span>}</span>
              <button type="button" onClick={() => remover(p.id)} aria-label={`Remover ${p.nome}`} className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="block text-sm font-semibold text-foreground">Nome do pagador<input value={nome} onChange={(e) => setNome(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); adicionar(); } }} placeholder="Ex.: José da Silva" className={inputCls} /></label>
        <label className="block text-sm font-semibold text-foreground">Parentesco<input value={parentesco} onChange={(e) => setParentesco(e.target.value)} placeholder="Ex.: Avô" className={inputCls} /></label>
        <button type="button" disabled={!nome.trim()} onClick={adicionar} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"><UserPlus className="h-4 w-4" />Adicionar</button>
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-destructive">{erro}</p>}
    </section>
  );
}
