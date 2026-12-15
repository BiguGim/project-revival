import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useFotoUrl(path: string) {
  return useQuery({
    queryKey: ["foto-aluno", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase.storage.from("fotos-alunos").createSignedUrl(path, 3600);
      return data?.signedUrl ?? "";
    },
  });
}

export function FotoAluno({ path, className = "h-8 w-8" }: { path: string; className?: string }) {
  const { data } = useFotoUrl(path);
  return data ? <img src={data} alt="" className={`${className} shrink-0 rounded-full object-cover`} /> : <span className={`${className} shrink-0 rounded-full bg-muted`} />;
}
