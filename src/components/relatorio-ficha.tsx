import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Printer, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { referencia } from "@/lib/diario";
import { dataExtenso } from "@/lib/recibo";
import { mensagemFicha } from "@/lib/pedagogico";
import { contatoCobranca } from "@/lib/whatsapp";

const dataBR = (d: string) => d.split("-").reverse().join("/");
const hojeSP = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
type Carimbo = "nenhum" | "logo" | "nome";
export type DadosFicha = { dificuldades: string[]; facilidades: string[]; desenvolvimento: string; estudos: { data: string; materia: string; assunto: string; descricao: string }[] };

/** Folha timbrada da ficha pedagógica do mês, no mesmo padrão do recibo, e envio do resumo ao responsável. */
export function RelatorioFicha({ userId, alunoId, alunoNome, mes, dados, onClose }: { userId: string; alunoId: string; alunoNome: string; mes: string; dados: DadosFicha; onClose: () => void }) {
  const [carimbo, setCarimbo] = useState<Carimbo>("logo");
  const [emissao, setEmissao] = useState(hojeSP());
  const { data: empresa } = useQuery({
    queryKey: ["empresa-recibo", userId],
    queryFn: async () => {
      const { data } = await supabase.from("empresas").select("logo, nome_fantasia, razao_social, cnpj").eq("user_id", userId).maybeSingle();
      let logoUrl = "";
      if (data?.logo) { const r = await supabase.storage.from("logos").createSignedUrl(data.logo, 3600); logoUrl = r.data?.signedUrl ?? ""; }
      return { logoUrl, nome: data?.nome_fantasia || data?.razao_social || "", cnpj: data?.cnpj ?? "" };
    },
  });
  const { data: cliente } = useQuery({
    queryKey: ["cliente-contato", alunoId],
    queryFn: async () => {
      const { data } = await supabase.from("clientes").select("nome, responsavel, telefone, celulares, turma, colegio").eq("id", alunoId).maybeSingle();
      return data;
    },
  });
  const nomeEmpresa = empresa?.nome || "";
  const contato = cliente ? contatoCobranca(cliente) : { numero: "", nome: "" };
  const texto = mensagemFicha({ aluno: alunoNome, responsavel: contato.nome, mesExtenso: referencia(mes), escola: nomeEmpresa, ...dados });
  const enviar = () => {
    window.__lovableEvents?.track?.("project.ficha_whatsapp_enviada");
    const url = `https://wa.me/${contato.numero}?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank", "noopener");
  };
  const lista = (t: string[]) => (t.length ? t.join(", ") : "—");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-card p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground">Ficha pedagógica para os pais</h2>
          <button onClick={onClose} aria-label="Fechar" className="rounded-full p-2 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>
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

        <div id="ficha-print" className="mt-5 rounded-xl border border-foreground/30 bg-document p-8 text-[13px] leading-relaxed text-document-foreground">
          <div className="flex items-center justify-between gap-4 border-b border-black/20 pb-4">
            <div className="flex min-w-0 items-center gap-3">
              {empresa?.logoUrl && <img src={empresa.logoUrl} alt="" className="h-14 w-14 shrink-0 object-contain" />}
              <div className="min-w-0"><p className="truncate font-bold">{nomeEmpresa}</p>{empresa?.cnpj && <p className="text-xs text-document-foreground/60">CNPJ {empresa.cnpj}</p>}</div>
            </div>
            <div className="shrink-0 text-right text-xs"><p className="text-document-foreground/60">Impresso em</p><p className="font-semibold">{dataBR(emissao)}</p></div>
          </div>
          <h3 className="mt-5 text-center text-lg font-bold tracking-wide">FICHA PEDAGÓGICA</h3>
          <p className="text-center font-semibold">{alunoNome}</p>
          <p className="text-center text-xs capitalize text-document-foreground/60">{referencia(mes)}{cliente?.turma ? ` · Turma ${cliente.turma}` : ""}{cliente?.colegio ? ` · ${cliente.colegio}` : ""}</p>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-black/5 p-3"><p className="font-bold">Mais facilidade</p><p>{lista(dados.facilidades)}</p></div>
            <div className="rounded-lg bg-black/5 p-3"><p className="font-bold">Mais dificuldade</p><p>{lista(dados.dificuldades)}</p></div>
          </div>
          <div className="mt-4"><p className="font-bold">Desenvolvimento geral</p><p className="whitespace-pre-wrap">{dados.desenvolvimento.trim() || "—"}</p></div>

          <div className="mt-4">
            <p className="font-bold">Registro de estudos do mês</p>
            {dados.estudos.length === 0 ? <p>Nenhum estudo registrado.</p> : (
              <table className="mt-1 w-full border-collapse text-xs">
                <thead><tr className="border-b border-black/30 text-left"><th className="py-1 pr-2">Data</th><th className="pr-2">Matéria</th><th className="pr-2">Assunto</th><th>Anotações</th></tr></thead>
                <tbody>
                  {[...dados.estudos].sort((a, b) => a.data.localeCompare(b.data)).map((e, i) => (
                    <tr key={i} className="break-inside-avoid border-b border-black/10 align-top"><td className="py-1 pr-2">{dataBR(e.data)}</td><td className="pr-2">{e.materia}</td><td className="pr-2">{e.assunto}</td><td className="whitespace-pre-wrap">{e.descricao}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <p className="mt-6 text-right">{dataExtenso(emissao)}</p>
          <div className="mt-14 grid grid-cols-2 gap-8 text-center">
            <div className="border-t border-black/40 pt-2">Responsável</div>
            <div className="relative border-t border-black/40 pt-2 font-bold">
              {carimbo !== "nenhum" && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 -rotate-6 flex-col items-center rounded-xl border-[3px] border-stamp px-4 py-1.5 text-stamp opacity-85">
                  {carimbo === "logo" && empresa?.logoUrl ? <img src={empresa.logoUrl} alt="Carimbo" className="h-10 object-contain" style={{ filter: "grayscale(1) sepia(1) hue-rotate(185deg) saturate(6) brightness(0.7)" }} /> : <span className="text-sm font-extrabold uppercase tracking-wider">{nomeEmpresa || "Conferido"}</span>}
                  <span className="text-[10px] font-semibold uppercase">Conferido · {dataBR(emissao)}</span>
                </div>
              )}
              {nomeEmpresa || "Escola"}
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button onClick={() => { window.__lovableEvents?.track?.("project.ficha_impressa"); window.print(); }} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground"><Printer className="h-4 w-4" /> Imprimir / Salvar PDF</button>
          <button disabled={!contato.numero} onClick={enviar} className="inline-flex items-center justify-center gap-2 rounded-full bg-success py-3 font-semibold text-primary-foreground disabled:opacity-50"><MessageCircle className="h-4 w-4" /> Enviar pelo WhatsApp</button>
        </div>
        {cliente && !contato.numero && <p className="mt-2 text-center text-sm text-destructive">Este aluno não tem celular de responsável válido no cadastro.</p>}
        {contato.numero && <p className="mt-2 text-center text-xs text-muted-foreground">Vai para {contato.nome || "o responsável"} (+{contato.numero}).</p>}
      </div>
    </div>
  );
}
