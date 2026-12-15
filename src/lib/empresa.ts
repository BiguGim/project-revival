export type DadosEmpresa = {
  logo: string;
  cnpj: string;
  razao_social: string;
  nome_fantasia: string;
  telefone: string;
  email: string;
  chave_pix: string;
  site: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  observacoes: string;
};

export const EMPRESA_VAZIA: DadosEmpresa = {
  logo: "",
  cnpj: "",
  razao_social: "",
  nome_fantasia: "",
  telefone: "",
  email: "",
  chave_pix: "",
  site: "",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
  observacoes: "",
};

/** Nenhum dado da empresa é exigido: até o cadastro totalmente vazio pode ser salvo. */
export function dadosEmpresaParaSalvar(dados: DadosEmpresa): DadosEmpresa {
  return {
    ...dados,
    cnpj: dados.cnpj.trim(),
    razao_social: dados.razao_social.trim(),
    nome_fantasia: dados.nome_fantasia.trim(),
    telefone: dados.telefone.trim(),
    email: dados.email.trim(),
    chave_pix: dados.chave_pix.trim(),
    site: dados.site.trim(),
    cep: dados.cep.trim(),
    endereco: dados.endereco.trim(),
    numero: dados.numero.trim(),
    complemento: dados.complemento.trim(),
    bairro: dados.bairro.trim(),
    cidade: dados.cidade.trim(),
    estado: dados.estado.trim().toUpperCase(),
    observacoes: dados.observacoes.trim(),
  };
}
