import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { ClienteForm } from "@/components/cliente-form";
import { HistoricoAluno } from "@/components/historico-aluno";
import { PagadoresAluno } from "@/components/pagadores-aluno";
import { cabeca } from "@/lib/cabeca";

export const Route = createFileRoute("/cadastros/clientes/$id")({
  head: () => cabeca("Alterar Aluno"),
  component: Pagina,
});

function Pagina() {
  const { id } = Route.useParams();
  return (
    <PaginaInterna titulo="Alterar Aluno" trilha={[{ label: "Cadastros" }, { label: "Alunos", to: "/cadastros/clientes" }, { label: "Alterar Aluno" }]}>
      {(userId) => <Editar id={id} userId={userId} />}
    </PaginaInterna>
  );
}

function Editar({ id, userId }: { id: string; userId: string }) {\n  const [autorizado, setAutorizado] = useState(false);\n  const [pin, setPin] = useState("");\n  const [erroPin, setErroPin] = useState("");
  const { data, isPending } = useQuery({
    queryKey: ["clientes", "um", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    gcTime: 0,
  });
  if (isPending) return null;
  if (!data) return <p className="rounded-3xl border bg-card p-8 text-center text-muted-foreground">Aluno não encontrado.</p>;
  if (!autorizado) return <div className="mx-auto max-w-sm rounded-2xl border bg-card p-6"><h2 className="font-bold text-foreground">Autorizar alteração</h2><p className="mt-1 text-sm text-muted-foreground">Digite o PIN para editar este cadastro.</p><form onSubmit={(e)=>{e.preventDefault();if(pin==="2006")setAutorizado(true);else setErroPin("PIN incorreto.");}} className="mt-4 space-y-3"><input autoFocus type="password" inputMode="numeric" maxLength={4} value={pin} onChange={e=>setPin(e.target.value.replace(/\\D/g,"").slice(0,4))} className="w-full rounded-xl border bg-background p-3 text-center tracking-[0.5em]" placeholder="PIN 4 dígitos"/>{erroPin&&<p className="text-sm text-destructive">{erroPin}</p>}<button disabled={pin.length!==4} className="w-full rounded-xl bg-primary p-3 font-semibold text-primary-foreground disabled:opacity-40">Confirmar PIN</button></form></div>;\n  return (<><HistoricoAluno userId={userId} aluno={data} /><ClienteForm userId={userId} inicial={data} /><PagadoresAluno userId={userId} clienteId={data.id} /></>);
}
