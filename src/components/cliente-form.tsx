import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Check, FileText, PlusCircle, Trash2 } from "lucide-react";
import { ContratoModal } from "@/components/contrato-modal";
import { ServicoForm } from "@/components/servico-form";
import { ColegioForm } from "@/components/colegio-form";
import { useFotoUrl } from "@/components/foto-aluno";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Campo, Escolha, btnContorno, btnNeutro, btnPrimario, inputCls } from "@/components/campos";
import { parseValor } from "@/lib/cobranca";
import { q } from "@/lib/consultas";
import { ANOS_LETIVOS } from "@/lib/escola";
import { GENEROS, lerGenero, type Genero } from "@/lib/genero";
import { CampoColegio } from "@/components/campo-colegio";
import { adicionarCelular, celularesIniciais, celularesParaSalvar, nomePadrao } from "@/lib/celulares";
import { cadastradoEm, diaDaSemana } from "@/lib/matricula";
import { alternarMes, nomeMes, proximosMeses, type Mensalidade, type MesCobrado } from "@/lib/mensalidade";

const num = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Endereco = { cep: string; endereco: string; numero: string; complemento: string; bairro: string; cidade: string; estado: string; nome: string };
type Perfil = "fisica" | "juridica";
const ENDERECO_VAZIO: Endereco = { cep: "", endereco: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "", nome: "" };
const PERFIS: { id: Perfil; label: string }[] = [{ id: "fisica", label: "Pessoa Física" }, { id: "juridica", label: "Pessoa Jurídica" }];

export function ClienteForm({ userId, inicial }: { userId: string; inicial?: Tables<"clientes"> }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [perfil, setPerfil] = useState<Perfil>(inicial?.perfil === "juridica" ? "juridica" : "fisica");
  const [documento, setDocumento] = useState(inicial?.documento ?? "");
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [responsavel, setResponsavel] = useState(inicial?.responsavel ?? "");
  const [genero, setGenero] = useState<Genero>(lerGenero(inicial?.genero));
  const [turma, setTurma] = useState(inicial?.turma ?? "");
  const { data: horarios = [] } = useQuery(q.turmas(userId));
  const [foto, setFoto] = useState(inicial?.foto ?? "");
  const [novaFoto, setNovaFoto] = useState<File | null>(null);
  const [previa, setPrevia] = useState("");
  const { data: fotoUrl } = useFotoUrl(foto);
  const [email, setEmail] = useState(inicial?.email ?? "");
  const [semEmail, setSemEmail] = useState(inicial?.sem_email ?? false);
  const [telefone, setTelefone] = useState(inicial?.telefone ?? "");
  const [celulares, setCelulares] = useState(() => celularesIniciais(inicial?.celulares, inicial?.celular ?? ""));
  const mudarCelular = (i: number, k: "nome" | "numero", v: string) => setCelulares((cs) => cs.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  const [anoLetivo, setAnoLetivo] = useState(inicial?.ano_letivo ?? "");
  const [colegio, setColegio] = useState(inicial?.colegio ?? "");
  const [nascimento, setNascimento] = useState(inicial?.data_nascimento ?? "");
  const [matricula, setMatricula] = useState(() => inicial ? (inicial.data_matricula ?? "") : new Date().toLocaleDateString("sv-SE"));
  const [enderecos, setEnderecos] = useState<Endereco[]>(() => {
    const salvos = (inicial?.enderecos ?? []) as unknown as Endereco[];
    return salvos.length ? salvos : [ENDERECO_VAZIO];
  });
  const salva = (inicial?.mensalidade ?? null) as unknown as Mensalidade | null;
  const { data: servicos = [] } = useQuery({
    queryKey: ["servicos", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("servicos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [servicoId, setServicoId] = useState(salva?.servico_id ?? "");
  const [servicoNome, setServicoNome] = useState(salva?.servico ?? "");
  const [valorMensal, setValorMensal] = useState(salva ? num(salva.valor) : "");
  const [dia, setDia] = useState("10");
  const [meses, setMeses] = useState<MesCobrado[]>(salva?.meses ?? []);
  const [listaMeses, setListaMeses] = useState(() => {
    const proximos = proximosMeses(new Date().toLocaleDateString("sv-SE").slice(0, 7), 12);
    return [...new Set([...(salva?.meses ?? []).map((x) => x.mes), ...proximos])].sort();
  });
  const opcoes = servicos.filter((s) => s.disponivel || s.id === servicoId);
  const escolher = (id: string, nomeServico: string, valor: number) => {
    if (id === servicoId) { setServicoId(""); setServicoNome(""); setValorMensal(""); setMeses([]); return; }
    setServicoId(id); setServicoNome(nomeServico); setValorMensal(num(valor));
  };
  const [salvando, setSalvando] = useState(false);
  const [mostrarCadastroServico, setMostrarCadastroServico] = useState(false);
  const [mostrarCadastroColegio, setMostrarCadastroColegio] = useState(false);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  useEffect(() => { setPortalRoot(document.body); }, []);
  const [contrato, setContrato] = useState<{ aluno: Tables<"clientes">; novo: boolean } | null>(null);
  const [erro, setErro] = useState("");
  const doc = perfil === "fisica" ? "CPF" : "CNPJ";
  const mudar = (i: number, k: keyof Endereco, v: string) => setEnderecos((es) => es.map((e, j) => (j === i ? { ...e, [k]: v } : e)));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (servicoId && meses.some((x) => !x.vencimento)) return setErro("Informe a data de vencimento de cada mês marcado.");
    setSalvando(true); setErro("");
    let fotoPath = foto;
    if (novaFoto) {
      const path = `${userId}/${crypto.randomUUID()}-${novaFoto.name.replace(/[^\w.-]/g, "_")}`;
      const up = await supabase.storage.from("fotos-alunos").upload(path, novaFoto);
      if (up.error) { setSalvando(false); return setErro("Não foi possível enviar a foto. Tente outra imagem (até 5 MB)."); }
      fotoPath = path;
    }
    const mensalidade: Mensalidade | null = servicoId ? { ...(salva ?? {}), servico_id: servicoId, servico: servicoNome, valor: parseValor(valorMensal), meses } : null;
    const celularesSalvos = celularesParaSalvar(celulares);
    const reg = { perfil, documento, nome: nome.trim(), responsavel: responsavel.trim(), genero, turma, foto: fotoPath, email: semEmail ? "" : email, email_secundario: "", sem_email: semEmail, telefone, celular: celularesSalvos[0]?.numero ?? "", celulares: celularesSalvos, ano_letivo: anoLetivo.trim(), colegio: colegio.trim(), data_nascimento: nascimento || null, data_matricula: matricula || null, enderecos, mensalidade };
    const r = inicial ? await supabase.from("clientes").update(reg).eq("id", inicial.id) : await supabase.from("clientes").insert(reg).select().single();
    setSalvando(false);
    if (r.error) return setErro("Não foi possível salvar o aluno. Tente de novo.");
    await qc.invalidateQueries({ queryKey: ["clientes"] });
    // Como no pagamento → recibo: ao concluir o cadastro, já oferece o contrato de matrícula.
    if (!inicial && r.data) return setContrato({ aluno: r.data, novo: true });
    navigate({ to: "/cadastros/clientes" });
  };

  return (
    <>
    <form onSubmit={salvar} className="max-w-3xl divide-y rounded-3xl border bg-card">
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Perfil do aluno</h2>
        <p className="mt-3 text-sm font-semibold text-foreground">Qual o perfil do aluno?</p>
        <Escolha rotulo="Perfil do cliente" valor={perfil} opcoes={PERFIS} onChange={setPerfil} />
        <div className="mt-4 grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="grid gap-4">
            <Campo label={doc} placeholder={doc} value={documento} onChange={(e) => setDocumento(e.target.value)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Nome do Aluno" placeholder="Nome do Aluno" required value={nome} onChange={(e) => setNome(e.target.value)} />
              <Campo label="Nome do Responsável" placeholder="Quem paga a mensalidade" value={responsavel} onChange={(e) => setResponsavel(e.target.value)} />
            </div>
            <label className="block text-sm font-semibold text-foreground sm:max-w-xs">
              Gênero
              <select aria-label="Gênero" value={genero} onChange={(e) => setGenero(lerGenero(e.target.value))} className={inputCls}>
                <option value="">Não informado</option>
                {GENEROS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </select>
              <span className="mt-1 block text-xs font-normal text-muted-foreground">Usado para escrever “aluno” ou “aluna” no contrato, recibo e relatórios.</span>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Data de nascimento" type="date" max="9999-12-31" value={nascimento} onChange={(e) => setNascimento(e.target.value)} />
              <label className="block text-sm font-semibold text-foreground">
                Ano Letivo
                <select aria-label="Ano Letivo" value={anoLetivo} onChange={(e) => setAnoLetivo(e.target.value)} className={inputCls}>
                  <option value="">Selecione o ano letivo</option>
                  {anoLetivo && !(ANOS_LETIVOS as readonly string[]).includes(anoLetivo) && <option value={anoLetivo}>{anoLetivo}</option>}
                  {ANOS_LETIVOS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Campo label="Data da matrícula" type="date" max="9999-12-31" value={matricula} onChange={(e) => setMatricula(e.target.value)} />
                {diaDaSemana(matricula) && <p className="mt-1 text-sm capitalize text-muted-foreground">{diaDaSemana(matricula)}</p>}
              </div>
              <div className="text-sm">
                <p className="font-semibold text-foreground">Data e hora do cadastro</p>
                <p className="mt-2 text-muted-foreground">{inicial ? cadastradoEm(inicial.created_at) : "Registradas automaticamente ao salvar."}</p>
              </div>
            </div>
            <CampoColegio userId={userId} valor={colegio} onChange={setColegio} onCadastrarNovo={() => setMostrarCadastroColegio(true)} />
            <label className="grid gap-1.5 text-sm font-medium text-foreground">
              Turma (horário)
              <select aria-label="Turma" value={turma} onChange={(e) => setTurma(e.target.value)} className={inputCls}>
                <option value="">Sem turma</option>
                {turma && !horarios.some((t) => t.rotulo === turma) && <option value={turma}>{turma}</option>}
                {horarios.map((t) => <option key={t.id} value={t.rotulo}>{t.rotulo}</option>)}
              </select>
            </label>
          </div>
          <div className="flex flex-col items-center gap-2">
            <label className="flex h-36 w-32 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background text-center text-xs text-muted-foreground hover:bg-accent">
              {previa || fotoUrl ? <img src={previa || fotoUrl} alt="Foto do aluno" className="h-full w-full object-cover" /> : <><Camera className="h-7 w-7" />Inserir foto do aluno</>}
              <input type="file" accept="image/*" aria-label="Foto do aluno" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 5 * 1024 * 1024) { setErro("A foto deve ter até 5 MB."); return; } setNovaFoto(f); setPrevia(URL.createObjectURL(f)); }} />
            </label>
            {(previa || foto) && <button type="button" onClick={() => { setNovaFoto(null); setPrevia(""); setFoto(""); }} className="text-xs text-destructive">Remover foto</button>}
          </div>
        </div>
      </section>
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Informações de contato</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Campo label="E-mail" type="email" placeholder="E-mail" disabled={semEmail} value={email} onChange={(e) => setEmail(e.target.value)} />
          <Campo label="Celular Aluno" type="tel" placeholder="Celular Aluno" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          {celulares.map((c, i) => (
            <div key={i} data-testid="celular-responsavel">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <input aria-label={`Nome do ${nomePadrao(i + 1)}`} title="Clique para trocar pelo nome do responsável" placeholder={nomePadrao(i + 1)} value={c.nome} onChange={(e) => mudarCelular(i, "nome", e.target.value)} className="min-w-0 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-foreground outline-hidden hover:border-border focus:border-primary" />
                {celulares.length > 1 && <button type="button" aria-label={`Remover ${c.nome || nomePadrao(i + 1)}`} onClick={() => setCelulares((cs) => cs.filter((_, j) => j !== i))} className="shrink-0 text-destructive"><Trash2 className="h-4 w-4" /></button>}
              </div>
              <input type="tel" aria-label={`Número do ${nomePadrao(i + 1)}`} placeholder="Celular" value={c.numero} onChange={(e) => mudarCelular(i, "numero", e.target.value)} className={inputCls} />
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Clique no título de cada celular para trocar pelo nome do responsável.</p>
        <button type="button" onClick={() => setCelulares(adicionarCelular)} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary-foreground"><PlusCircle className="h-4 w-4" />Adicionar {nomePadrao(celulares.length + 1)}</button>
        <label className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={semEmail} onChange={(e) => setSemEmail(e.target.checked)} className="h-4 w-4 accent-primary" />
          O aluno/responsável não tem e-mail
        </label>
      </section>
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Cobrança mensal</h2>
        <p className="mt-1 text-xs text-muted-foreground">Escolha em qual serviço este aluno entra, confira o valor e marque os meses que serão cobrados.</p>
        {opcoes.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed p-4"><p className="text-sm text-muted-foreground">Você ainda não tem serviços cadastrados.</p><button type="button" onClick={() => setMostrarCadastroServico(true)} className="mt-2 font-medium text-primary-foreground underline">Cadastrar um serviço sem sair deste cadastro</button></div>
        ) : (
          <div role="group" aria-label="Serviço da cobrança mensal" className="mt-3 grid gap-2 sm:max-w-md">
            {opcoes.map((s) => {
              const sel = s.id === servicoId;
              return (
                <button key={s.id} type="button" aria-pressed={sel} onClick={() => escolher(s.id, s.nome, Number(s.valor))} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm transition-colors ${sel ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent"}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${sel ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"}`}>{sel && <Check className="h-3 w-3" />}</span>
                  <span className="min-w-0 truncate font-semibold text-foreground">{s.nome}</span>
                  <span className="shrink-0 text-muted-foreground">{brl(Number(s.valor))}</span>
                </button>
              );
            })}
          </div>
        )}
        {servicoId && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:max-w-md">
              <Campo label="Valor mensal (R$)" inputMode="decimal" value={valorMensal} onChange={(e) => setValorMensal(e.target.value)} />
              <Campo label="Dia de vencimento" inputMode="numeric" value={dia} onChange={(e) => setDia(e.target.value.replace(/\D/g, "").slice(0, 2))} />
            </div>
            <p className="mt-4 text-sm font-semibold text-foreground">Meses que serão cobrados</p>
            <p className="text-xs text-muted-foreground">Clique em cada mês para adicionar. Depois ajuste a data de vencimento, se quiser.</p>
            <ul className="mt-3 space-y-2 sm:max-w-md">
              {listaMeses.map((mes) => {
                const marcado = meses.find((x) => x.mes === mes);
                return (
                  <li key={mes} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border-2 px-3 py-2 ${marcado ? "border-primary bg-primary/10" : "border-border bg-background"}`}>
                    <button type="button" aria-pressed={!!marcado} onClick={() => setMeses((ms) => alternarMes(ms, mes, Number(dia) || 10))} className="flex min-w-0 items-center gap-3 py-1 text-left text-sm font-medium text-foreground">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${marcado ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"}`}>{marcado && <Check className="h-3 w-3" />}</span>
                      <span className="truncate">{nomeMes(mes)}</span>
                    </button>
                    {marcado && (
                      <input type="date" aria-label={`Vencimento de ${nomeMes(mes)}`} value={marcado.vencimento} onChange={(e) => setMeses((ms) => ms.map((x) => (x.mes === mes ? { ...x, vencimento: e.target.value } : x)))} className={`${inputCls} mt-0 w-40 py-1.5`} />
                    )}
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={() => {
              const ultimo = listaMeses[listaMeses.length - 1] ?? new Date().toLocaleDateString("sv-SE").slice(0, 7);
              const novo = proximosMeses(ultimo, 2)[1];
              if (!novo) return;
              setListaMeses((l) => [...l, novo]);
              setMeses((ms) => (ms.some((x) => x.mes === novo) ? ms : alternarMes(ms, novo, Number(dia) || 10)));
            }} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary-foreground"><PlusCircle className="h-4 w-4" />Adicionar mais um mês</button>
            <p className="mt-3 text-sm text-muted-foreground" data-testid="resumo-mensal">{meses.length === 0 ? "Nenhum mês marcado ainda." : `${meses.length} ${meses.length === 1 ? "mês marcado" : "meses marcados"} · total ${brl(parseValor(valorMensal) * meses.length)}`}</p>
          </>
        )}
      </section>
      {enderecos.map((en, i) => (
        <section key={i} className="p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-foreground">Endereço {String(i + 1).padStart(2, "0")}</h2>
            {i > 0 && <button type="button" onClick={() => setEnderecos((es) => es.filter((_, j) => j !== i))} className="inline-flex items-center gap-1 text-sm text-destructive"><Trash2 className="h-4 w-4" />Remover endereço</button>}
          </div>
          {i === 0 && <p className="mt-1 text-xs text-muted-foreground">Onde seu cliente mora, ou deseja receber o produto que você vende?</p>}
          <div className="mt-3 grid gap-4 sm:grid-cols-6">
            <Campo wrap="sm:col-span-2" label="CEP" value={en.cep} onChange={(e) => mudar(i, "cep", e.target.value)} />
            <Campo wrap="sm:col-span-4" label="Endereço" value={en.endereco} onChange={(e) => mudar(i, "endereco", e.target.value)} />
            <Campo wrap="sm:col-span-2" label="Número" value={en.numero} onChange={(e) => mudar(i, "numero", e.target.value)} />
            <Campo wrap="sm:col-span-2" label="Complemento" value={en.complemento} onChange={(e) => mudar(i, "complemento", e.target.value)} />
            <Campo wrap="sm:col-span-2" label="Bairro" value={en.bairro} onChange={(e) => mudar(i, "bairro", e.target.value)} />
            <Campo wrap="sm:col-span-4" label="Cidade" value={en.cidade} onChange={(e) => mudar(i, "cidade", e.target.value)} />
            <Campo wrap="sm:col-span-2" label="Estado" maxLength={2} value={en.estado} onChange={(e) => mudar(i, "estado", e.target.value.toUpperCase())} />
            <Campo wrap="sm:col-span-4" label="Nome do endereço" value={en.nome} onChange={(e) => mudar(i, "nome", e.target.value)} />
          </div>
          {i === enderecos.length - 1 && (
            <button type="button" onClick={() => setEnderecos((es) => [...es, ENDERECO_VAZIO])} className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary-foreground"><PlusCircle className="h-4 w-4" />Adicionar outro endereço</button>
          )}
        </section>
      ))}
      <div className="flex flex-wrap items-center justify-end gap-3 p-6">
        {erro && <p role="alert" className="mr-auto text-sm text-destructive">{erro}</p>}
        {inicial && <button type="button" onClick={() => setContrato({ aluno: inicial, novo: false })} className={`${btnContorno} gap-2`}><FileText className="h-4 w-4" />Contrato de Matrícula</button>}
        <Link to="/cadastros/clientes" className={btnNeutro}>Cancelar</Link>
        <button type="submit" disabled={salvando || contrato?.novo === true} className={btnPrimario}>Salvar</button>
      </div>
      {contrato && <ContratoModal userId={userId} aluno={contrato.aluno} recemCadastrado={contrato.novo} onClose={() => { const novo = contrato.novo; setContrato(null); if (novo) navigate({ to: "/cadastros/clientes" }); }} />}
    </form>
    {mostrarCadastroColegio && portalRoot && createPortal(
      <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Cadastrar colégio">
        <div className="my-auto w-full max-w-4xl rounded-3xl bg-background p-4 shadow-2xl sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-foreground">Novo colégio</h2><p className="text-sm text-muted-foreground">Cadastre o colégio e volte diretamente para o aluno.</p></div><button type="button" onClick={() => setMostrarCadastroColegio(false)} className="rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-muted">Fechar</button></div>
          <ColegioForm onCancel={() => setMostrarCadastroColegio(false)} onSaved={(c) => { setMostrarCadastroColegio(false); setColegio(c.nome); void qc.invalidateQueries({ queryKey: ["colegios", userId] }); }} />
        </div>
      </div>,
      portalRoot
    )}
    {mostrarCadastroServico && portalRoot && createPortal(
      <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Cadastrar serviço">
        <div className="my-auto w-full max-w-4xl rounded-3xl bg-background p-4 shadow-2xl sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-foreground">Novo serviço</h2><p className="text-sm text-muted-foreground">Cadastre o serviço e volte diretamente para o aluno.</p></div><button type="button" onClick={() => setMostrarCadastroServico(false)} className="rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-muted">Fechar</button></div>
          <ServicoForm userId={userId} onCancel={() => setMostrarCadastroServico(false)} onSaved={(s) => { setMostrarCadastroServico(false); setServicoId(s.id); setServicoNome(s.nome); setValorMensal(num(Number(s.valor))); void qc.invalidateQueries({ queryKey: ["servicos", userId] }); }} />
        </div>
      </div>,
      portalRoot
    )}
    </>
  );
}
