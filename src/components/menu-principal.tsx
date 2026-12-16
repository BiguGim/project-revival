import { Link, useRouterState, type LinkProps } from "@tanstack/react-router";
import { useState } from "react";
import { Gauge, AppWindow, CircleDollarSign, FileText, BarChart3, Settings, GraduationCap, ChevronDown, Clock, ClipboardCheck, NotebookPen, Menu, CalendarDays, Users, UserRound, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type Rota = NonNullable<LinkProps["to"]>;
type Item = { label: string; icon: typeof Gauge; to?: Rota; base?: string; sub?: { label: string; to: Rota }[] };

const ITENS: Item[] = [
  { to: "/", label: "Painel", icon: Gauge },
  { to: "/professores", label: "Professores", icon: GraduationCap },
  { to: "/cadastros/clientes", label: "Alunos", icon: Users },
  { to: "/calendario", label: "Calendário", icon: CalendarDays },
  {
    label: "Cadastros", icon: AppWindow, base: "/cadastros",
    sub: [
      { label: "Empresa", to: "/cadastros/empresa" },
      { label: "Colégios", to: "/cadastros/colegios" },
      { label: "Serviços", to: "/cadastros/servicos" },
      { label: "Planos", to: "/cadastros/planos" },
    ],
  },
  { to: "/turmas", label: "Turmas", icon: Clock },
  { to: "/diario", label: "Presença", icon: ClipboardCheck },
  { to: "/informacoes", label: "Informações / Desempenho", icon: NotebookPen },
  {
    label: "Financeiro", icon: CircleDollarSign, base: "/cobrancas",
    sub: [
      { label: "Avulsas", to: "/cobrancas/avulsas" },
      { label: "Carnês", to: "/cobrancas/carnes" },
      { label: "Links de Pagamento", to: "/cobrancas/links" },
      { label: "Mensalidades", to: "/cobrancas/mensalidades" },
      { label: "Parcelamentos", to: "/cobrancas/parcelamentos" },
      { label: "Despesas", to: "/cobrancas/despesas" },
    ],
  },
  { to: "/nota-fiscal", label: "Nota Fiscal", icon: FileText },
  { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { to: "/administracao", label: "Administração", icon: Settings },
];

function Marca() {
  return (
    <Link to="/" className="sidebar-brand">
      <GraduationCap className="h-7 w-7 shrink-0 text-sidebar-primary-foreground" />
      <span>Instituto<br />Passo a Passo</span>
    </Link>
  );
}

function Navegacao({ onNavigate }: { onNavigate: () => void }) {
  const caminho = useRouterState({ select: (s) => s.location.pathname });
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  return (
    <nav aria-label="Menu principal" className="sidebar-links">
      <p className="sidebar-caption">Menu</p>
      {ITENS.map(({ to, label, icon: Icon, sub, base }) => {
        const ativo = base ? caminho.startsWith(base) : caminho === to;
        const aberto = abertos[label] ?? ativo;
        return sub ? (
          <div key={label}>
            <Button variant="sidebar" aria-expanded={aberto} aria-controls={`menu-${base?.slice(1)}`} onClick={() => setAbertos((s) => ({ ...s, [label]: !aberto }))} data-active={ativo}>
              <Icon className="h-5 w-5" strokeWidth={1.6} />
              <span className="min-w-0 flex-1">{label}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${aberto ? "rotate-180" : ""}`} />
            </Button>
            {aberto && (
              <div id={`menu-${base?.slice(1)}`} className="sidebar-submenu">
                {sub.map((s) => <Link key={s.to} to={s.to} onClick={onNavigate} className="sidebar-sublink" activeProps={{ "data-active": true }}>{s.label}</Link>)}
              </div>
            )}
          </div>
        ) : (
          <Button key={label} variant="sidebar" asChild>
            <Link to={to ?? "/"} activeOptions={{ exact: true }} activeProps={{ "data-active": true }} onClick={onNavigate}>
              <Icon className="h-5 w-5" strokeWidth={1.6} />
              <span className="min-w-0 flex-1">{label}</span>
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}

function AcoesConta({ onNavigate }: { onNavigate: () => void }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [erro, setErro] = useState("");
  if (!session) return null;
  return <div className="sidebar-account-actions">
    <p className="sidebar-caption">Conta</p>
    <Button variant="sidebar" asChild><Link to="/conta" onClick={onNavigate}><UserRound className="h-5 w-5" strokeWidth={1.6} /><span className="min-w-0 flex-1">Perfil</span></Link></Button>
    <Button variant="sidebar" asChild><Link to="/administracao" onClick={onNavigate}><Settings className="h-5 w-5" strokeWidth={1.6} /><span className="min-w-0 flex-1">Ferramentas</span></Link></Button>
    <Button variant="sidebar" onClick={async () => {
      await router.options.context.queryClient.cancelQueries();
      router.options.context.queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) setErro("Não foi possível sair.");
      else await router.navigate({ to: "/", replace: true });
    }}><LogOut className="h-5 w-5" strokeWidth={1.6} /><span className="min-w-0 flex-1">Sair</span></Button>
    {erro && <p role="alert" className="px-3 text-xs text-destructive">{erro}</p>}
  </div>;
}

export function MenuPrincipal() {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="app-navigation">
      <aside className="app-sidebar">
        <Marca />
        <Navegacao onNavigate={() => {}} />
        <AcoesConta onNavigate={() => {}} />
      </aside>
      <div className="app-mobile-navigation">
        <Sheet open={aberto} onOpenChange={setAberto}>
          <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Abrir menu lateral" title="Abrir menu lateral"><Menu /></Button></SheetTrigger>
          <SheetContent side="left" className="sidebar-drawer" aria-describedby={undefined}>
            <SheetTitle className="sr-only">Menu principal</SheetTitle>
            <Marca />
            <Navegacao onNavigate={() => setAberto(false)} />
            <AcoesConta onNavigate={() => setAberto(false)} />
          </SheetContent>
        </Sheet>
        <Marca />
      </div>
    </div>
  );
}
