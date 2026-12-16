import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, X, BookOpen, UserRound, Camera, Pencil, Trash2 } from "lucide-react";
import { FotoAluno } from "@/components/foto-aluno";
import { supabase } from "@/integrations/supabase/client";
import { PaginaInterna } from "@/components/pagina-interna";
import { cabeca } from "@/lib/cabeca";
import { btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { q } from "@/lib/consultas";
import type { Tables } from "@/integrations/supabase/types";

type Professor = Pick<Tables<"professores">, "id" | "nome" | "email" | "codigo" | "disciplina" | "turmas" | "telefone" | "data_nascimento" | "enderecos" | "foto">;
type Endereco = { cep: string; endereco: string; numero: string; complemento: string; bairro: string; cidade: string; estado: string; nome: string };
const ENDERECO_VAZIO: Endereco = { cep: "", endereco: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "", nome: "" };

const DISCIPLINAS: { etapa: string; itens: string[] }[] = [
  { etapa: "Alfabetização e Educação Infantil", itens: ["Alfabetização", "Letramento", "Educação Infantil", "Pré-escola", "Psicomotricidade", "Literatura Infantil"] },
  { etapa: "Ensino Fundamental — Anos Iniciais", itens: ["Língua Portuguesa", "Matemática", "Ciências", "História", "Geografia", "Arte", "Educação Física", "Inglês", "Ensino Religioso", "Informática Educativa", "Música", "Leitura e Produção Textual"] },
  { etapa: "Ensino Fundamental — Anos Finais", itens: ["Língua Portuguesa", "Redação", "Literatura", "Matemática", "Álgebra", "Geometria", "Ciências", "Biologia", "Física", "Química", "História", "Geografia", "Geometria", "Arte", "Educação Física", "Inglês", "Espanhol", "Francês", "Ensino Religioso", "Filosofia", "Robótica", "Tecnologia e Inovação"] },
  { etapa: "Ensino Médio", itens: ["Língua Portuguesa", "Redação", "Literatura", "Matemática", "Matemática Financeira", "Biologia", "Física", "Química", "História", "Geografia", "Filosofia", "Sociologia", "Inglês", "Espanhol", "Arte", "Educação Física", "Projeto de Vida", "Itinerários Formativos", "Empreendedorismo", "Programação", "Educação Financeira", "Atualidades"] },
  { etapa: "Cursos e atividades complementares", itens: ["Libras", "Música", "Teatro", "Dança", "Artes Visuais", "Xadrez", "Reforço escolar"] },
];

const DEMONSTRACAO: Omit<Professor, "id">[] = [
  { nome: "Prof.ª Elizabeth Johnson", email: "elizabeth@escola.edu", codigo: "SJ-ENG-123", disciplina: "Língua Inglesa e Literatura", turmas: "9A, 10B", telefone: "(21) 5555-0101", foto: "", data_nascimento: "1985-04-12", enderecos: [{ ...ENDERECO_VAZIO, cep: "20000-000", endereco: "Rua das Flores", numero: "123", bairro: "Centro", cidade: "Rio de Janeiro", estado: "RJ" }] },
  { nome: "Prof. Carlos Garcia", email: "carlos@escola.edu", codigo: "GRC-HIS-456", disciplina: "História", turmas: "8C, 11A", telefone: "(21) 5555-0102", foto: "", data_nascimento: "1979-09-23", enderecos: [{ ...ENDERECO_VAZIO, endereco: "Av. Brasil", numero: "456", bairro: "Centro", cidade: "Rio de Janeiro", estado: "RJ" }] },
  { nome: "Prof.ª Angela Jackson", email: "angela@escola.edu", codigo: "JCK-MAT-789", disciplina: "Matemática", turmas: "7A, 12 AP", telefone: "(21) 5555-0103", foto: "", data_nascimento: "1990-02-08", enderecos: [{ ...ENDERECO_VAZIO, endereco: "Rua das Palmeiras", numero: "789", bairro: "Jardim", cidade: "Duque de Caxias", estado: "RJ" }] },
  { nome: "Prof. Luís Rodrigues", email: "luis@escola.edu", codigo: "ROD-DRA-012", disciplina: "Artes Cênicas", turmas: "Clube de Teatro", telefone: "(21) 5555-0104", foto: "", data_nascimento: "1988-11-30", enderecos: [{ ...ENDERECO_VAZIO, endereco: "Rua do Ipê", numero: "12", bairro: "Centro", cidade: "Duque de Caxias", estado: "RJ" }] },
  { nome: "Prof.ª Susan Chen", email: "susan@escola.edu", codigo: "CHN-SCI-345", disciplina: "Ciências", turmas: "8B, 9B", telefone: "(21) 5555-0105", foto: "", data_nascimento: "1982-06-17", enderecos: [{ ...ENDERECO_VAZIO, endereco: "Rua Birches", numero: "345", bairro: "Jardim", cidade: "Rio de Janeiro", estado: "RJ" }] },
];

export const Route = createFileRoute("/professores")({
  head: () => cabeca("Professores"),
  component: () => <PaginaInterna titulo="Professores" trilha={[{ label: "Professores" }]}>{(userId) => <ListaProfessores userId={userId} />}</PaginaInterna>,
});

function ListaProfessores({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [novoAberto, setNovoAberto] = useState(false);
  const [professorEditando, setProfessorEditando] = useState<string | null>(null);
  const [professorSelecionado, setProfessorSelecionado] = useState<Professor | null>(null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [disciplinas, setDisciplinas] = useState<string[]>([]);
  const [novaDisciplina, setNovaDisciplina] = useState("");
  const [turmasSelecionadas, setTurmasSelecionadas] = useState<string[]>([]);
  const [telefone, setTelefone] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [novaFoto, setNovaFoto] = useState<File | null>(null);
  const [previaFoto, setPreviaFoto] = useState("");
  const [enderecos, setEnderecos] = useState<Endereco[]>([ENDERECO_VAZIO]);
  const mudarEndereco = (i: number, campo: keyof Endereco, valor: string) => setEnderecos((lista) => lista.map((en, j) => j === i ? { ...en, [campo]: valor } : en));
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
  const { data: horarios = [], isLoading: carregandoHorarios } = useQuery(q.turmas(userId));
  const demonstracao = cadastrados.length === 0;
  const professores: Professor[] = demonstracao ? DEMONSTRACAO.map((p, i) => ({ ...p, id: `demo-${i}` })) : cadastrados;
  const filtrados = useMemo(() => professores.filter((p) => [p.nome, p.email, p.codigo, p.disciplina, p.turmas, p.telefone, JSON.stringify(p.enderecos ?? [])].join(" ").toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"))), [professores, busca]);

  const adicionarDisciplina = () => {
    const valor = novaDisciplina.trim();
    if (!valor) return;
    setDisciplinas((atual) => atual.some((x) => x.toLocaleLowerCase("pt-BR") === valor.toLocaleLowerCase("pt-BR")) ? atual : [...atual, valor]);
    setNovaDisciplina("");
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return setErro("Informe o nome completo do professor.");
    if (disciplinas.length === 0) return setErro("Selecione pelo menos uma disciplina.");
    if (horarios.length > 0 && turmasSelecionadas.length === 0) return setErro("Selecione pelo menos um horário/turma cadastrado.");
    setSalvando(true);
    setErro("");
    let fotoPath = professorSelecionado?.foto ?? "";
    if (novaFoto) {
      const path = `${userId}/${crypto.randomUUID()}-${novaFoto.name.replace(/[^\w.-]/g, "_")}`;
      const up = await supabase.storage.from("fotos-alunos").upload(path, novaFoto);
      if (up.error) { setSalvando(false); return setErro("Não foi possível enviar a foto. Tente outra imagem (até 5 MB)."); }
      fotoPath = path;
    }
    const registro = {
      nome: nome.trim(), email: email.trim(), codigo: codigo.trim(),
      disciplina: disciplinas.join(", "), turmas: turmasSelecionadas.join(", "), telefone: telefone.trim(), foto: fotoPath, data_nascimento: nascimento || null, enderecos: enderecos.filter((en) => Object.values(en).some((v) => v.trim())),
    };
    const { error } = professorEditando
      ? await supabase.from("professores").update(registro).eq("id", professorEditando)
      : await supabase.from("professores").insert(registro);
    setSalvando(false);
    if (error) return setErro("Não foi possível salvar o professor. Verifique a conexão e tente novamente.");
    await qc.invalidateQueries({ queryKey: ["professores", userId] });
    limparFormulario();
    setNovoAberto(false);
  };

  const limparFormulario = () => {
    setProfessorEditando(null); setProfessorSelecionado(null); setNome(""); setEmail(""); setCodigo("");
    setDisciplinas([]); setNovaDisciplina(""); setTurmasSelecionadas([]); setTelefone(""); setNascimento("");
    setNovaFoto(null); setPreviaFoto(""); setEnderecos([ENDERECO_VAZIO]); setErro("");
  };
  const editar = (p: Professor) => {
    if (String(p.id).startsWith("demo-")) return;
    limparFormulario(); setProfessorEditando(String(p.id)); setProfessorSelecionado(p);
    setNome(p.nome ?? ""); setEmail(p.email ?? ""); setCodigo(p.codigo ?? "");
    setDisciplinas((p.disciplina ?? "").split(",").map((x) => x.trim()).filter(Boolean));
    setTurmasSelecionadas((p.turmas ?? "").split(",").map((x) => x.trim()).filter(Boolean));
    setTelefone(p.telefone ?? ""); setNascimento(p.data_nascimento ?? "");
    setPreviaFoto(p.foto ? supabase.storage.from("fotos-alunos").getPublicUrl(p.foto).data.publicUrl : "");
    setEnderecos(Array.isArray(p.enderecos) && p.enderecos.length ? p.enderecos as Endereco[] : [ENDERECO_VAZIO]);
    setNovoAberto(true);
  };
  const excluir = async (p: Professor) => {
    if (String(p.id).startsWith("demo-")) return;
    if (!window.confirm(`Deseja realmente excluir o cadastro de ${p.nome}? Esta ação não poderá ser desfeita.`)) return;
    const { error } = await supabase.from("professores").delete().eq("id", p.id);
    if (error) { window.alert("Não foi possível excluir o professor. Tente novamente."); return; }
    await qc.invalidateQueries({ queryKey: ["professores", userId] });
  };

  return <div className="space-y-4">
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="font-bold text-foreground">Lista de Professores</h2><p className="text-xs text-muted-foreground">{filtrados.length} professores encontrados</p></div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar professor" className="h-10 w-full rounded-full border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
        <button type="button" onClick={() => { limparFormulario(); setNovoAberto(true); }} className={btnPrimario}><Plus className="mr-1 inline h-4 w-4" />Cadastrar professor</button>
      </div>
    </div>
    <div className="overflow-x-auto rounded-3xl border bg-card p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-semibold text-foreground">Todos os professores</h3>{demonstracao && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Dados demonstrativos</span>}</div>
      <table className="w-full min-w-[68rem] text-sm">
        <thead><tr className="bg-sky-50 text-left text-slate-600 dark:bg-sky-950/50 dark:text-sky-100"><th className="rounded-l-lg px-3 py-3">Professor</th><th className="px-3 py-3">Código</th><th className="px-3 py-3">Disciplina(s)</th><th className="px-3 py-3">Turma/horário</th><th className="px-3 py-3">Telefone</th><th className="px-3 py-3">Aniversário</th><th className="rounded-r-lg px-3 py-3">Ações</th></tr></thead>
        <tbody>{filtrados.map((p) => <tr key={p.id} className="border-b last:border-0 text-muted-foreground hover:bg-muted/40">
          <td className="px-3 py-3"><div className="flex items-center gap-3">{p.foto ? <FotoAluno path={p.foto} className="h-9 w-9" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{p.nome.split(" ").filter((x) => !["Prof.", "Prof.ª"].includes(x)).map((x) => x[0]).slice(0, 2).join("").toUpperCase()}</span>}<span><span className="block font-medium text-foreground">{p.nome}</span><span className="block text-xs">{p.email || "—"}</span></span></div></td>
          <td className="px-3 py-3 font-medium text-foreground">{p.codigo || "—"}</td><td className="px-3 py-3">{p.disciplina}</td><td className="px-3 py-3">{p.turmas || "—"}</td><td className="px-3 py-3">{p.telefone || "—"}</td><td className="px-3 py-3">{p.data_nascimento ? new Date(`${p.data_nascimento}T12:00:00`).toLocaleDateString("pt-BR") : "—"}</td><td className="px-3 py-3"><div className="flex gap-2"><button type="button" title="Alterar cadastro" onClick={() => editar(p)} disabled={String(p.id).startsWith("demo-")} className="rounded-lg p-2 text-primary hover:bg-primary/10 disabled:opacity-30"><Pencil className="h-4 w-4" /></button><button type="button" title="Excluir cadastro" onClick={() => excluir(p)} disabled={String(p.id).startsWith("demo-")} className="rounded-lg p-2 text-destructive hover:bg-destructive/10 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button></div></td>
        </tr>)}</tbody>
      </table>
      {filtrados.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Nenhum professor encontrado.</p>}
      {demonstracao && <p className="mt-4 text-xs text-muted-foreground">Os nomes exibidos são demonstrativos. Ao cadastrar o primeiro professor, a lista passará a mostrar os cadastros reais.</p>}
    </div>
    <Dialog open={novoAberto} onOpenChange={(aberto) => { setNovoAberto(aberto); if (!aberto) limparFormulario(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{professorEditando ? "Alterar cadastro do professor" : "Cadastrar novo professor"}</DialogTitle><DialogDescription>Preencha os dados do professor seguindo o padrão do cadastro de alunos. Os campos de responsável, colégio e cobrança não se aplicam.</DialogDescription></DialogHeader>
        <form onSubmit={salvar} className="divide-y rounded-2xl border bg-card">
          <section className="space-y-4 p-5">
            <div className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary-foreground" /><h3 className="font-semibold text-foreground">Dados do professor</h3></div>
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-start">
              <label className="flex h-28 w-28 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-full border-2 border-dashed border-border bg-background text-center text-xs text-muted-foreground hover:bg-accent">
                {previaFoto ? <img src={previaFoto} alt="Prévia da foto do professor" className="h-full w-full object-cover" /> : <><Camera className="h-7 w-7" />Adicionar foto</>}
                <input type="file" accept="image/*" aria-label="Foto do professor" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (!f.type.startsWith("image/")) { setErro("Selecione um arquivo de imagem."); return; } if (f.size > 5 * 1024 * 1024) { setErro("A foto deve ter até 5 MB."); return; } setNovaFoto(f); setPreviaFoto(URL.createObjectURL(f)); }} />
              </label>
              <div className="text-xs text-muted-foreground"><p className="font-semibold text-foreground">Foto do professor</p><p>Escolha uma imagem de até 5 MB.</p>{previaFoto && <button type="button" onClick={() => { setNovaFoto(null); setPreviaFoto(""); }} className="mt-2 text-destructive">Remover foto</button>}</div>
            </div>
            <label className="block text-sm font-semibold text-foreground">Nome completo *<input required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome completo do professor" className={inputCls} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-foreground">E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="professor@escola.com" className={inputCls} /></label>
              <label className="block text-sm font-semibold text-foreground">Telefone do professor<input type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(21) 99999-9999" className={inputCls} /></label>
              <label className="block text-sm font-semibold text-foreground">Código / ID<input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: PROF-001" className={inputCls} /></label>
              <label className="block text-sm font-semibold text-foreground">Data de nascimento<input type="date" max="9999-12-31" value={nascimento} onChange={(e) => setNascimento(e.target.value)} className={inputCls} /></label>
            </div>
          </section>
          <section className="space-y-4 p-5">
            <h3 className="font-semibold text-foreground">Endereço</h3>
            {enderecos.map((en, i) => <div key={i} className="space-y-3 rounded-xl border p-3">
              <div className="flex items-center justify-between"><p className="text-sm font-semibold text-foreground">Endereço {String(i + 1).padStart(2, "0")}</p>{i > 0 && <button type="button" onClick={() => setEnderecos((lista) => lista.filter((_, j) => j !== i))} className="text-xs text-destructive">Remover</button>}</div>
              <div className="grid gap-3 sm:grid-cols-6">
                {([["cep","CEP","sm:col-span-2"],["endereco","Logradouro","sm:col-span-4"],["numero","Número","sm:col-span-2"],["complemento","Complemento","sm:col-span-2"],["bairro","Bairro","sm:col-span-2"],["cidade","Cidade","sm:col-span-4"],["estado","Estado","sm:col-span-2"],["nome","Nome do endereço","sm:col-span-4"]] as const).map(([campo,label,span]) => <label key={campo} className={`block text-sm font-semibold text-foreground ${span}`}>{label}<input value={en[campo]} maxLength={campo === "estado" ? 2 : undefined} onChange={(e) => mudarEndereco(i,campo,campo === "estado" ? e.target.value.toUpperCase() : e.target.value)} className={inputCls} /></label>)}
              </div>
            </div>)}
            <button type="button" onClick={() => setEnderecos((lista) => [...lista, ENDERECO_VAZIO])} className="text-sm font-semibold text-primary-foreground"><Plus className="mr-1 inline h-4 w-4" />Adicionar outro endereço</button>
          </section>
          <section className="space-y-4 p-5">
            <div className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-primary-foreground" /><h3 className="font-semibold text-foreground">Disciplinas e horários</h3></div>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground">Disciplinas que leciona *</p>
              {DISCIPLINAS.map((grupo) => <fieldset key={grupo.etapa} className="rounded-xl border p-3">
                <legend className="px-1 text-sm font-semibold text-foreground">{grupo.etapa}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {grupo.itens.map((item) => <label key={item} className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={disciplinas.includes(item)} onChange={(e) => setDisciplinas((atual) => e.target.checked ? (atual.includes(item) ? atual : [...atual, item]) : atual.filter((x) => x !== item))} className="h-4 w-4 accent-primary" />{item}</label>)}
                </div>
              </fieldset>)}
              {disciplinas.filter((d) => !DISCIPLINAS.some((g) => g.itens.includes(d))).length > 0 && <div className="rounded-xl border p-3"><p className="mb-2 text-sm font-semibold text-foreground">Disciplinas adicionadas</p><div className="flex flex-wrap gap-2">{disciplinas.filter((d) => !DISCIPLINAS.some((g) => g.itens.includes(d))).map((d) => <button key={d} type="button" onClick={() => setDisciplinas((atual) => atual.filter((x) => x !== d))} className="rounded-full bg-primary/10 px-3 py-1 text-sm text-primary-foreground">{d} <X className="ml-1 inline h-3 w-3" /></button>)}</div></div>}
              <div className="rounded-xl bg-muted/50 p-3">
                <label className="block text-sm font-semibold text-foreground">Adicionar outra disciplina<input value={novaDisciplina} onChange={(e) => setNovaDisciplina(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); adicionarDisciplina(); } }} placeholder="Digite uma nova disciplina" className={inputCls} /></label>
                <button type="button" onClick={adicionarDisciplina} className="mt-2 text-sm font-semibold text-primary-foreground hover:underline"><Plus className="mr-1 inline h-4 w-4" />Adicionar disciplina</button>
              </div>
              {disciplinas.length > 0 && <p className="text-xs text-muted-foreground">{disciplinas.length} disciplina(s) selecionada(s).</p>}
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-foreground">Turmas / horários (selecione todos os que se aplicam)</label>
              {carregandoHorarios ? <p className="text-sm text-muted-foreground">Carregando horários cadastrados…</p> : horarios.length === 0 ? <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Ainda não há horário cadastrado. Cadastre primeiro um horário na área <strong>Turmas</strong>; depois ele aparecerá aqui para seleção.</div> : <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border p-3">{horarios.map((h) => <label key={h.id} className="flex cursor-pointer items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={turmasSelecionadas.includes(h.rotulo)} onChange={(e) => setTurmasSelecionadas((atual) => e.target.checked ? (atual.includes(h.rotulo) ? atual : [...atual, h.rotulo]) : atual.filter((x) => x !== h.rotulo))} className="h-4 w-4 accent-primary" /><span>{h.rotulo}{h.nome ? ` · ${h.nome}` : ""}</span></label>)}</div>}
              <p className="text-xs text-muted-foreground">As opções são carregadas automaticamente dos horários já cadastrados no sistema.</p>
            </div>
          </section>
          {erro && <p role="alert" className="p-4 text-sm font-medium text-destructive">{erro}</p>}
          <div className="flex justify-end gap-2 p-5"><button type="button" onClick={() => { setNovoAberto(false); limparFormulario(); }} className={btnNeutro}><X className="mr-1 inline h-4 w-4" />Cancelar</button><button type="submit" disabled={salvando || carregandoHorarios} className={btnPrimario}>{salvando ? "Salvando…" : professorEditando ? "Salvar alterações" : "Salvar professor"}</button></div>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
