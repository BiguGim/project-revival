import { useState } from "react";
import { ColegioForm } from "@/components/colegio-form";
import { useQuery } from "@tanstack/react-query";
import { School } from "lucide-react";
import { inputCls } from "@/components/campos";
import { q } from "@/lib/consultas";
import { sugerirColegios } from "@/lib/escola";

/** Campo de colégio do aluno: mostra os colégios cadastrados ao clicar e sugere enquanto se digita. */
export function CampoColegio({ userId, valor, onChange }: { userId: string; valor: string; onChange: (v: string) => void }) {
  const { data: colegios = [] } = useQuery(q.colegios(userId));
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);\n  const [novoColegio, setNovoColegio] = useState(false);
  const exato = colegios.some((c) => c.nome === valor);
  const sugestoes = sugerirColegios(colegios.map((c) => c.nome), exato ? "" : valor);
  const escolher = (nome: string) => { onChange(nome); setAberto(false); setAtivo(-1); };

  return (
    <div className="relative">
      <label className="block text-sm font-semibold text-foreground">
        Colégio
        <input
          role="combobox" aria-expanded={aberto} aria-controls="lista-colegios" aria-autocomplete="list" autoComplete="off"
          placeholder="Clique para escolher ou digite o nome" value={valor} className={inputCls}
          onChange={(e) => { onChange(e.target.value); setAberto(true); setAtivo(-1); }}
          onFocus={() => setAberto(true)} onClick={() => setAberto(true)} onBlur={() => setAberto(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setAberto(true); setAtivo((i) => Math.min(i + 1, sugestoes.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setAtivo((i) => Math.max(i - 1, 0)); }
            else if (e.key === "Enter" && aberto && sugestoes[ativo]) { e.preventDefault(); escolher(sugestoes[ativo]); }
            else if (e.key === "Escape") setAberto(false);
          }}
        />
      </label>
      {aberto && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border bg-popover p-1 shadow-xl" onMouseDown={(e) => e.preventDefault()}>
          <ul id="lista-colegios" role="listbox" aria-label="Colégios cadastrados">
            {sugestoes.map((nome, i) => (
              <li key={nome} role="option" aria-selected={nome === valor} onClick={() => escolher(nome)} onMouseEnter={() => setAtivo(i)}
                className={`grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground ${i === ativo ? "bg-accent" : ""}`}>
                <School className="h-4 w-4 shrink-0 text-primary-foreground" /><span className="truncate">{nome}</span>
              </li>
            ))}
          </ul>
          {sugestoes.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">{colegios.length === 0 ? "Nenhum colégio cadastrado ainda." : "Nenhum colégio cadastrado com esse nome."}</p>}
          <button type="button" onClick={() => { setAberto(false); setNovoColegio(true); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-primary-foreground hover:bg-accent">+ Cadastrar novo colégio sem sair do aluno</button>
        </div>
      )}
    </div>
  );
}
