import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Carimbo = "nenhum" | "logo" | "nome";
export type Timbre = { logoUrl: string; nome: string; cnpj: string };
export const dataBR = (d: string) => d.split("-").reverse().join("/");
export const hojeSP = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

/** Logo, nome e CNPJ da empresa para os documentos timbrados (mesma leitura do recibo). */
export function useTimbre(userId: string) {
  return useQuery({
    queryKey: ["empresa-recibo", userId],
    queryFn: async (): Promise<Timbre> => {
      const { data } = await supabase.from("empresas").select("logo, nome_fantasia, razao_social, cnpj").eq("user_id", userId).maybeSingle();
      let logoUrl = "";
      if (data?.logo) { const r = await supabase.storage.from("logos").createSignedUrl(data.logo, 3600); logoUrl = r.data?.signedUrl ?? ""; }
      return { logoUrl, nome: data?.nome_fantasia || data?.razao_social || "", cnpj: data?.cnpj ?? "" };
    },
  });
}

export function CabecalhoTimbrado({ empresa, emissao }: { empresa: Timbre | undefined; emissao: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-black/20 pb-4">
      <div className="flex min-w-0 items-center gap-3">
        {empresa?.logoUrl && <img src={empresa.logoUrl} alt="" className="h-14 w-14 shrink-0 object-contain" />}
        <div className="min-w-0"><p className="truncate font-bold">{empresa?.nome}</p>{empresa?.cnpj && <p className="text-xs text-document-foreground/60">CNPJ {empresa.cnpj}</p>}</div>
      </div>
      <div className="shrink-0 text-right text-xs"><p className="text-document-foreground/60">Emitido em</p><p className="font-semibold">{dataBR(emissao)}</p></div>
    </div>
  );
}

export function EscolhaCarimbo({ valor, onChange }: { valor: Carimbo; onChange: (c: Carimbo) => void }) {
  return (
    <div>
      <p className="text-sm font-medium">Carimbo (azul)</p>
      <div className="mt-1 grid grid-cols-3 gap-2 text-sm">
        {([["nenhum", "Sem"], ["logo", "Logo"], ["nome", "Nome"]] as const).map(([id, rot]) => (
          <button key={id} type="button" aria-pressed={valor === id} onClick={() => onChange(id)} className={`rounded-xl border-2 px-3 py-2 font-medium ${valor === id ? "border-primary bg-primary/10" : "border-border"}`}>{rot}</button>
        ))}
      </div>
    </div>
  );
}

/** Linha de assinatura da empresa com o carimbo azul por cima, como no recibo. */
export function AssinaturaEmpresa({ empresa, carimbo, legenda }: { empresa: Timbre | undefined; carimbo: Carimbo; legenda: string }) {
  return (
    <div className="relative mx-auto mt-16 w-2/3 border-t border-black/40 pt-2 text-center font-bold" style={{ breakInside: "avoid" }}>
      {carimbo !== "nenhum" && (
        <div className="pointer-events-none absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 -rotate-6 flex-col items-center rounded-xl border-[3px] border-stamp px-4 py-1.5 text-stamp opacity-85" data-testid="carimbo">
          {carimbo === "logo" && empresa?.logoUrl ? <img src={empresa.logoUrl} alt="Carimbo" className="h-10 object-contain" style={{ filter: "grayscale(1) sepia(1) hue-rotate(185deg) saturate(6) brightness(0.7)" }} /> : <span className="whitespace-nowrap text-sm font-extrabold uppercase tracking-wider">{empresa?.nome || "Carimbo"}</span>}
          <span className="whitespace-nowrap text-[10px] font-semibold uppercase">{legenda}</span>
        </div>
      )}
      {empresa?.nome}
    </div>
  );
}

export function Negrito({ texto }: { texto: string }) {
  return <>{texto.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : s))}</>;
}
