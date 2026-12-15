import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";

const Entrada = z.object({
  texto: z.string().max(4000).default(""),
  imagem: z.string().max(8_000_000).regex(/^data:image\/(png|jpe?g|webp|gif);base64,/).optional(),
}).refine((d) => d.texto.trim() || d.imagem, "Envie uma foto ou descrição");

const Parte = z.object({ banco: z.string(), titular: z.string(), documento: z.string(), agencia: z.string(), conta: z.string() });
const ExtraidoSchema = z.object({
  cliente: z.string(),
  valor: z.number(),
  data: z.string(),
  tipo: z.enum(["pix", "cartao", "dinheiro", ""]),
  pix: z.object({
    pagador: Parte,
    recebedor: Parte.extend({ chave_pix: z.string() }),
    hora: z.string(),
    transacao: z.string(),
  }),
});
export type Extraido = z.infer<typeof ExtraidoSchema>;

const parteSchema = {
  type: "object", additionalProperties: false,
  required: ["banco", "titular", "documento", "agencia", "conta"],
  properties: { banco: { type: "string" }, titular: { type: "string" }, documento: { type: "string" }, agencia: { type: "string" }, conta: { type: "string" } },
} as const;

export const extrairComprovante = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Entrada.parse(d))
  .handler(async ({ data }): Promise<{ ok: true; dados: Extraido } | { ok: false; erro: string }> => {
    const hoje = new Date().toISOString().slice(0, 10);
    const content: Array<{ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" }> = [
      { type: "input_text", text: `Hoje é ${hoje}. Leia o comprovante e extraia somente informações visíveis ou explicitamente descritas. Não deduza nem complete dados. Campos: cliente (titular de quem pagou), valor em reais (número), data do pagamento (YYYY-MM-DD), tipo (pix, cartao, dinheiro ou vazio), banco/titular/documento/agência/conta do pagador e do recebedor, chave PIX do recebedor, hora local da transferência (HH:MM ou HH:MM:SS) e número da transação. Para transação, prefira o ID da transação ou identificador end-to-end; se não houver, use autenticação ou NSU. Não confunda pagador com recebedor. Se o banco ou instituição aparecer como CloudWalk, escreva InfinitePay. Use "" ou 0 quando não souber.${data.texto ? `\nDescrição: ${data.texto}` : ""}` },
    ];
    if (data.imagem) content.push({ type: "input_image", image_url: data.imagem, detail: "auto" });
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        input: [{ role: "user", content }],
        text: { format: { type: "json_schema", name: "comprovante_pix", strict: true, schema: {
          type: "object", additionalProperties: false,
          required: ["cliente", "valor", "data", "tipo", "pix"],
          properties: {
            cliente: { type: "string" }, valor: { type: "number" }, data: { type: "string" }, tipo: { type: "string", enum: ["pix", "cartao", "dinheiro", ""] },
            pix: {
              type: "object", additionalProperties: false, required: ["pagador", "recebedor", "hora", "transacao"],
              properties: {
                pagador: parteSchema,
                recebedor: { ...parteSchema, required: [...parteSchema.required, "chave_pix"], properties: { ...parteSchema.properties, chave_pix: { type: "string" } } },
                hora: { type: "string" }, transacao: { type: "string" },
              },
            },
          },
        } } },
      });
      let out = "";
      for await (const ev of stream) if (ev.type === "response.output_text.delta") out += ev.delta;
      return { ok: true, dados: ExtraidoSchema.parse(JSON.parse(out)) };
    } catch (e) {
      console.error(e instanceof GatewayError ? `${e.code} ${e.message}` : e);
      return { ok: false, erro: "Não foi possível ler o comprovante agora. Preencha manualmente ou tente de novo." };
    }
  });
