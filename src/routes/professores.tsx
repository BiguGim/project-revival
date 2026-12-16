import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { cabeca } from "@/lib/cabeca";
import { btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Tables } from "@/integrations/supabase/types";

type Professor = Pick<Tables<"professores">, "id" | "nome" | "email" | "codigo" | "disciplina" | "turmas" | "telefone" | "endereco">;
const DEMONSTRACAO: Omit<Professor, "id">[] = [
  { nome: "Prof.ª Elizabeth Johnson", email: "elizabeth@escola.edu", codigo: "SJ-ENG-123", disciplina: "Língua Inglesa e Literatura", turmas: "9A, 10B", telefone: "(21) 5555-0101", endereco: "Rua das Flores, 123 · Centro" },
  { nome: "Prof. Carlos Garcia", email: "carlos@escola.edu", codigo: "GRC-HIS-456", disciplina: "História", turmas: "8C, 11A", telefone: "(21) 5555-0102", endereco: "Av. Brasil, 456 · Centro" },
  { nome: "Prof.ª Angela Jackson", email: "angela@escola.edu", codigo: "JCK-MAT-789", disciplina: "Matemática", turmas: "7A, 12 AP", telefone: "(21) 5555-0103", endereco: "Rua das Palmeiras, 789" },
  { nome: "Prof. Luís Rodrigues", email: "luis@escola.edu", codigo: "ROD-DRA-012", disciplina: "Artes Cênicas", turmas: "Clube de Teatro", telefone: "(21) 5555-0104", endereco: "Rua do Ipê, 12" },
  { nome: "Prof.ª Susan Chen", email: "susan@escola.edu", codigo: "CHN-SCI-345", disciplina: "Ciências", turmas: "8B, 9B", telefone: "(21) 5555-0105", endereco: "Rua Birches, 345" },
  { nome: "Prof. William Blake", email: "william@escola.edu", codigo: "THM-HIS-678", disciplina: "História", turmas: "10A, 11A", telefone: "(21) 5555-0106", endereco: "Rua Cedro, 678" },
  { nome: "Prof.ª Emily Lee", email: "emily@escola.edu", codigo: "LEE-ENG-901", disciplina: "Inglês", turmas: "7B, 8A", telefone: "(21) 5555-0107", endereco: "Rua Walnut, 901" },
  { nome: "Prof. Fernando Davis", email: "fernando@escola.edu", codigo: "HER-SPA-234", disciplina: "Espanhol", turmas: "Espanhol I, II", telefone: "(21) 5555-0108", endereco: "Rua Spruce, 234" },
  { nome: "Prof.ª Laura Lopez", email: "laura@escola.edu", codigo: "LOP-MAT-567", disciplina: "Matemática", turmas: "7C, Pré-Álgebra", telefone: "(21) 5555-0109", endereco: "Rua Redwood, 567" },
  { nome: "Prof. Daniel Kim", email: "daniel@escola.edu", codigo: "KIM-ART-890", disciplina: "Artes", turmas: "Arte I, II", telefone: "(21) 5555-0110", endereco: "Rua Fir, 890" },
];

export const Route = createFileRoute("/professores")({
  head: () => cabeca("Professores"),
  component: () => <PaginaInterna titulo="Professores" trilha={[{ label: "Professores" }]}>{(userId) => <ListaProfessores userId={userId} />}</PaginaInterna>,
});

function ListaProfessores({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [novoAberto, setNovoAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [disciplina, setDisciplina] = useState("");
  const [turmas, setTurmas] = useState("");
  const [telefone, setTelefone] = useState("");
  const [endereco, setEndereco] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const { data: cadastrados = [], isPending } = useQuery({
    queryKey: ["professores", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("professores").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const demonstracao = cadastrados.length === 0;
  const professores: Professor[] = demonstracao
    ? DEMONSTRACAO.map((p, i) => ({ ...p, id: `demo-${i}` }))
    : cadastrados;
  const filtrados = useMemo(() => professores.filter((p) => [p.nome, p.email, p.codigo, p.disciplina, p.turmas, p.telefone, p.endereco].join(" ").toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"))), [professores, busca]);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !disciplina.trim()) return setErro("Informe o nome e a disciplina do professor.");
    setSalvando(true);
    setErro("");
    const { error } = await supabase.from("professores").insert({
      nome: nome.trim(), email: email.trim(), codigo: codigo.trim(), disciplina: disciplina.trim(),
      turmas: turmas.trim(), telefone: telefone.trim(), endereco: endereco.trim(),
    });
    setSalvando(false);
    if (error) return setErro("Não foi possível cadastrar. Verifique a conexão e tente novamente.");
    await qc.invalidateQueries({ queryKey: ["professores", userId] });
    setNome(""); setEmail(""); setCodigo(""); setDisciplina(""); setTurmas(""); setTelefone(""); setEndereco("");
    setNovoAberto(false);
  };

  if (isPending) return null;
  return <div className="space-y-4">
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="font-bold text-foreground">Lista de Professores</h2><p className="text-xs text-muted-foreground">{filtrados.length} professores encontrados</p></div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar professor" className="h-10 w-full rounded-full border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
        <button type="button" onClick={() => { setErro(""); setNovoAberto(true); }} className={btnPrimario}><Plus className="mr-1 inline h-4 w-4" />Cadastrar professor</button>
      </div>
    </div>
    <div className="overflow-x-auto rounded-3xl border bg-card p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-semibold text-foreground">Todos os professores</h3>{demonstracao && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Dados demonstrativos</span>}</div>
      <table className="w-full min-w-[68rem] text-sm">
        <thead><tr className="bg-sky-50 text-left text-slate-600 dark:bg-sky-950/50 dark:text-sky-100"><th className="rounded-l-lg px-3 py-3">Professor</th><th className="px-3 py-3">Código</th><th className="px-3 py-3">Disciplina</th><th className="px-3 py-3">Turmas</th><th className="px-3 py-3">Telefone</th><th className="rounded-r-lg px-3 py-3">Endereço</th></tr></thead>
        <tbody>{filtrados.map((p) => <tr key={p.id} className="border-b last:border-0 text-muted-foreground hover:bg-muted/40">
          <td className="px-3 py-3"><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{p.nome.split(" ").filter((x) => !["Prof.", "Prof.ª"].includes(x)).map((x) => x[0]).slice(0, 2).join("").toUpperCase()}</span><span><span className="block font-medium text-foreground">{p.nome}</span><span className="block text-xs">{p.email || "—"}</span></span></div></td>
          <td className="px-3 py-3 font-medium text-foreground">{p.codigo || "—"}</td><td className="px-3 py-3">{p.disciplina}</td><td className="px-3 py-3">{p.turmas || "—"}</td><td className="px-3 py-3">{p.telefone || "—"}</td><td className="px-3 py-3">{p.endereco || "—"}</td>
        </tr>)}</tbody>
      </table>
      {filtrados.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Nenhum professor encontrado.</p>}
      {demonstracao && <p className="mt-4 text-xs text-muted-foreground">Os nomes exibidos são demonstrativos. Ao cadastrar o primeiro professor, a lista passará a mostrar os cadastros reais.</p>}
    </div>
    <Dialog open={novoAberto} onOpenChange={setNovoAberto}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>Cadastrar novo professor</DialogTitle><DialogDescription>Preencha os dados para adicionar o professor à equipe.</DialogDescription></DialogHeader>
        <form onSubmit={salvar} className="grid gap-4">
          <label className="grid gap-1 text-sm font-semibold text-foreground">Nome completo *<input required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do professor" className={inputCls} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold text-foreground">E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="professor@escola.com" className={inputCls} /></label>
            <label className="grid gap-1 text-sm font-semibold text-foreground">Código / ID<input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: PROF-001" className={inputCls} /></label>
            <label className="grid gap-1 text-sm font-semibold text-foreground">Disciplina *<input required value={disciplina} onChange={(e) => setDisciplina(e.target.value)} placeholder="Ex.: Matemática" className={inputCls} /></label>
            <label className="grid gap-1 text-sm font-semibold text-foreground">Turmas<input value={turmas} onChange={(e) => setTurmas(e.target.value)} placeholder="Ex.: 7A, 8B" className={inputCls} /></label>
            <label className="grid gap-1 text-sm font-semibold text-foreground">Telefone<input type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(21) 99999-9999" className={inputCls} /></label>
            <label className="grid gap-1 text-sm font-semibold text-foreground">Endereço<input value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro" className={inputCls} /></label>
          </div>
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setNovoAberto(false)} className={btnNeutro}><X className="mr-1 inline h-4 w-4" />Cancelar</button><button type="submit" disabled={salvando} className={btnPrimario}>{salvando ? "Salvando…" : "Salvar professor"}</button></div>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
