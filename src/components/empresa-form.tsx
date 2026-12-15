import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Check, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Campo, btnPrimario, inputCls } from "@/components/campos";
import { EMPRESA_VAZIA, dadosEmpresaParaSalvar, type DadosEmpresa } from "@/lib/empresa";

export function EmpresaForm({ userId, inicial }: { userId: string; inicial: Tables<"empresas"> | undefined }) {
  const qc = useQueryClient();
  const [dados, setDados] = useState<DadosEmpresa>(() => inicial ? {
    logo: inicial.logo,
    cnpj: inicial.cnpj,
    razao_social: inicial.razao_social,
    nome_fantasia: inicial.nome_fantasia,
    telefone: inicial.telefone,
    email: inicial.email,
    chave_pix: inicial.chave_pix,
    site: inicial.site,
    cep: inicial.cep,
    endereco: inicial.endereco,
    numero: inicial.numero,
    complemento: inicial.complemento,
    bairro: inicial.bairro,
    cidade: inicial.cidade,
    estado: inicial.estado,
    observacoes: inicial.observacoes,
  } : EMPRESA_VAZIA);
  const [novaLogo, setNovaLogo] = useState<File | null>(null);
  const [previa, setPrevia] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState("");
  const { data: logoUrl = "" } = useQuery({
    queryKey: ["empresa-logo", dados.logo],
    enabled: !!dados.logo && !previa,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("logos").createSignedUrl(dados.logo, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });

  const mudar = (campo: keyof DadosEmpresa, valor: string) => {
    setDados((atual) => ({ ...atual, [campo]: valor }));
    setSalvo(false);
  };
  const campo = (nome: keyof DadosEmpresa) => ({
    value: dados[nome],
    onChange: (e: { target: { value: string } }) => mudar(nome, e.target.value),
  });
  const escolherLogo = (arquivo?: File) => {
    if (!arquivo) return;
    setErro("");
    setSalvo(false);
    if (!arquivo.type.startsWith("image/")) return setErro("Escolha uma imagem para a logo.");
    if (arquivo.size > 5 * 1024 * 1024) return setErro("A logo deve ter até 5 MB.");
    setNovaLogo(arquivo);
    setPrevia(URL.createObjectURL(arquivo));
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    setSalvo(false);
    let logo = dados.logo;
    if (novaLogo) {
      const extensao = novaLogo.name.split(".").pop()?.replace(/[^\w]/g, "") || "png";
      const caminho = `${userId}/empresa-${crypto.randomUUID()}.${extensao}`;
      const { error } = await supabase.storage.from("logos").upload(caminho, novaLogo);
      if (error) {
        setSalvando(false);
        return setErro("Não foi possível enviar a logo. Tente outra imagem de até 5 MB.");
      }
      logo = caminho;
    }
    const registro = dadosEmpresaParaSalvar({ ...dados, logo });
    const { error } = await supabase.from("empresas").upsert(
      { ...registro, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
    setSalvando(false);
    if (error) return setErro("Não foi possível salvar a empresa. Tente de novo.");
    setDados(registro);
    setNovaLogo(null);
    setPrevia("");
    setSalvo(true);
    await qc.invalidateQueries({ queryKey: ["empresa", userId] });
    await qc.invalidateQueries({ queryKey: ["empresa-logo"] });
  };

  const imagem = previa || logoUrl;
  return (
    <form onSubmit={salvar} className="max-w-3xl divide-y rounded-3xl border bg-card">
      <section className="p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-foreground"><Building2 className="h-5 w-5" /></span>
          <div>
            <h2 className="text-base font-bold text-foreground">Identidade da empresa</h2>
            <p className="mt-1 text-xs text-muted-foreground">Todos os campos são opcionais. Preencha apenas o que quiser e salve quando estiver pronto.</p>
          </div>
        </div>
        <div className="mt-5 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-2">
            <label className="flex h-36 w-36 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background p-3 text-center text-xs text-muted-foreground transition-colors hover:bg-accent">
              {imagem ? <img src={imagem} alt="Logo da empresa" className="h-full w-full object-contain" /> : <><ImagePlus className="h-7 w-7" />Enviar logo da empresa</>}
              <input type="file" accept="image/*" aria-label="Logo da empresa" className="hidden" onChange={(e) => escolherLogo(e.target.files?.[0])} />
            </label>
            {(imagem || dados.logo) && (
              <button type="button" onClick={() => { setNovaLogo(null); setPrevia(""); mudar("logo", ""); }} className="inline-flex items-center gap-1 text-xs text-destructive"><Trash2 className="h-3.5 w-3.5" />Remover logo</button>
            )}
            <span className="text-[11px] text-muted-foreground">PNG, JPG ou SVG · até 5 MB</span>
          </div>
          <div className="grid content-start gap-4">
            <Campo label="Nome fantasia" placeholder="Como a empresa é conhecida" {...campo("nome_fantasia")} />
            <Campo label="Razão social" placeholder="Razão social (opcional)" {...campo("razao_social")} />
            <Campo label="CNPJ" placeholder="CNPJ (opcional)" {...campo("cnpj")} />
          </div>
        </div>
      </section>
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Contato</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Campo label="Telefone" type="tel" placeholder="Telefone da empresa" {...campo("telefone")} />
          <Campo label="E-mail" placeholder="E-mail da empresa" {...campo("email")} />
          <Campo wrap="sm:col-span-2" label="Site" placeholder="Site ou página da empresa" {...campo("site")} />
          <label className="block text-sm font-semibold text-foreground sm:col-span-2">
            Chave PIX
            <input placeholder="Celular, e-mail, CPF/CNPJ ou chave aleatória" className={inputCls} {...campo("chave_pix")} />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">Vai na mensagem de cobrança enviada pelo WhatsApp.</span>
          </label>
        </div>
      </section>
      <section className="p-6">
        <h2 className="text-base font-bold text-foreground">Endereço</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-6">
          <Campo wrap="sm:col-span-2" label="CEP" {...campo("cep")} />
          <Campo wrap="sm:col-span-4" label="Endereço" {...campo("endereco")} />
          <Campo wrap="sm:col-span-2" label="Número" {...campo("numero")} />
          <Campo wrap="sm:col-span-2" label="Complemento" {...campo("complemento")} />
          <Campo wrap="sm:col-span-2" label="Bairro" {...campo("bairro")} />
          <Campo wrap="sm:col-span-4" label="Cidade" {...campo("cidade")} />
          <Campo wrap="sm:col-span-2" label="Estado" maxLength={2} {...campo("estado")} />
        </div>
      </section>
      <section className="p-6">
        <label className="block text-sm font-semibold text-foreground">
          Observações
          <textarea rows={3} placeholder="Informações adicionais (opcional)" className={inputCls} {...campo("observacoes")} />
        </label>
      </section>
      <div className="flex flex-wrap items-center justify-end gap-3 p-6">
        {erro && <p role="alert" className="mr-auto text-sm text-destructive">{erro}</p>}
        {salvo && !erro && <p role="status" className="mr-auto inline-flex items-center gap-1.5 text-sm font-medium text-primary-foreground"><Check className="h-4 w-4" />Dados da empresa salvos.</p>}
        <button type="submit" disabled={salvando} className={`${btnPrimario} gap-2`}>
          {salvando && <Loader2 className="h-4 w-4 animate-spin" />}{salvando ? "Salvando…" : "Salvar empresa"}
        </button>
      </div>
    </form>
  );
}
