import { PaginaInterna, type Trilha } from "@/components/pagina-interna";

export function PaginaEmBreve({ titulo, trilha = [] }: { titulo: string; trilha?: Trilha }) {
  return (
    <PaginaInterna titulo={titulo} trilha={trilha}>
      {() => <div className="rounded-3xl border border-dashed bg-card p-10 text-center text-muted-foreground">Esta página ainda será montada.</div>}
    </PaginaInterna>
  );
}
