import { supabase } from "@/integrations/supabase/client";

/** Leituras compartilhadas pelas telas de cobrança (cada uma só traz dados do dono, via RLS). */
export const q = {
  clientes: (userId: string) => ({ queryKey: ["clientes", userId], queryFn: async () => { const { data, error } = await supabase.from("clientes").select("*").order("nome"); if (error) throw error; return data; } }),
  colegios: (userId: string) => ({ queryKey: ["colegios", userId], queryFn: async () => { const { data, error } = await supabase.from("colegios").select("*").order("nome"); if (error) throw error; return data; } }),
  turmas: (userId: string) => ({ queryKey: ["turmas", userId], queryFn: async () => { const { data, error } = await supabase.from("turmas").select("*").order("inicio"); if (error) throw error; return data; } }),
  servicos: (userId: string) => ({ queryKey: ["servicos", userId], queryFn: async () => { const { data, error } = await supabase.from("servicos").select("*").order("nome"); if (error) throw error; return data; } }),
  carnes: (userId: string) => ({ queryKey: ["carnes", userId], queryFn: async () => { const { data, error } = await supabase.from("carnes").select("*").order("created_at", { ascending: false }); if (error) throw error; return data; } }),
  links: (userId: string) => ({ queryKey: ["links", userId], queryFn: async () => { const { data, error } = await supabase.from("links_pagamento").select("*").order("created_at", { ascending: false }); if (error) throw error; return data; } }),
  cobrancas: (userId: string) => ({ queryKey: ["cobrancas", userId], queryFn: async () => { const { data, error } = await supabase.from("cobrancas").select("*").order("vencimento", { ascending: false }); if (error) throw error; return data; } }),
  pagamentos: (userId: string) => ({ queryKey: ["pagamentos-relatorio", userId], queryFn: async () => { const { data, error } = await supabase.from("pagamentos").select("*").order("data", { ascending: false }); if (error) throw error; return data; } }),
  empresaCobranca: (userId: string) => ({ queryKey: ["empresa", userId, "cobranca"], queryFn: async () => { const { data, error } = await supabase.from("empresas").select("nome_fantasia, razao_social, chave_pix").maybeSingle(); if (error) throw error; return { nome: data?.nome_fantasia || data?.razao_social || "", chavePix: data?.chave_pix ?? "" }; } }),
  envios: (userId: string) => ({ queryKey: ["cobrancas-enviadas", userId], queryFn: async () => { const { data, error } = await supabase.from("cobrancas_enviadas").select("*").order("enviada_em", { ascending: false }); if (error) throw error; return data; } }),
  cobrarDeNovoDias: (userId: string) => ({ queryKey: ["empresa", userId, "cobrar-de-novo"], queryFn: async () => { const { data, error } = await supabase.from("empresas").select("cobrar_de_novo_dias").maybeSingle(); if (error) throw error; return data?.cobrar_de_novo_dias ?? 7; } }),
  carteiras: (userId: string) => ({ queryKey: ["carteiras", userId], queryFn: async () => { const { data, error } = await supabase.from("carteiras").select("id, nome").order("created_at"); if (error) throw error; return data; } }),
  pagadores: (userId: string) => ({ queryKey: ["pagadores", userId], queryFn: async () => { const { data, error } = await supabase.from("pagadores").select("id, cliente_id, nome, parentesco").order("nome"); if (error) throw error; return data; } }),
};
