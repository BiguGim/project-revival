import { MessageCircle } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { q } from "@/lib/consultas";
import { resumoEnvios } from "@/lib/envios";

export type EnvioNovo = { chave: string; aluno: string; referencia: string; vencimento: string; valor: number };

/** Abre o WhatsApp com a cobrança pronta (o link vem de `linkCobranca`) e guarda o envio para acompanhar. */
export function BotaoWhatsApp({ href, nome, origem, userId, envio }: { href: string; nome: string; origem: "painel" | "sino" | "relatorios" | "acompanhar"; userId: string; envio: EnvioNovo }) {
  const qc = useQueryClient();
  const { data: envios = [] } = useQuery(q.envios(userId));
  const { vezes, ultima } = resumoEnvios(envios, envio.chave);
  const registrar = () => {
    window.__lovableEvents?.track?.("project.whatsapp_charge_opened", { origem, com_numero: !href.includes("wa.me/?") });
    const numero = /wa\.me\/(\d*)/.exec(href)?.[1] ?? "";
    void supabase.from("cobrancas_enviadas").insert({ ...envio, numero, origem }).then(() => qc.invalidateQueries({ queryKey: ["cobrancas-enviadas"] }));
  };
  return (
    <span className="inline-flex shrink-0 flex-col items-end gap-0.5">
      <a href={href} target="_blank" rel="noreferrer" aria-label={`Cobrar ${nome} pelo WhatsApp`} title="Cobrar pelo WhatsApp" onClick={registrar}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/10">
        <MessageCircle className="h-3.5 w-3.5" /> {vezes ? "Cobrar de novo" : "Cobrar"}
      </a>
      {ultima && <span className="text-[11px] font-normal text-muted-foreground">Cobrado {vezes}x · {new Date(ultima).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</span>}
    </span>
  );
}
