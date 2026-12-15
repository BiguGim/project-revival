import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, GraduationCap, Search, Users } from "lucide-react";
import { NotasAluno } from "@/components/notas-aluno";
import { PaginaInterna } from "@/components/pagina-interna";
import { Vazio, btnContorno, inputCls } from "@/components/campos";
import { FichaPedagogica } from "@/components/ficha-pedagogica";
import { cabeca } from "@/lib/cabeca";
import { q } from "@/lib/consultas";
import { mesAtual } from "@/lib/diario";
import { filtrarAlunos } from "@/lib/pedagogico";

export const Route = createFileRoute("/informacoes")({
  head: () => cabeca("Informações e Desempenho"),
  component: () => (
    <PaginaInterna titulo="Informações / Desempenho" trilha={[{ label: "Informações / Desempenho" }]}>
      {(userId) => <Informacoes userId={userId} />}
    </PaginaInterna>
  ),
});

function Informacoes({ userId }: { userId: string }) {
  const { data: alunos = [], isPending } = useQuery(q.clientes(userId));
  const [busca, setBusca] = useState("");
  const [mes, setMes] = useState(mesAtual());
  const [selecionado, setSelecionado] = useState<{ id: string; nome: string } | null>(null);
  const [notas, setNotas] = useState<{ id: string; nome: string } | null>(null);
  const filtrados = useMemo(() => filtrarAlunos(alunos, busca), [alunos, busca]);

  if (isPending) return null;
  if (!alunos.length) return <Vazio titulo="Cadastre seus alunos para acompanhar o desempenho" acao={<Link to="/cadastros/clientes/novo" className={btnContorno}>Cadastrar aluno</Link>}><p>Depois do cadastro, a ficha pedagógica de cada aluno aparece aqui.</p></Vazio>;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <section className="overflow-hidden rounded-3xl border bg-card">
        <div className="border-b p-5">
          <label className="block text-sm font-semibold text-foreground">Pesquisar aluno
            <span className="relative mt-1.5 block">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input type="search" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite o nome para filtrar" className={`${inputCls} mt-0 pl-11`} />
            </span>
          </label>
          <p className="mt-3 text-xs text-muted-foreground">{filtrados.length} de {alunos.length} alunos · clique em um nome para abrir a ficha, ou em “Notas” para lançar as notas dos bimestres ou trimestres.</p>
        </div>
        <div className="max-h-[34rem] overflow-y-auto scroll-smooth p-2" aria-label="Lista de alunos">
          {filtrados.map((a) => <div key={a.id} className="flex items-center gap-2"><button type="button" onClick={() => setSelecionado({ id: a.id, nome: a.nome })} className="group flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-accent">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary-foreground">{a.nome.trim().charAt(0).toLocaleUpperCase("pt-BR")}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-foreground">{a.nome}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{a.turma || "Sem turma"}{a.colegio ? ` · ${a.colegio}` : ""}</span></span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-foreground" />
          </button><button type="button" aria-label={`Lançar notas de ${a.nome}`} onClick={() => setNotas({ id: a.id, nome: a.nome })} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/10"><GraduationCap className="h-3.5 w-3.5" />Notas</button></div>)}
          {!filtrados.length && <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nenhum aluno encontrado para “{busca}”.</p>}
        </div>
      </section>
      <aside className="rounded-3xl border bg-card p-5">
        <Users className="h-6 w-6 text-primary-foreground" />
        <h2 className="mt-3 text-sm font-bold text-foreground">Mês da ficha</h2>
        <p className="mt-1 text-xs text-muted-foreground">Escolha o mês antes de abrir um aluno. O Diário abre direto no mês que já está selecionado lá.</p>
        <label className="mt-4 block text-sm font-semibold text-foreground">Referência
          <input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} className={inputCls} />
        </label>
      </aside>
      {notas && <NotasAluno key={notas.id} userId={userId} aluno={notas} onFechar={() => setNotas(null)} />}
      {selecionado && <FichaPedagogica key={`${selecionado.id}-${mes}`} userId={userId} aluno={selecionado} mes={mes} onFechar={() => setSelecionado(null)} />}
    </div>
  );
}
