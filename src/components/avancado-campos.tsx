import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { parseValor, type Avancado } from "@/lib/cobranca";

const mini = "rounded-lg border bg-background px-2 py-1.5 text-sm outline-hidden focus:ring-2 focus:ring-primary";
export type AvancadoTexto = {
  multa: { ativo: boolean; tipo: "%" | "R$"; valor: string };
  juros: { ativo: boolean; periodo: "mes" | "dia"; valor: string };
  desconto: { ativo: boolean; tipo: "%" | "R$"; valor: string; dias: string };
  aviso: { ativo: boolean; texto: string };
};
export const AVANCADO_VAZIO: AvancadoTexto = {
  multa: { ativo: false, tipo: "%", valor: "" },
  juros: { ativo: false, periodo: "mes", valor: "" },
  desconto: { ativo: false, tipo: "%", valor: "", dias: "" },
  aviso: { ativo: false, texto: "" },
};
export const paraAvancado = (a: AvancadoTexto): Avancado => ({
  multa: { ...a.multa, valor: parseValor(a.multa.valor) },
  juros: { ...a.juros, valor: parseValor(a.juros.valor) },
  desconto: { ...a.desconto, valor: parseValor(a.desconto.valor), dias: Math.trunc(parseValor(a.desconto.dias)) },
  aviso: a.aviso,
});

/** Seção expansível de juros, multa, desconto e aviso. */
export function AvancadoCampos({ valor: a, onChange, rotuloDesconto = "dias antes do vencimento.", extra }: { valor: AvancadoTexto; onChange: (a: AvancadoTexto) => void; rotuloDesconto?: string; extra?: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const set = <K extends keyof AvancadoTexto>(k: K, p: Partial<AvancadoTexto[K]>) => onChange({ ...a, [k]: { ...a[k], ...p } });
  return (
    <section className="py-6">
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="flex items-center gap-2 text-lg font-semibold text-foreground">
        Configurações Avançadas {aberto ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
      </button>
      <p className="text-xs text-muted-foreground">Juros, multas e descontos, faça tudo isso nas configurações avançadas</p>
      {aberto && (
        <div className="mt-5 space-y-6">
          <div>
            <h3 className="text-base font-bold text-foreground">Multas e juros</h3>
            <Linha rotulo="Habilitar multa" ativo={a.multa.ativo} onAtivo={(v) => set("multa", { ativo: v })}>
              Cobrar multa de
              <select aria-label="Tipo da multa" value={a.multa.tipo} onChange={(e) => set("multa", { tipo: e.target.value === "R$" ? "R$" : "%" })} className={mini}><option>%</option><option>R$</option></select>
              <input aria-label="Valor da multa" inputMode="decimal" value={a.multa.valor} onChange={(e) => set("multa", { valor: e.target.value })} className={`${mini} w-20`} />
              após vencimento.
            </Linha>
            <Linha rotulo="Habilitar juros" ativo={a.juros.ativo} onAtivo={(v) => set("juros", { ativo: v })}>
              Cobrar juro de mora
              <select aria-label="Período dos juros" value={a.juros.periodo} onChange={(e) => set("juros", { periodo: e.target.value === "dia" ? "dia" : "mes" })} className={mini}><option value="mes">ao mês de</option><option value="dia">ao dia de</option></select>
              <input aria-label="Valor dos juros (%)" inputMode="decimal" value={a.juros.valor} onChange={(e) => set("juros", { valor: e.target.value })} className={`${mini} w-20`} />
              % após vencimento.
            </Linha>
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Desconto</h3>
            <Linha rotulo="Habilitar desconto" ativo={a.desconto.ativo} onAtivo={(v) => set("desconto", { ativo: v })}>
              Desconto de
              <select aria-label="Tipo do desconto" value={a.desconto.tipo} onChange={(e) => set("desconto", { tipo: e.target.value === "R$" ? "R$" : "%" })} className={mini}><option>%</option><option>R$</option></select>
              <input aria-label="Valor do desconto" inputMode="decimal" value={a.desconto.valor} onChange={(e) => set("desconto", { valor: e.target.value })} className={`${mini} w-20`} />
              até
              <input aria-label="Dias antes do vencimento" inputMode="numeric" value={a.desconto.dias} onChange={(e) => set("desconto", { dias: e.target.value })} className={`${mini} w-16`} />
              {rotuloDesconto}
            </Linha>
            <Linha rotulo="Habilitar aviso" ativo={a.aviso.ativo} onAtivo={(v) => set("aviso", { ativo: v })}>
              <textarea aria-label="Aviso" rows={2} placeholder="Exemplo: Em caso de dúvidas entre em contato pela nossa Central de Atendimento" value={a.aviso.texto} onChange={(e) => set("aviso", { texto: e.target.value })} className={`${mini} w-full`} />
            </Linha>
          </div>
          {extra}
        </div>
      )}
    </section>
  );
}

function Linha({ rotulo, ativo, onAtivo, children }: { rotulo: string; ativo: boolean; onAtivo: (v: boolean) => void; children: ReactNode }) {
  return (
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border-l-2 border-primary bg-accent px-3 py-3 text-sm text-foreground">{children}</div>
      <label className="flex shrink-0 flex-col items-center gap-1 text-xs font-medium text-foreground">Habilitar?<Switch aria-label={rotulo} checked={ativo} onCheckedChange={onAtivo} /></label>
    </div>
  );
}

export function Resumo({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (<div className="flex justify-between gap-3"><dt className="text-foreground">{rotulo}</dt><dd className="text-right text-muted-foreground">{valor}</dd></div>);
}

export function ReguaCampo({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <section className="py-6">
      <label className="block text-sm font-semibold text-foreground">
        Régua de cobrança
        <select value={valor} onChange={(e) => onChange(e.target.value)} className="mt-1.5 block w-full rounded-xl border bg-background px-4 py-2.5 text-sm sm:max-w-sm">
          <option>PADRÃO</option><option>PERSONALIZADA</option>
        </select>
      </label>
      <p className="mt-1 text-xs text-muted-foreground">Os avisos automáticos ao cliente ainda não são enviados; a régua fica registrada.</p>
    </section>
  );
}
