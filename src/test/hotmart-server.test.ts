// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ rpc: vi.fn(), insert: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
import { receberWebhook } from "@/lib/hotmart.server";
beforeEach(() => {
  db.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  db.insert.mockReset().mockResolvedValue({ error: null });
  db.from.mockReset().mockImplementation((table: string) => {
    if (table !== "hotmart_registos") throw new Error("O webhook não deve escrever noutras tabelas.");
    return { insert: db.insert };
  });
});
it("atualiza apenas a venda pela operação atómica e nunca toca em correções ou acertos", async () => {
  const payload = { id: "exemplo", version: "2.0.0", event: "PURCHASE_APPROVED", creation_date: 1798848000000, data: { product: { name: "Accelerator" }, affiliates: [{ name: "Gisele" }], purchase: { transaction: "HP_EXEMPLO", approved_date: 1798848000000, price: { value: 100, currency_value: "BRL" } } } };
  const r = await receberWebhook(new Request("http://localhost/webhook", { method: "POST", body: JSON.stringify(payload) }));
  expect(r.status).toBe(200);
  expect(db.rpc).toHaveBeenCalledWith("receber_venda_hotmart", expect.objectContaining({ p_venda: expect.objectContaining({ transacao: "HP_EXEMPLO", afiliado: "Gisele" }), p_evento_id: "exemplo" }));
  expect(db.from.mock.calls.map(([table]) => table)).toEqual(["hotmart_registos"]);
});
it("não confirma o evento quando falha a gravação, permitindo reenvio", async () => {
  db.rpc.mockResolvedValue({ error: { message: "falhou" } });
  const payload = { id: "estorno", version: "2.0.0", event: "PURCHASE_REFUNDED", creation_date: 1798848000000, data: { purchase: { transaction: "HP_EXEMPLO" } } };
  const r = await receberWebhook(new Request("http://localhost/webhook", { method: "POST", body: JSON.stringify(payload) }));
  expect(r.status).toBe(503);
  expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ resultado: "erro" }));
});
