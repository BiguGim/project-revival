import type { InputHTMLAttributes, ReactNode } from "react";
import { Smile } from "lucide-react";

export const inputCls = "mt-1.5 block w-full rounded-xl border bg-background px-4 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-primary disabled:opacity-50";
export const btnPrimario = "inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60";
export const btnNeutro = "inline-flex items-center justify-center rounded-full bg-muted px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted/70";
export const btnContorno = "inline-flex items-center justify-center rounded-full border border-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/10";

export function Campo({ label, wrap = "", ...props }: { label: string; wrap?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block text-sm font-semibold text-foreground ${wrap}`}>
      {label}
      <input {...props} className={inputCls} />
    </label>
  );
}

export function Escolha<T extends string>({ rotulo, valor, opcoes, onChange }: { rotulo: string; valor: T; opcoes: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={rotulo} className="mt-2 inline-flex overflow-hidden rounded-xl border border-primary">
      {opcoes.map((o) => (
        <button key={o.id} type="button" aria-pressed={valor === o.id} onClick={() => onChange(o.id)} className={`px-4 py-2 text-sm font-medium ${valor === o.id ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const SIM_NAO = [{ id: "sim" as const, label: "Sim" }, { id: "nao" as const, label: "Não" }];

export function Vazio({ titulo, children, acao }: { titulo: string; children: ReactNode; acao: ReactNode }) {
  return (
    <div className="rounded-3xl border bg-card px-6 py-12 text-center">
      <h2 className="text-xl font-bold text-foreground">{titulo}</h2>
      <div className="mt-4 space-y-1 text-sm text-muted-foreground">{children}</div>
      <div className="mx-auto mt-8 flex h-28 w-28 items-center justify-center rounded-full bg-primary/10 text-primary-foreground"><Smile className="h-20 w-20" strokeWidth={1.4} /></div>
      <div className="mt-8">{acao}</div>
    </div>
  );
}
