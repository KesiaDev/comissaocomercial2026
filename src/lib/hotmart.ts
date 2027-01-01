import { z } from "zod";
import type { VendaImportada } from "./importar-hotmart";

export const ESTADOS_HOTMART = ["APPROVED", "COMPLETE", "REFUNDED", "CHARGEBACK", "CANCELLED", "PROTESTED"] as const;
const nomes: Record<string, string> = { APPROVED: "Aprovado", COMPLETE: "Completo", REFUNDED: "Reembolsado", CHARGEBACK: "Chargeback", CANCELLED: "Cancelado", CANCELED: "Cancelado", PROTEST: "Protestado", PROTESTED: "Protestado" };
const preco = z.object({ value: z.number().nonnegative(), currency_code: z.string().optional(), currency_value: z.string().optional() });
export const compraSchema = z.object({
  product: z.object({ name: z.string().optional() }).optional(),
  buyer: z.object({ name: z.string().optional(), email: z.string().optional() }).optional(),
  affiliates: z.array(z.object({ name: z.string().optional() })).optional(),
  purchase: z.object({
    transaction: z.string().min(1).max(100), status: z.string().optional(),
    approved_date: z.number().optional(), order_date: z.number().optional(),
    price: preco.optional(), recurrency_number: z.number().int().nonnegative().optional(),
    payment: z.object({ installments_number: z.number().int().positive().optional() }).optional(),
    tracking: z.object({ source_sck: z.string().optional() }).optional(),
  }),
});
export const webhookSchema = z.object({ id: z.string().min(1).max(150), creation_date: z.number().nonnegative(), event: z.string().max(100), version: z.literal("2.0.0"), data: z.unknown() });
export type CompraHotmart = z.infer<typeof compraSchema>;
export type VendaAutomatica = Partial<VendaImportada> & Pick<VendaImportada, "transacao" | "status">;
export function dataBrasilia(ms: number): string {
  const d = new Date(ms - 3 * 60 * 60 * 1000);
  if (!Number.isFinite(d.getTime())) throw new Error("Data Hotmart inválida.");
  return d.toISOString().slice(0, 19);
}
export function converterCompra(compra: CompraHotmart, estado: string): { venda: VendaAutomatica; avisos: string[] } {
  const p = compra.purchase;
  const data = p.order_date ?? p.approved_date;
  const moeda = p.price?.currency_code ?? p.price?.currency_value;
  const venda: VendaAutomatica = { transacao: p.transaction, status: nomes[estado] ?? estado };
  if (data !== undefined) { venda.data_venda = dataBrasilia(data); venda.mes = venda.data_venda.slice(0, 7); }
  if (compra.product?.name) venda.produto = compra.product.name;
  if (compra.buyer?.name) venda.nome = compra.buyer.name;
  if (compra.buyer?.email) venda.email = compra.buyer.email;
  const afiliado = compra.affiliates?.map((a) => a.name?.trim()).filter(Boolean).join(" / ");
  if (afiliado) venda.afiliado = afiliado;
  if (p.tracking?.source_sck) venda.origem_checkout = p.tracking.source_sck;
  if (p.recurrency_number !== undefined) venda.recorrencia = p.recurrency_number;
  if (p.payment?.installments_number !== undefined) venda.numero_parcelas = p.payment.installments_number;
  if (p.price) venda.preco_produto = p.price.value;
  if (moeda) venda.moeda = moeda.toUpperCase();
  // Estes payloads não fornecem os dois câmbios do export. Não inventar conversões.
  const avisos = moeda && moeda !== "BRL" ? ["Câmbio do export indisponível: fatores provisórios 1; importar CSV oficial para confirmar valores em reais."] : [];
  if (p.price && !moeda) throw new Error("Falta a moeda do preço Hotmart.");
  if (!p.tracking?.source_sck) avisos.push("SCK não recebido; preservado o existente, quando disponível.");
  return { venda, avisos };
}
export function converterWebhook(input: unknown) {
  const e = webhookSchema.parse(input);
  const estado = e.event.replace(/^PURCHASE_/, "");
  if (!e.event.startsWith("PURCHASE_") || !nomes[estado]) return { evento: e, resultado: null };
  const compra = compraSchema.parse(e.data);
  if (["APPROVED", "COMPLETE"].includes(estado) && (!compra.purchase.price || !(compra.purchase.order_date ?? compra.purchase.approved_date))) throw new Error("Compra sem preço ou data: requer confirmação Hotmart.");
  return { evento: e, resultado: converterCompra(compra, estado) };
}
export async function validarHottok(recebido: string | null, esperado: string | undefined): Promise<boolean> {
  if (!recebido || !esperado) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(recebido)), crypto.subtle.digest("SHA-256", enc.encode(esperado))]);
  const aa = new Uint8Array(a), bb = new Uint8Array(b);
  let diferenca = 0;
  for (let i = 0; i < aa.length; i++) diferenca |= (aa[i] ?? 0) ^ (bb[i] ?? 0);
  return diferenca === 0;
}
export function afiliadosDosParticipantes(input: unknown, transacao: string): string | null {
  const schema = z.object({ items: z.array(z.object({ transaction: z.string(), users: z.array(z.object({ role: z.string(), user: z.object({ name: z.string().optional() }) })) })) });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return null;
  const nomes = parsed.data.items.filter((i) => i.transaction === transacao).flatMap((i) => i.users.filter((u) => u.role === "AFFILIATE").map((u) => u.user.name?.trim())).filter(Boolean);
  return nomes.length ? nomes.join(" / ") : null;
}
