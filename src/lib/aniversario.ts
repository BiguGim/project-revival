export type Aniversario = { quando: "hoje" | "amanha"; idade: number };
export type Aniversariante = Aniversario & { id: string; nome: string };

const bissexto = (ano: number) => (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
/** Mês-dia em que o aniversário cai no ano dado: quem nasceu em 29/02 comemora em 28/02 nos anos comuns. */
const diaNoAno = (nascimento: string, ano: number) => {
  const md = nascimento.slice(5, 10);
  return md === "02-29" && !bissexto(ano) ? "02-28" : md;
};

/** "hoje" no dia do aniversário, "amanha" na véspera, nada nos outros dias. Datas em AAAA-MM-DD. */
export function aniversarioEm(nascimento: string | null | undefined, hoje: string): Aniversario | null {
  if (!nascimento || !/^\d{4}-\d{2}-\d{2}/.test(nascimento) || !/^\d{4}-\d{2}-\d{2}$/.test(hoje)) return null;
  const [a = 0, m = 1, d = 1] = hoje.split("-").map(Number);
  const amanha = new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
  for (const [quando, dia] of [["hoje", hoje], ["amanha", amanha]] as const) {
    const ano = Number(dia.slice(0, 4));
    if (diaNoAno(nascimento, ano) === dia.slice(5, 10)) return { quando, idade: ano - Number(nascimento.slice(0, 4)) };
  }
  return null;
}

/** Alunos que fazem aniversário hoje ou amanhã (os de hoje primeiro). */
export function aniversariantes(alunos: { id: string; nome: string; data_nascimento: string | null }[], hoje: string): Aniversariante[] {
  return alunos
    .flatMap((al) => { const r = aniversarioEm(al.data_nascimento, hoje); return r ? [{ id: al.id, nome: al.nome, ...r }] : []; })
    .sort((x, y) => (x.quando === y.quando ? x.nome.localeCompare(y.nome, "pt-BR") : x.quando === "hoje" ? -1 : 1));
}
