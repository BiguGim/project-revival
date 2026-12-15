import { useMemo, useState } from "react";
import { Building2, ChevronDown, Clock3, Hash, Search } from "lucide-react";
import { BANCOS, encontrarBanco, logoBancoUrl, normalizarTexto, type Banco } from "@/lib/bancos";
import type { DadosPix } from "@/lib/pix";
import { Campo, inputCls } from "@/components/campos";

export function BancoLogo({ nome, className = "h-10 w-10" }: { nome: string; className?: string }) {
  const banco = encontrarBanco(nome);
  const iniciais = (banco?.nome ?? nome ?? "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-card p-1.5 text-xs font-bold text-muted-foreground ${className}`} title={banco?.nome ?? nome}>
      <span aria-hidden="true">{iniciais}</span>
      {banco && <img src={logoBancoUrl(banco)} alt={`Logo ${banco.nome}`} loading="lazy" className="absolute inset-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)] object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
    </span>
  );
}

export function CampoBanco({ rotulo, valor, onChange }: { rotulo: string; valor: string; onChange: (valor: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const opcoes = useMemo(() => {
    const termo = normalizarTexto(busca);
    return termo ? BANCOS.filter((b) => normalizarTexto(`${b.nome} ${b.aliases.join(" ")}`).includes(termo)) : BANCOS;
  }, [busca]);
  const escolher = (nome: string) => { onChange(nome); setAberto(false); setBusca(""); };
  return (
    <div className="relative sm:col-span-2">
      <span className="text-sm font-semibold text-foreground">{rotulo}</span>
      <button type="button" aria-label={`${rotulo}: ${valor || "selecionar"}`} aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="mt-1.5 flex w-full items-center gap-3 rounded-xl border bg-background p-2.5 text-left transition hover:border-primary">
        <BancoLogo nome={valor} />
        <span className="min-w-0 flex-1"><span className={`block truncate text-sm font-medium ${valor ? "text-foreground" : "text-muted-foreground"}`}>{valor || "Escolha ou pesquise um banco"}</span><span className="text-[11px] text-muted-foreground">Bancos físicos, digitais e carteiras</span></span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition ${aberto ? "rotate-180" : ""}`} />
      </button>
      {aberto && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-2xl border bg-card p-3 shadow-2xl">
          <label className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
            <Search className="h-4 w-4" />
            <input autoFocus aria-label={`Buscar ${rotulo.toLowerCase()}`} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite o nome do banco" className="min-w-0 flex-1 bg-transparent text-foreground outline-hidden" />
          </label>
          {busca.trim() && <button type="button" onClick={() => escolher(busca.trim())} className="mt-2 w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-primary-foreground hover:bg-accent">Usar “{busca.trim()}”</button>}
          <div className="mt-2 grid max-h-64 gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
            {opcoes.map((banco) => <OpcaoBanco key={banco.id} banco={banco} onClick={() => escolher(banco.nome)} />)}
            {!opcoes.length && <p className="col-span-2 px-3 py-5 text-center text-sm text-muted-foreground">Nenhum banco encontrado. Use o nome digitado acima.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function OpcaoBanco({ banco, onClick }: { banco: Banco; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-accent"><BancoLogo nome={banco.nome} className="h-8 w-8 rounded-lg" /><span className="truncate text-xs font-medium text-foreground">{banco.nome}</span></button>;
}

export function DetalhesPix({ dados, onChange }: { dados: DadosPix; onChange: (dados: DadosPix) => void }) {
  const parte = (lado: "pagador" | "recebedor", campo: string, valor: string) => onChange({ ...dados, [lado]: { ...dados[lado], [campo]: valor } });
  return (
    <section className="mt-5 rounded-3xl border bg-muted/30 p-4" aria-labelledby="titulo-detalhes-pix">
      <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-primary-foreground" /><h3 id="titulo-detalhes-pix" className="text-sm font-bold text-foreground">Dados bancários do PIX</h3></div>
      <p className="mt-1 text-xs text-muted-foreground">Confira o que a IA leu. Você pode completar ou corrigir qualquer campo.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Campo label="Hora da transferência" type="time" step={1} value={dados.hora} onChange={(e) => onChange({ ...dados, hora: e.target.value })} />
        <Campo label="Número da transação / ID" value={dados.transacao} onChange={(e) => onChange({ ...dados, transacao: e.target.value })} placeholder="ID, autenticação ou NSU" />
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="grid gap-3 rounded-2xl border bg-card p-3 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground sm:col-span-2">Quem pagou</p>
          <CampoBanco rotulo="Banco pagador" valor={dados.pagador.banco} onChange={(v) => parte("pagador", "banco", v)} />
          <Campo wrap="sm:col-span-2" label="Titular pagador" value={dados.pagador.titular} onChange={(e) => parte("pagador", "titular", e.target.value)} />
          <Campo wrap="sm:col-span-2" label="Documento do pagador" value={dados.pagador.documento} onChange={(e) => parte("pagador", "documento", e.target.value)} placeholder="CPF ou CNPJ visível" />
          <Campo label="Agência pagadora" value={dados.pagador.agencia} onChange={(e) => parte("pagador", "agencia", e.target.value)} />
          <Campo label="Conta pagadora" value={dados.pagador.conta} onChange={(e) => parte("pagador", "conta", e.target.value)} />
        </div>
        <div className="grid gap-3 rounded-2xl border bg-card p-3 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground sm:col-span-2">Quem recebeu</p>
          <CampoBanco rotulo="Banco recebedor" valor={dados.recebedor.banco} onChange={(v) => parte("recebedor", "banco", v)} />
          <Campo wrap="sm:col-span-2" label="Titular recebedor" value={dados.recebedor.titular} onChange={(e) => parte("recebedor", "titular", e.target.value)} />
          <Campo wrap="sm:col-span-2" label="Documento do recebedor" value={dados.recebedor.documento} onChange={(e) => parte("recebedor", "documento", e.target.value)} placeholder="CPF ou CNPJ visível" />
          <Campo label="Agência recebedora" value={dados.recebedor.agencia} onChange={(e) => parte("recebedor", "agencia", e.target.value)} />
          <Campo label="Conta recebedora" value={dados.recebedor.conta} onChange={(e) => parte("recebedor", "conta", e.target.value)} />
          <Campo wrap="sm:col-span-2" label="Chave PIX" value={dados.recebedor.chave_pix} onChange={(e) => parte("recebedor", "chave_pix", e.target.value)} />
        </div>
      </div>
    </section>
  );
}

export function ResumoPix({ dados }: { dados: DadosPix }) {
  return (
    <div className="rounded-2xl bg-muted/50 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {(["pagador", "recebedor"] as const).map((lado) => (
          <div key={lado} className="flex items-center gap-2.5 rounded-xl bg-card p-2.5">
            <BancoLogo nome={dados[lado].banco} />
            <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{lado === "pagador" ? "Pagador" : "Recebedor"}</p><p className="truncate text-xs font-semibold text-foreground">{dados[lado].titular || "Titular não informado"}</p><p className="truncate text-[11px] text-muted-foreground">{dados[lado].banco || "Banco não informado"}</p></div>
          </div>
        ))}
      </div>
      {(dados.hora || dados.transacao) && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">{dados.hora && <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{dados.hora}</span>}{dados.transacao && <span className="inline-flex min-w-0 items-center gap-1 break-all"><Hash className="h-3 w-3 shrink-0" />{dados.transacao}</span>}</div>}
    </div>
  );
}
