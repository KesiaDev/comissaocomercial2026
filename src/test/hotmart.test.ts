// @vitest-environment node
import { describe, expect, it } from "vitest";
import { afiliadosDosParticipantes, converterWebhook, dataBrasilia, validarHottok } from "@/lib/hotmart";

const aprovado = {
  id: "evento-exemplo", creation_date: Date.parse("2027-01-01T01:00:00Z"), version: "2.0.0", event: "PURCHASE_APPROVED",
  data: { product: { name: "Programa Accelerator" }, buyer: { name: "Cliente Exemplo", email: "cliente@example.com" }, affiliates: [{ name: "Gisele" }], purchase: {
    transaction: "HP_EXEMPLO", approved_date: Date.parse("2027-01-01T01:00:00Z"), price: { value: 593, currency_value: "EUR" }, recurrency_number: 1,
    payment: { installments_number: 4 }, tracking: { source_sck: "joao" },
  } },
};
describe("Hotmart 2.0.0", () => {
  it("guarda afiliado, SCK, valor da parcela e data de Brasília", () => {
    const r = converterWebhook(aprovado).resultado!;
    expect(r.venda).toMatchObject({ transacao: "HP_EXEMPLO", afiliado: "Gisele", origem_checkout: "joao", preco_produto: 593, numero_parcelas: 4, recorrencia: 1, status: "Aprovado", data_venda: "2026-12-31T22:00:00", mes: "2026-12", moeda: "EUR" });
    expect(r.venda.taxa_cambio_real).toBeUndefined();
    expect(r.avisos.join(" ")).toContain("provisórios");
  });
  it("reembolso mantém a transação e sai dos estados comissionáveis", () => {
    const r = converterWebhook({ ...aprovado, event: "PURCHASE_REFUNDED" }).resultado!;
    expect(r.venda.status).toBe("Reembolsado"); expect(r.venda.transacao).toBe("HP_EXEMPLO");
  });
  it("chargeback não cria outra transação", () => {
    const r = converterWebhook({ ...aprovado, event: "PURCHASE_CHARGEBACK" }).resultado!;
    expect(r.venda.status).toBe("Chargeback"); expect(r.venda.transacao).toBe("HP_EXEMPLO");
  });
  it("cancelamentos e protestos são traduzidos e novos eventos são ignorados", () => {
    expect(converterWebhook({ ...aprovado, event: "PURCHASE_CANCELED" }).resultado?.venda.status).toBe("Cancelado");
    expect(converterWebhook({ ...aprovado, event: "PURCHASE_PROTEST" }).resultado?.venda.status).toBe("Protestado");
    expect(converterWebhook({ ...aprovado, event: "NOVO_EVENTO", data: {} }).resultado).toBeNull();
  });
  it("um estorno parcial não inventa dados que possam apagar os anteriores", () => {
    const r = converterWebhook({ ...aprovado, event: "PURCHASE_REFUNDED", data: { purchase: { transaction: "HP_EXEMPLO" } } }).resultado!;
    expect(r.venda).toEqual({ transacao: "HP_EXEMPLO", status: "Reembolsado" });
  });
  it("rejeita compra aprovada sem preço e versão incorreta", () => {
    expect(() => converterWebhook({ ...aprovado, data: { purchase: { transaction: "HP_EXEMPLO" } } })).toThrow();
    expect(() => converterWebhook({ ...aprovado, version: "1.0.0" })).toThrow();
  });
  it("aceita apenas o hottok correto, nunca um vazio", async () => {
    expect(await validarHottok("token-de-teste", "token-de-teste")).toBe(true);
    expect(await validarHottok("outro-token", "token-de-teste")).toBe(false);
    expect(await validarHottok(null, "token-de-teste")).toBe(false);
    expect(await validarHottok("token-de-teste", undefined)).toBe(false);
  });
  it("extrai apenas os participantes AFFILIATE da transação pedida", () => {
    const users = { items: [{ transaction: "HP_EXEMPLO", users: [{ role: "PRODUCER", user: { name: "Empresa" } }, { role: "AFFILIATE", user: { name: "Késia" } }] }, { transaction: "OUTRA", users: [{ role: "AFFILIATE", user: { name: "Gisele" } }] }] };
    expect(afiliadosDosParticipantes(users, "HP_EXEMPLO")).toBe("Késia");
    expect(afiliadosDosParticipantes({}, "HP_EXEMPLO")).toBeNull();
  });
  it("a viragem do mês usa Brasília e não UTC", () => {
    expect(dataBrasilia(Date.parse("2027-01-01T02:59:59Z"))).toBe("2026-12-31T23:59:59");
    expect(dataBrasilia(Date.parse("2027-01-01T03:00:00Z"))).toBe("2027-01-01T00:00:00");
  });
});
