import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Printer, Send, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { celularesIniciais } from "@/lib/celulares";
import { lerGenero } from "@/lib/genero";
import { MODELO_CONTRATO_PADRAO, enderecoEmLinha, preencherContrato } from "@/lib/contrato";
import type { Mensalidade } from "@/lib/mensalidade";
import { dataExtenso } from "@/lib/recibo";

type Carimbo = "nenhum" | "logo" | "nome";
type Modelo = { corpo: string; cidade: string; assinatura: string; carimbo?: Carimbo };
const MODELO_INICIAL: Modelo = { corpo: MODELO_CONTRATO_PADRAO, cidade: "São João de Meriti", assinatura: "Ensino Passo a Passo" };
const CAMPOS = ["responsavel", "aluno", "documento", "telefones", "endereco", "nascimento", "ano_letivo", "colegio", "turma", "servico", "valor", "valor_extenso", "dia_vencimento", "data_matricula", "empresa", "cnpj", "endereco_empresa", "cidade", "data_emissao"];
const hoje = () => new Date().toLocaleDateString("sv-SE");
const dataBR = (iso: string) => iso.split("-").reverse().join("/");

function Negrito({ texto }: { texto: string }) {
  return <>{texto.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : s))}</>;
}

/** Contrato de matrícula do aluno: pronto para imprimir, com texto editável e carimbo, como o recibo. */
export function ContratoModal({ userId, aluno, recemCadastrado = false, onClose }: { userId: string; aluno: Tables<"clientes">; recemCadastrado?: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [aba, setAba] = useState<"contrato" | "modelo">("contrato");
  const [m, setM] = useState<Modelo>(MODELO_INICIAL);
  const [salvo, setSalvo] = useState("");
  const [emissao, setEmissao] = useState(hoje());
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const { data: salvoNaConta } = useQuery({
    queryKey: ["modelo-contrato", userId],
    queryFn: async () => {
      const { data } = await supabase.from("contrato_modelos").select("texto").maybeSingle();
      try { return data ? { ...MODELO_INICIAL, ...(JSON.parse(data.texto) as Partial<Modelo>) } : MODELO_INICIAL; } catch { return MODELO_INICIAL; }
    },
  });
  useEffect(() => { if (salvoNaConta) setM(salvoNaConta); }, [salvoNaConta]);

  const { data: empresa } = useQuery({
    queryKey: ["empresa-contrato", userId],
    queryFn: async () => {
      const { data } = await supabase.from("empresas").select("*").eq("user_id", userId).maybeSingle();
      let logoUrl = "";
      if (data?.logo) { const r = await supabase.storage.from("logos").createSignedUrl(data.logo, 3600); logoUrl = r.data?.signedUrl ?? ""; }
      return { logoUrl, nome: data?.nome_fantasia || data?.razao_social || "", cnpj: data?.cnpj ?? "", endereco: enderecoEmLinha(data), cidade: data?.cidade ?? "" };
    },
  });

  const carimbo: Carimbo = m.carimbo ?? "nenhum";
  const nomeEmpresa = empresa?.nome || m.assinatura;
  const mensalidade = (aluno.mensalidade ?? null) as unknown as Mensalidade | null;
  const enderecos = (aluno.enderecos ?? []) as unknown as Parameters<typeof enderecoEmLinha>[0][];
  const responsavel = aluno.responsavel.trim() || aluno.nome;
  const corpo = preencherContrato(m.corpo, {
    genero: lerGenero(aluno.genero), aluno: aluno.nome, responsavel: aluno.responsavel, documento: aluno.documento,
    telefones: [...celularesIniciais(aluno.celulares, aluno.celular).map((c) => c.numero), aluno.telefone],
    endereco: enderecoEmLinha(enderecos[0]), nascimento: aluno.data_nascimento, ano_letivo: aluno.ano_letivo, colegio: aluno.colegio, turma: aluno.turma,
    servico: mensalidade?.servico ?? "", valor: mensalidade?.valor ?? 0, vencimento: mensalidade?.meses[0]?.vencimento ?? "",
    data_matricula: aluno.data_matricula, empresa: nomeEmpresa, cnpj: empresa?.cnpj ?? "", endereco_empresa: empresa?.endereco ?? "",
    cidade: m.cidade || empresa?.cidade || "", emissao,
  });
  const textoPlano = `CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE REFORÇO ESCOLAR\n\n${corpo.replace(/\*\*/g, "")}\n\n${m.cidade}, ${dataExtenso(emissao)}\n\nCONTRATANTE: ${responsavel}\nCONTRATADA: ${m.assinatura}`;

  const salvarModelo = async () => {
    const { error } = await supabase.from("contrato_modelos").upsert({ user_id: userId, texto: JSON.stringify(m), updated_at: new Date().toISOString() });
    setSalvo(error ? "Não foi possível salvar." : "Modelo salvo.");
    if (!error) qc.invalidateQueries({ queryKey: ["modelo-contrato", userId] });
  };
  const enviar = async () => {
    if (navigator.share) { try { await navigator.share({ title: "Contrato de Matrícula", text: textoPlano }); return; } catch { /* cancelado */ } }
    window.open(`https://wa.me/?text=${encodeURIComponent(textoPlano)}`, "_blank");
  };
  const imprimir = () => window.print();

  if (!montado) return null;
  return createPortal(
    <div className="contrato-fundo fixed inset-0 z-40 flex items-end justify-center bg-foreground/40 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div role="dialog" aria-label="Contrato de Matrícula" onClick={(e) => e.stopPropagation()} className="contrato-caixa animate-in fade-in slide-in-from-bottom-4 max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-card p-6 shadow-2xl sm:rounded-3xl">
        {recemCadastrado && <p className="mb-4 rounded-2xl bg-primary/10 px-4 py-3 text-sm font-semibold text-primary-foreground">Aluno cadastrado! Se quiser, já imprima o contrato de matrícula.</p>}
        <div className="flex items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm font-semibold">
            <button onClick={() => setAba("contrato")} className={`rounded-full px-4 py-1.5 ${aba === "contrato" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Contrato</button>
            <button onClick={() => setAba("modelo")} className={`rounded-full px-4 py-1.5 ${aba === "modelo" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Modelo do texto</button>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="rounded-full p-2 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>

        {aba === "modelo" ? (
          <div className="mt-5 space-y-3">
            <p className="text-sm text-muted-foreground">Escreva as regras do contrato, um parágrafo por linha. Estes campos são preenchidos sozinhos: {CAMPOS.map((c) => <code key={c} className="mr-1">{`{${c}}`}</code>)}. Coloque <code>**texto**</code> para negrito.</p>
            <textarea aria-label="Texto do contrato" value={m.corpo} onChange={(e) => setM({ ...m, corpo: e.target.value })} rows={16} className="w-full rounded-xl border bg-background p-3 text-sm outline-hidden focus:ring-2 focus:ring-primary" />
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">Cidade<input value={m.cidade} onChange={(e) => setM({ ...m, cidade: e.target.value })} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
              <label className="text-sm font-medium">Assinatura<input value={m.assinatura} onChange={(e) => setM({ ...m, assinatura: e.target.value })} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
            </div>
            <div>
              <p className="text-sm font-medium">Carimbo / assinatura digital (azul)</p>
              <div className="mt-1 grid grid-cols-3 gap-2 text-sm">
                {([["nenhum", "Sem carimbo"], ["logo", "Com a logo"], ["nome", "Com o nome"]] as const).map(([id, rot]) => (
                  <button key={id} type="button" aria-pressed={carimbo === id} onClick={() => setM({ ...m, carimbo: id })} className={`rounded-xl border-2 px-3 py-2 font-medium ${carimbo === id ? "border-primary bg-primary/10" : "border-border"}`}>{rot}</button>
                ))}
              </div>
              {carimbo === "logo" && !empresa?.logoUrl && <p className="mt-1 text-xs text-muted-foreground">Envie a logo em Cadastros → Empresa; enquanto isso, o carimbo usa o nome.</p>}
            </div>
            <div className="flex items-center gap-3">
              <button onClick={salvarModelo} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Gravar modelo</button>
              <button onClick={() => setM({ ...MODELO_INICIAL })} className="text-sm text-muted-foreground">Restaurar padrão</button>
              {salvo && <span className="text-sm text-primary-foreground">{salvo}</span>}
            </div>
          </div>
        ) : (
          <>
            <label className="mt-5 block max-w-xs text-sm font-medium">Data da emissão<input type="date" value={emissao} onChange={(e) => e.target.value && setEmissao(e.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2" /></label>
            <div id="contrato-print" className="mt-4 rounded-xl border border-foreground/30 bg-document p-8 text-[14px] leading-relaxed text-document-foreground">
              <div className="flex items-center gap-3 border-b border-black/20 pb-4">
                {empresa?.logoUrl && <img src={empresa.logoUrl} alt="" className="h-14 w-14 shrink-0 object-contain" />}
                <div className="min-w-0">
                  <p className="truncate font-bold">{nomeEmpresa}</p>
                  {empresa?.cnpj && <p className="text-xs text-document-foreground/60">CNPJ {empresa.cnpj}</p>}
                </div>
              </div>
              <h3 className="mt-5 text-center text-base font-bold tracking-wide">CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE REFORÇO ESCOLAR</h3>
              <div className="mt-4 space-y-2 text-justify">{corpo.split("\n").filter(Boolean).map((l, i) => <p key={i}><Negrito texto={l} /></p>)}</div>
              <p className="mt-6 text-right">{m.cidade}, {dataExtenso(emissao)}</p>
              <div className="mt-16 grid grid-cols-2 gap-8 text-center text-sm" style={{ breakInside: "avoid" }}>
                <div className="border-t border-black/40 pt-2">
                  <p className="font-bold">{responsavel}</p>
                  <p className="text-xs text-document-foreground/60">CONTRATANTE</p>
                </div>
                <div className="relative border-t border-black/40 pt-2">
                  {carimbo !== "nenhum" && (
                    <div className="pointer-events-none absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 -rotate-6 flex-col items-center rounded-xl border-[3px] border-stamp px-4 py-1.5 text-stamp opacity-85" data-testid="carimbo-contrato">
                      {carimbo === "logo" && empresa?.logoUrl ? <img src={empresa.logoUrl} alt="Carimbo" className="h-10 object-contain" style={{ filter: "grayscale(1) sepia(1) hue-rotate(185deg) saturate(6) brightness(0.7)" }} /> : <span className="whitespace-nowrap text-sm font-extrabold uppercase tracking-wider">{nomeEmpresa}</span>}
                      <span className="whitespace-nowrap text-[10px] font-semibold uppercase">Contratada · {dataBR(emissao)}</span>
                    </div>
                  )}
                  <p className="font-bold">{m.assinatura}</p>
                  <p className="text-xs text-document-foreground/60">CONTRATADA</p>
                </div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={enviar} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground"><Send className="h-4 w-4" /> Enviar ao responsável</button>
              <button onClick={imprimir} className="inline-flex items-center justify-center gap-2 rounded-full border py-3 font-semibold"><Printer className="h-4 w-4" /> Imprimir / Salvar PDF</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
