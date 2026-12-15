import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { AccountControls } from "@/components/account-controls";
import { MenuPrincipal } from "@/components/menu-principal";

export type Trilha = { label: string; to?: NonNullable<LinkProps["to"]> }[];

/** Moldura das páginas internas: exige entrada, mostra o menu, o título e o caminho. */
export function PaginaInterna({ titulo, trilha = [], acao, children }: { titulo: string; trilha?: Trilha; acao?: ReactNode; children: (userId: string) => ReactNode }) {
  const { data: session, isPending } = useSession();
  if (isPending) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary-foreground" /></div>;
  if (!session)
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Entre para continuar</h1>
          <Link to="/" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Ir para a entrada</Link>
        </div>
      </div>
    );
  return (
    <div className="min-h-screen bg-background">
      <MenuPrincipal />
      <div className="app-page-content px-4 py-8 sm:px-6">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">{titulo}</h1>
            {trilha.length > 0 && (
              <nav aria-label="Caminho" className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {trilha.map((t, i) => (
                  <Fragment key={t.label}>
                    {i > 0 && <span>/</span>}
                    {t.to ? <Link to={t.to} className="rounded-md bg-card px-2 py-0.5 hover:text-foreground">{t.label}</Link> : <span>{t.label}</span>}
                  </Fragment>
                ))}
              </nav>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">{acao}<AccountControls /></div>
        </header>
        <div className="mt-6">{children(session.user.id)}</div>
      </div>
    </div>
  );
}
