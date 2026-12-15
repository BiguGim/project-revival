import { useState } from "react";
import { Cake } from "lucide-react";
import type { Aniversariante } from "@/lib/aniversario";

const idade = (a: Aniversariante) => (a.idade > 0 ? ` · faz ${a.idade} ${a.idade === 1 ? "ano" : "anos"}` : "");
const CORES = ["bg-primary", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-pix-foreground", "bg-card-pay-foreground"];

/** Bolo ao lado do sino: pisca com uma luz vermelha fraca na véspera; some quando não há aniversário hoje nem amanhã. */
export function BotaoAniversarios({ lista }: { lista: Aniversariante[] }) {
  const [aberto, setAberto] = useState(false);
  if (lista.length === 0) return null;
  const hoje = lista.some((a) => a.quando === "hoje");
  return (
    <div className="relative">
      <button aria-label="Aniversários" onClick={() => setAberto(!aberto)} className={`relative rounded-full border bg-card p-3 ${hoje ? "text-primary-foreground" : "text-destructive/80"}`}>
        <Cake className={`h-5 w-5 ${hoje ? "animate-bounce" : "animate-pulse"} motion-reduce:animate-none`} />
        <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-ping rounded-full bg-destructive/50 motion-reduce:animate-none" />
        <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-destructive/70 text-[9px] font-bold text-destructive-foreground">{lista.length}</span>
      </button>
      {aberto && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border bg-card p-3 shadow-2xl">
          <p className="px-2 pb-2 text-sm font-semibold text-foreground">Aniversários</p>
          {lista.map((a) => (
            <p key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-xl px-2 py-2 text-sm">
              <span aria-hidden>{a.quando === "hoje" ? "🎂" : "🎈"}</span>
              <span className="min-w-0"><span className="block truncate font-medium text-foreground">{a.nome}</span><span className="text-xs text-muted-foreground">{a.quando === "hoje" ? "Hoje" : "Amanhã"}{idade(a)}</span></span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** Faixa de festa no painel, só no dia do aniversário. */
export function FaixaAniversario({ lista }: { lista: Aniversariante[] }) {
  const hoje = lista.filter((a) => a.quando === "hoje");
  if (hoje.length === 0) return null;
  return (
    <section role="status" aria-label="Aniversariantes de hoje" className="relative mt-6 overflow-hidden rounded-3xl border border-primary/30 bg-linear-to-r from-primary/15 via-cash to-pix p-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 motion-reduce:hidden">
        {Array.from({ length: 28 }, (_, i) => (
          <span key={i} className={`absolute -top-4 h-3 w-2 animate-confete rounded-xs ${CORES[i % CORES.length] ?? "bg-primary"}`}
            style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-((i * 0.43) % 3.5)}s`, animationDuration: `${2.6 + (i % 5) * 0.45}s` }} />
        ))}
      </div>
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <span aria-hidden className="animate-bounce text-5xl motion-reduce:animate-none sm:text-6xl">🎂</span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-primary-foreground">Hoje é dia de festa! 🎉</p>
          <ul className="mt-1 space-y-0.5">
            {hoje.map((a) => (
              <li key={a.id} className="text-lg font-extrabold text-foreground sm:text-2xl">Parabéns, {a.nome}!<span className="text-sm font-semibold text-muted-foreground">{idade(a)}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
