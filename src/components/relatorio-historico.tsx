import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Printer, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { q } from "@/lib/consultas";
import type { Historico } from "@/lib/historico";
import { nomeMes } from "@/lib/mensalidade";
import { brl } from "@/lib/cobranca";
import { normalizarDadosPix } from "@/lib/pix";
import { dataExtenso } from "@/lib/recibo";

const dataBR = (d: string) => d.split("-").reverse().join("/");
const hojeSP = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

const CAMPOS = {
  meses: "Meses da mensalidade",
  emAberto: "Valores em aberto",
  extras: "Pagamentos extras",
  detalhes: "Detalhes de cada pagamento",
  pagadorTitular: "Quem pagou",
  pagadorBanco: "Banco do pagador",
  pagadorConta: "Documento, agência e conta do pagador",
  recebedorTitular: "Quem recebeu",
  recebedorBanco: "Banco do recebedor",
  recebedorConta: "Documento, agência, conta e chave do recebedor",
  carteira: "Carteira",
  dataPagamento: "Data do pagamento",
  hora: "Hora",
  transacao: "ID da transação",
  forma: "Forma de pagamento",
} as const;
type Campo = keyof typeof CAMPOS;
type Carimbo = "nenhum" | "logo" | "nome";

type Pag = { id: string; data: string; valor: number; tipo: string; mes?: string };

export function RelatorioHistorico({ userId, alunoNome, historico, onClose }: { userId: string; alunoNome: string; historico: Historico; onClose: () => void }) {
  const [campos, setCampos] = useState<Record<Campo, boolean>>(() => Object.fromEntries(Object.keys(CAMPOS).map((k) => [k, true])) as Record<Campo, boolean>);
  const [carimbo, setCarimbo] = useState<Carimbo>("logo");
  const [emissao, setEmissao] = useState(hojeSP());
  const pagamentos = useQuery(q.pagamentos(userId));
  const carteiras = useQuery(q.carteiras(userId));
  const { data: empresa } = useQuery({
    queryKey: ["empresa-recibo", userId],
    queryFn: async () => {
      const { data } = await supabase.from("empresas").select("logo, nome_fantasia, razao_social, cnpj").eq("user_id", userId).maybeSingle();
      let logoUrl = "";
      if (data?.logo) { const r = await supabase.storage.from("logos").createSignedUrl(data.logo, 3600); logoUrl = r.data?.signedUrl ?? ""; }
      return { logoUrl, nome: data?.nome_fantasia || data?.razao_social || "", cnpj: data?.cnpj ?? "" };
    },
  });
  const nomeEmpresa = empresa?.nome || "";
  const c = campos;
  const pagos: Pag[] = [
    ...historico.meses.flatMap((m) => (m.pagamento ? [{ ...m.pagamento, mes: m.mes }] : [])),
    ...historico.outros,
  ].sort((a, b) => a.data.localeCompare(b.data));
  const completo = (id: string) => pagamentos.data?.find((p) => p.id === id);
  const nomeCarteira = (id: string | null | undefined) => carteiras.data?.find((x) => x.id === id)?.nome ?? "";

  const linha = (rotulo: string, valor: string) => (valor ? <div><span className="text-document-foreground/60">{rotulo}: </span><span className="font-semibold">{valor}</span></div> : null);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/40 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-card p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground">Relatório do histórico financeiro</h2>
          <button onClick={onClose} aria-label="Fechar" className="rounded-full p-2 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-foreground">O que aparece na impressão</legend>
          <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
            {(Object.keys(CAMPOS) as Campo[]).map((k) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" checked={c[k]} onChange={(e) => setCampos({ ...c, [k]: e.target.checked })} className="h-4 w-4 accent-primary" />
                {CAMPOS[k]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium">Carimbo (azul)</p>
            <div className="mt-1 grid grid-cols-3 gap-2 text-sm">
              {([["nenhum", "Sem"], ["logo", "Logo"], ["nome", "Nome"]] as const).map(([id, rot]) => (
                <button key={id} type="button" aria-pressed={carimbo === id} onClick={() => setCarimbo(id)} className={`rounded-xl border-2 px-3 py-2 font-medium ${carimbo === id ? "border-primary bg-primary/10" : "border-border"}`}>{rot}</button>
              ))}
            </div>
          </div>
          <label className="text-sm font-medium">Data da impressão<input type="date" value={emissao} onChange={(e) => e.target.value && setEmissao(e.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
        </div>

        <div id="historico-print" className="mt-5 rounded-xl border border-foreground/30 bg-document p-8 text-[13px] leading-relaxed text-document-foreground">
          <div className="flex items-center justify-between gap-4 border-b border-black/20 pb-4">
            <div className="flex min-w-0 items-center gap-3">
              {empresa?.logoUrl && <img src={empresa.logoUrl} alt="" className="h-14 w-14 shrink-0 object-contain" />}
              <div className="min-w-0">
                <p className="truncate font-bold">{nomeEmpresa}</p>
                {empresa?.cnpj && <p className="text-xs text-document-foreground/60">CNPJ {empresa.cnpj}</p>}
              </div>
            </div>
            <div className="shrink-0 text-right text-xs"><p className="text-document-foreground/60">Impresso em</p><p className="font-semibold">{dataBR(emissao)}</p></div>
          </div>
          <h3 className="mt-5 text-center text-lg font-bold tracking-wide">HISTÓRICO FINANCEIRO</h3>
          <p className="text-center font-semibold">{alunoNome}</p>

          <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-black/5 p-3 text-xs">
            <div><p className="text-document-foreground/60">Total já recebido</p><p className="font-semibold">{brl(historico.totalPago)}</p></div>
            {c.emAberto && <div><p className="text-document-foreground/60">Total em aberto</p><p className="font-semibold">{brl(historico.totalAberto)}</p></div>}
          </div>

          {c.meses && historico.meses.length > 0 && (
            <table className="mt-4 w-full border-collapse text-xs">
              <thead><tr className="border-b border-black/30 text-left"><th className="py-1">Mês</th><th>Vencimento</th><th>Valor</th><th>Situação</th><th>Pago em</th></tr></thead>
              <tbody>
                {historico.meses.filter((m) => c.emAberto || m.situacao === "pago").map((m) => (
                  <tr key={m.mes} className="border-b border-black/10">
                    <td className="py-1 capitalize">{nomeMes(m.mes)}</td><td>{dataBR(m.vencimento)}</td><td>{brl(m.valor)}</td>
                    <td>{m.situacao === "pago" ? "Pago" : m.situacao === "vencido" ? "Vencido" : "A vencer"}</td>
                    <td>{m.pagamento ? `${dataBR(m.pagamento.data)} (${brl(m.pagamento.valor)})` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {c.extras && historico.outros.length > 0 && (
            <div className="mt-4">
              <p className="font-bold">Pagamentos extras</p>
              {historico.outros.map((p) => <p key={p.id}>{dataBR(p.data)} · {brl(p.valor)} · {p.tipo.toUpperCase()}</p>)}
            </div>
          )}

          {c.detalhes && pagos.length > 0 && (
            <div className="mt-5">
              <p className="font-bold">Pagamentos recebidos</p>
              <div className="mt-2 space-y-2">
                {pagos.filter((p) => c.extras || p.mes).map((p) => {
                  const full = completo(p.id);
                  const pix = normalizarDadosPix(full?.dados_pix);
                  const conta = (x: { documento: string; agencia: string; conta: string }) => [x.documento, x.agencia && `ag. ${x.agencia}`, x.conta && `conta ${x.conta}`].filter(Boolean).join(" · ");
                  return (
                    <div key={p.id} className="break-inside-avoid rounded-lg border border-black/15 p-2.5 text-xs">
                      <p className="font-semibold">{p.mes ? <span className="capitalize">{nomeMes(p.mes)}</span> : "Pagamento extra"} — {brl(p.valor)}</p>
                      <div className="mt-1 grid grid-cols-2 gap-x-4">
                        {c.dataPagamento && linha("Data", dataBR(p.data))}
                        {c.hora && linha("Hora", pix.hora)}
                        {c.forma && linha("Forma", p.tipo.toUpperCase())}
                        {c.transacao && linha("ID", pix.transacao)}
                        {c.pagadorTitular && linha("Quem pagou", pix.pagador.titular || full?.cliente || "")}
                        {c.pagadorBanco && linha("Banco do pagador", pix.pagador.banco)}
                        {c.pagadorConta && linha("Dados do pagador", conta(pix.pagador))}
                        {c.recebedorTitular && linha("Quem recebeu", pix.recebedor.titular)}
                        {c.recebedorBanco && linha("Banco do recebedor", pix.recebedor.banco)}
                        {c.recebedorConta && linha("Dados do recebedor", [conta(pix.recebedor), pix.recebedor.chave_pix && `chave ${pix.recebedor.chave_pix}`].filter(Boolean).join(" · "))}
                        {c.carteira && linha("Carteira", nomeCarteira(full?.carteira_id))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-6 text-right">{dataExtenso(emissao)}</p>
          <div className="relative mx-auto mt-14 w-2/3 border-t border-black/40 pt-2 text-center font-bold">
            {carimbo !== "nenhum" && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 -rotate-6 flex-col items-center rounded-xl border-[3px] border-stamp px-4 py-1.5 text-stamp opacity-85">
                {carimbo === "logo" && empresa?.logoUrl ? <img src={empresa.logoUrl} alt="Carimbo" className="h-10 object-contain" style={{ filter: "grayscale(1) sepia(1) hue-rotate(185deg) saturate(6) brightness(0.7)" }} /> : <span className="text-sm font-extrabold uppercase tracking-wider">{nomeEmpresa || "Recebido"}</span>}
                <span className="text-[10px] font-semibold uppercase">Conferido · {dataBR(emissao)}</span>
              </div>
            )}
            {nomeEmpresa}
          </div>
        </div>
        <button onClick={() => window.print()} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground"><Printer className="h-4 w-4" /> Imprimir / Salvar PDF</button>
      </div>
    </div>
  );
}
