/** Figuras simples usadas na legenda e no gráfico, não são fotografias de alunos. */
export function FiguraEstudante({ feminino = false, className = "" }: { feminino?: boolean; className?: string }) {
  return <svg viewBox="0 0 40 76" aria-hidden="true" className={className} fill="currentColor">
    <circle cx="20" cy="10" r="8" />
    {feminino ? <><path d="M14 23h12l10 29H4z" /><rect x="12" y="49" width="6" height="26" rx="3" /><rect x="22" y="49" width="6" height="26" rx="3" /></> : <><rect x="9" y="23" width="22" height="28" rx="7" /><rect x="10" y="46" width="8" height="29" rx="4" /><rect x="22" y="46" width="8" height="29" rx="4" /></>}
    <rect x="1" y="25" width="6" height="27" rx="3" transform="rotate(12 4 25)" /><rect x="33" y="25" width="6" height="27" rx="3" transform="rotate(-12 36 25)" />
  </svg>;
}