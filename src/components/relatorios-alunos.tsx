import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { HistoricoAluno } from "@/components/historico-aluno";
import { TabelaNotas, useBoletim } from "@/components/notas-aluno";
import { AssinaturaEmpresa, CabecalhoTimbrado, EscolhaCarimbo, Negrito, dataBR, hojeSP, useTimbre, type Carimbo } from "@/components/timbre";
import { inputCls } from "@/components/campos";
import { brl } from "@/lib/cobranca";
import { q } from "@/lib/consultas";
import { lerGenero } from "@/lib/genero";
import { anosDisponiveis, declaracaoAnual, textoDeclaracao } from "@/lib/declaracao";
import { diasDoMes, mesAtual, referencia, totais } from "@/lib/diario";
import { ultimoDiaMes } from "@/lib/pedagogico";
import { dataExtenso } from "@/lib/recibo";

const TIPO: Record<string, string> = { pix: "Pix", cartao: "Cartão", dinheiro: "Dinheiro" };
const btnImprimir = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground";
const folha = "rounded-xl border border-foreground/30 bg-document p-8 text-[13px] leading-relaxed text-document-foreground";

function useAlunos(userId: string) {
  const { data: alunos = [] } = useQuery(q.clientes(userId));
  const [id, setId] = useState("");
  return { alunos, aluno: alunos.find((a) => a.id === id), id, setId };
}

function CampoAluno({ alunos, id, setId }: { alunos: { id: string; nome: string }[]; id: string; setId: (v: string) => void }) {
  return (
    <label className="block text-sm font-semibold text-foreground">Aluno
      <select value={id} onChange={(e) => setId(e.target.value)} className={inputCls}>
        <option value="">Escolha um aluno</option>
        {alunos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
      </select>
    </label>
  );
}

function Painel({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="rounded-3xl border bg-card p-6"><h2 className="text-base font-bold text-foreground">{titulo}</h2>{children}</section>;
}
const Aviso = ({ children }: { children: ReactNode }) => <p className="mt-6 rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{children}</p>;

/** Declaração anual de quitação para o Imposto de Renda: soma os pagamentos quitados do aluno no ano-calendário. */
export function DeclaracaoAnual({ userId }: { userId: string }) {
  const { alunos, aluno, id, setId } = useAlunos(userId);
  const { data: pagamentos = [] } = useQuery(q.pagamentos(userId));
  const { data: empresa } = useTimbre(userId);
  const anoAtual = Number(hojeSP().slice(0, 4));
  const anos = useMemo(() => anosDisponiveis(pagamentos, anoAtual), [pagamentos, anoAtual]);
  const [ano, setAno] = useState(anoAtual - 1);
  const [carimbo, setCarimbo] = useState<Carimbo>("logo");
  const [emissao, setEmissao] = useState(hojeSP());
  const d = aluno ? declaracaoAnual(aluno, pagamentos, alunos, ano) : null;

  return (
    <Painel titulo="Declaração Anual de Quitação para Imposto de Renda">
      <p className="mt-1 text-sm text-muted-foreground">Escolha o aluno e o ano-calendário. O documento soma as mensalidades quitadas no período.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CampoAluno alunos={alunos} id={id} setId={setId} />
        <label className="block text-sm font-semibold text-foreground">Ano-calendário
          <select value={ano} onChange={(e) => setAno(Number(e.target.value))} className={inputCls}>{anos.map((a) => <option key={a} value={a}>{a}</option>)}</select>
        </label>
        <label className="block text-sm font-semibold text-foreground">Data da emissão<input type="date" value={emissao} onChange={(e) => e.target.value && setEmissao(e.target.value)} className={inputCls} /></label>
        <EscolhaCarimbo valor={carimbo} onChange={setCarimbo} />
      </div>
      {!aluno || !d ? <Aviso>Escolha um aluno para montar a declaração.</Aviso> : (
        <>
          {d.itens.length === 0 && <p role="alert" className="mt-4 text-sm text-destructive">Não há pagamentos quitados deste aluno em {ano}.</p>}
          <div id="relatorio-print" className={`mt-5 ${folha}`}>
            <CabecalhoTimbrado empresa={empresa} emissao={emissao} />
            <h3 className="mt-5 text-center text-lg font-bold tracking-wide">DECLARAÇÃO ANUAL DE QUITAÇÃO</h3>
            <p className="text-center text-xs text-document-foreground/60">Ano-calendário {ano}</p>
            <p className="mt-5 text-justify"><Negrito texto={textoDeclaracao({ empresa: empresa?.nome ?? "", cnpj: empresa?.cnpj ?? "", responsavel: aluno.responsavel, documento: aluno.documento, aluno: aluno.nome, ano, total: d.total, genero: lerGenero(aluno.genero) })} /></p>
            <table className="mt-4 w-full border-collapse text-xs">
              <thead><tr className="border-b border-black/30 text-left"><th className="py-1">Data do pagamento</th><th>Forma</th><th className="text-right">Valor</th></tr></thead>
              <tbody>{d.itens.map((i) => <tr key={i.id} className="border-b border-black/10"><td className="py-1">{dataBR(i.data)}</td><td>{TIPO[i.tipo] ?? i.tipo}</td><td className="text-right">{brl(i.valor)}</td></tr>)}</tbody>
              <tfoot><tr className="font-bold"><td className="py-1.5" colSpan={2}>Total quitado em {ano}</td><td className="text-right" data-testid="total-declaracao">{brl(d.total)}</td></tr></tfoot>
            </table>
            <p className="mt-6 text-right">{dataExtenso(emissao)}</p>
            <AssinaturaEmpresa empresa={empresa} carimbo={carimbo} legenda={`Quitado · ${ano}`} />
          </div>
          <div className="mt-5 flex justify-end"><button type="button" onClick={() => window.print()} className={btnImprimir}><Printer className="h-4 w-4" />Imprimir / Salvar PDF</button></div>
        </>
      )}
    </Painel>
  );
}

/** Relatório de desempenho do aluno no mês: ficha pedagógica, frequência e faltas do diário e notas dos períodos. */
export function RelatorioDesempenho({ userId }: { userId: string }) {
  const { alunos, aluno, id, setId } = useAlunos(userId);
  const [mes, setMes] = useState(mesAtual());
  const [carimbo, setCarimbo] = useState<Carimbo>("logo");
  const [emissao, setEmissao] = useState(hojeSP());
  const { data: empresa } = useTimbre(userId);
  const ano = Number(mes.slice(0, 4));
  const { data: notas } = useBoletim(userId, id, ano);
  const turma = aluno?.turma ?? "";
  const { data: dados } = useQuery({
    queryKey: ["relatorio-desempenho", userId, id, mes, turma], enabled: !!id,
    queryFn: async () => {
      const [ficha, registros, materias, diario] = await Promise.all([
        supabase.from("fichas_pedagogicas").select("dificuldades, facilidades, desenvolvimento").eq("cliente_id", id).eq("mes", mes).maybeSingle(),
        supabase.from("registros_estudos").select("id, data, materia_id, assunto, descricao").eq("cliente_id", id).gte("data", `${mes}-01`).lte("data", ultimoDiaMes(mes)).order("data"),
        supabase.from("materias").select("id, nome"),
        turma ? supabase.from("diarios").select("sextas_ativas, faltas").eq("turma", turma).eq("mes", mes).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ]);
      const erro = ficha.error ?? registros.error ?? materias.error ?? diario.error;
      if (erro) throw erro;
      const nomes = new Map((materias.data ?? []).map((m) => [m.id, m.nome]));
      const faltasPorAluno = (diario.data?.faltas ?? {}) as Record<string, number[]>;
      return {
        ficha: ficha.data,
        estudos: (registros.data ?? []).map((r) => ({ ...r, materia: nomes.get(r.materia_id) ?? "" })),
        diario: diario.data ? { sextas: diario.data.sextas_ativas, faltas: [...(faltasPorAluno[id] ?? [])].sort((a, b) => a - b) } : null,
      };
    },
  });
  const freq = dados?.diario ? totais(diasDoMes(mes), dados.diario.sextas, dados.diario.faltas) : null;
  const lista = (t: string[] | undefined) => (t?.length ? t.join(", ") : "—");

  return (
    <Painel titulo="Alunos · Desempenho">
      <p className="mt-1 text-sm text-muted-foreground">Ficha pedagógica, frequência e faltas do mês e as notas dos bimestres ou trimestres. As notas são lançadas em Informações / Desempenho.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CampoAluno alunos={alunos} id={id} setId={setId} />
        <label className="block text-sm font-semibold text-foreground">Mês<input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} className={inputCls} /></label>
        <label className="block text-sm font-semibold text-foreground">Data da emissão<input type="date" value={emissao} onChange={(e) => e.target.value && setEmissao(e.target.value)} className={inputCls} /></label>
        <EscolhaCarimbo valor={carimbo} onChange={setCarimbo} />
      </div>
      {!aluno ? <Aviso>Escolha um aluno para montar o relatório.</Aviso> : !dados ? <Aviso>Carregando…</Aviso> : (
        <>
          <div id="relatorio-print" className={`mt-5 ${folha}`}>
            <CabecalhoTimbrado empresa={empresa} emissao={emissao} />
            <h3 className="mt-5 text-center text-lg font-bold tracking-wide">RELATÓRIO DE DESEMPENHO</h3>
            <p className="text-center font-semibold">{aluno.nome}</p>
            <p className="text-center text-xs capitalize text-document-foreground/60">{referencia(mes)}{aluno.turma ? ` · Turma ${aluno.turma}` : ""}{aluno.colegio ? ` · ${aluno.colegio}` : ""}</p>

            <div className="mt-4" style={{ breakInside: "avoid" }}>
              <p className="font-bold">Frequência do mês</p>
              {freq && dados.diario ? (
                <>
                  <div className="mt-1 grid grid-cols-4 gap-2 text-xs">
                    <div className="rounded-lg bg-black/5 p-2"><p className="text-document-foreground/60">Presenças</p><p className="font-semibold" data-testid="presencas">{freq.presencas}</p></div>
                    <div className="rounded-lg bg-black/5 p-2"><p className="text-document-foreground/60">Faltas</p><p className="font-semibold" data-testid="faltas">{freq.faltas}</p></div>
                    <div className="rounded-lg bg-black/5 p-2"><p className="text-document-foreground/60">% presença</p><p className="font-semibold">{freq.pctPresenca.toLocaleString("pt-BR")}%</p></div>
                    <div className="rounded-lg bg-black/5 p-2"><p className="text-document-foreground/60">% ausência</p><p className="font-semibold">{freq.pctAusencia.toLocaleString("pt-BR")}%</p></div>
                  </div>
                  <p className="mt-1 text-xs">Dias de falta: {dados.diario.faltas.length ? dados.diario.faltas.map((dia) => `${String(dia).padStart(2, "0")}/${mes.slice(5)}`).join(", ") : "nenhum"}</p>
                </>
              ) : <p className="text-xs">{aluno.turma ? "O diário desta turma ainda não foi preenchido neste mês." : "Aluno sem turma: não há diário de frequência."}</p>}
            </div>

            <div className="mt-4" style={{ breakInside: "avoid" }}>
              <p className="font-bold">Notas de {ano}</p>
              {notas?.salvo ? <TabelaNotas boletim={notas.boletim} /> : <p className="text-xs">Nenhuma nota lançada para {ano}.</p>}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-black/5 p-3"><p className="font-bold">Mais facilidade</p><p>{lista(dados.ficha?.facilidades)}</p></div>
              <div className="rounded-lg bg-black/5 p-3"><p className="font-bold">Mais dificuldade</p><p>{lista(dados.ficha?.dificuldades)}</p></div>
            </div>
            <div className="mt-4"><p className="font-bold">Desenvolvimento geral</p><p className="whitespace-pre-wrap">{dados.ficha?.desenvolvimento.trim() || "—"}</p></div>
            <div className="mt-4">
              <p className="font-bold">Registro de estudos do mês</p>
              {dados.estudos.length === 0 ? <p>Nenhum estudo registrado.</p> : (
                <table className="mt-1 w-full border-collapse text-xs">
                  <thead><tr className="border-b border-black/30 text-left"><th className="py-1 pr-2">Data</th><th className="pr-2">Matéria</th><th className="pr-2">Assunto</th><th>Anotações</th></tr></thead>
                  <tbody>{dados.estudos.map((e) => <tr key={e.id} className="break-inside-avoid border-b border-black/10 align-top"><td className="py-1 pr-2">{dataBR(e.data)}</td><td className="pr-2">{e.materia}</td><td className="pr-2">{e.assunto}</td><td className="whitespace-pre-wrap">{e.descricao}</td></tr>)}</tbody>
                </table>
              )}
            </div>
            <p className="mt-6 text-right">{dataExtenso(emissao)}</p>
            <AssinaturaEmpresa empresa={empresa} carimbo={carimbo} legenda={`Emitido · ${dataBR(emissao)}`} />
          </div>
          <div className="mt-5 flex justify-end"><button type="button" onClick={() => window.print()} className={btnImprimir}><Printer className="h-4 w-4" />Imprimir / Salvar PDF</button></div>
        </>
      )}
    </Painel>
  );
}

/** Financeiro do aluno: meses pagos, vencidos e a vencer, com exportação em PDF trazendo os dados do PIX. */
export function RelatorioFinanceiro({ userId }: { userId: string }) {
  const { alunos, aluno, id, setId } = useAlunos(userId);
  return (
    <div className="space-y-5">
      <Painel titulo="Alunos · Financeiro">
        <p className="mt-1 text-sm text-muted-foreground">Meses já pagos, vencidos e a vencer do aluno. Em “Exportar PDF”, os pagos saem com o histórico e os dados do PIX.</p>
        <div className="mt-4 max-w-sm"><CampoAluno alunos={alunos} id={id} setId={setId} /></div>
        {!aluno && <Aviso>Escolha um aluno para ver o financeiro.</Aviso>}
      </Painel>
      {aluno && <HistoricoAluno key={aluno.id} userId={userId} aluno={aluno} />}
    </div>
  );
}
