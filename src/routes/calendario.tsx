import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PaginaInterna } from "@/components/pagina-interna";
import { CalendarioAgenda } from "@/components/calendario-agenda";
import { q } from "@/lib/consultas";
import { cabeca } from "@/lib/cabeca";
import { agendaMensalidades } from "@/lib/agenda";

export const Route = createFileRoute("/calendario")({
  head: () => cabeca("Calendário e agenda"),
  component: () => <PaginaInterna titulo="Calendário" trilha={[{ label: "Calendário" }]}>{(userId) => <Agenda userId={userId} />}</PaginaInterna>,
});

function Agenda({ userId }: { userId: string }) {
  const { data: alunos = [], isPending, error } = useQuery(q.clientes(userId));
  const eventos = agendaMensalidades(alunos);
  return <div className="w-full max-w-none">
    <p className="mb-5 text-sm text-muted-foreground">Aniversários dos estudantes e próximas mensalidades, organizados por dia. Selecione uma data para ver a agenda.</p>
    {isPending ? <p role="status">Carregando agenda…</p> : error ? <p role="alert">Não foi possível carregar a agenda. Tente novamente.</p> : <CalendarioAgenda alunos={alunos} eventos={eventos} completo demonstracao />}
  </div>;
}