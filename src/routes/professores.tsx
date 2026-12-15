import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, GraduationCap, SlidersHorizontal, Plus, Pencil, Trash2 } from "lucide-react";
import { PaginaInterna } from "@/components/pagina-interna";
import { cabeca } from "@/lib/cabeca";

type Professor = { nome: string; email: string; codigo: string; disciplina: string; turmas: string; telefone: string; endereco: string; iniciais: string };
const PROFESSORES: Professor[] = [
  { nome: "Prof.ª Elizabeth Johnson", email: "elizabeth@escola.edu", codigo: "SJ-ENG-123", disciplina: "Língua Inglesa e Literatura", turmas: "9A, 10B", telefone: "(21) 5555-0101", endereco: "Rua das Flores, 123 · Centro", iniciais: "EJ" },
  { nome: "Prof. Carlos Garcia", email: "carlos@escola.edu", codigo: "GRC-HIS-456", disciplina: "História", turmas: "8C, 11A", telefone: "(21) 5555-0102", endereco: "Av. Brasil, 456 · Centro", iniciais: "CG" },
  { nome: "Prof.ª Angela Jackson", email: "angela@escola.edu", codigo: "JCK-MAT-789", disciplina: "Matemática", turmas: "7A, 12 AP", telefone: "(21) 5555-0103", endereco: "Rua das Palmeiras, 789", iniciais: "AJ" },
  { nome: "Prof. Luís Rodrigues", email: "luis@escola.edu", codigo: "ROD-DRA-012", disciplina: "Artes Cênicas", turmas: "Clube de Teatro", telefone: "(21) 5555-0104", endereco: "Rua do Ipê, 12", iniciais: "LR" },
  { nome: "Prof.ª Susan Chen", email: "susan@escola.edu", codigo: "CHN-SCI-345", disciplina: "Ciências", turmas: "8B, 9B", telefone: "(21) 5555-0105", endereco: "Rua Birches, 345", iniciais: "SC" },
  { nome: "Prof. William Blake", email: "william@escola.edu", codigo: "THM-HIS-678", disciplina: "História", turmas: "10A, 11A", telefone: "(21) 5555-0106", endereco: "Rua Cedro, 678", iniciais: "WB" },
  { nome: "Prof.ª Emily Lee", email: "emily@escola.edu", codigo: "LEE-ENG-901", disciplina: "Inglês", turmas: "7B, 8A", telefone: "(21) 5555-0107", endereco: "Rua Walnut, 901", iniciais: "EL" },
  { nome: "Prof. Fernando Davis", email: "fernando@escola.edu", codigo: "HER-SPA-234", disciplina: "Espanhol", turmas: "Espanhol I, II", telefone: "(21) 5555-0108", endereco: "Rua Spruce, 234", iniciais: "FD" },
  { nome: "Prof.ª Laura Lopez", email: "laura@escola.edu", codigo: "LOP-MAT-567", disciplina: "Matemática", turmas: "7C, Pré-Álgebra", telefone: "(21) 5555-0109", endereco: "Rua Redwood, 567", iniciais: "LL" },
  { nome: "Prof. Daniel Kim", email: "daniel@escola.edu", codigo: "KIM-ART-890", disciplina: "Artes", turmas: "Arte I, II", telefone: "(21) 5555-0110", endereco: "Rua Fir, 890", iniciais: "DK" },
];

export const Route = createFileRoute("/professores")({
  head: () => cabeca("Professores"),
  component: () => <PaginaInterna titulo="Professores" trilha={[{ label: "Professores" }]}><() => <ListaProfessores /></PaginaInterna>,
});

function ListaProfessores() {
  const [busca, setBusca] = useState("");
  const filtrados = useMemo(() => PROFESSORES.filter((p) => [p.nome, p.email, p.codigo, p.disciplina, p.turmas, p.telefone, p.endereco].join(" ").toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"))), [busca]);
  return <div className="space-y-4">
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="font-bold text-foreground">Lista de Professores</h2><p className="text-xs text-muted-foreground">{filtrados.length} professores encontrados</p></div>
      <div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar ID, nome ou disciplina" className="h-10 w-full rounded-full border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
    </div>
    <div className="overflow-x-auto rounded-3xl border bg-card p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-semibold text-foreground">Todos os professores</h3><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Dados demonstrativos</span></div>
      <table className="w-full min-w-[68rem] text-sm">
        <thead><tr className="bg-sky-50 text-left text-slate-600 dark:bg-sky-950/50 dark:text-sky-100"><th className="rounded-l-lg px-3 py-3">Professor</th><th className="px-3 py-3">Código</th><th className="px-3 py-3">Disciplina</th><th className="px-3 py-3">Turmas</th><th className="px-3 py-3">Telefone</th><th className="px-3 py-3">Endereço</th><th className="rounded-r-lg px-3 py-3 text-right">Ação</th></tr></thead>
        <tbody>{filtrados.map((p) => <tr key={p.codigo} className="border-b last:border-0 text-muted-foreground hover:bg-muted/40">
          <td className="px-3 py-3"><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{p.iniciais}</span><span><span className="block font-medium text-foreground">{p.nome}</span><span className="block text-xs">{p.email}</span></span></div></td>
          <td className="px-3 py-3 font-medium text-foreground">{p.codigo}</td><td className="px-3 py-3">{p.disciplina}</td><td className="px-3 py-3">{p.turmas}</td><td className="px-3 py-3">{p.telefone}</td><td className="px-3 py-3">{p.endereco}</td><td className="px-3 py-3 text-right text-muted-foreground">—</td>
        </tr>)}</tbody>
      </table>
      {filtrados.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Nenhum professor encontrado.</p>}
      <p className="mt-4 text-xs text-muted-foreground">Esta lista é apenas demonstrativa. Os professores exibidos não foram cadastrados no banco de dados.</p>
    </div>
  </div>;
}
