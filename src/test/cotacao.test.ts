// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ from: vi.fn(), upsert: vi.fn(), update: vi.fn(), single: vi.fn(), final: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
import { prepararMesECotacao } from "@/lib/cotacao.server";
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ date: "2026-12-31", rates: { BRL: 6.0522 } }))));
  db.upsert.mockReset().mockResolvedValue({ error: null }); db.update.mockReset();
  db.single.mockReset().mockResolvedValue({ data: { estado: "rascunho", cotacao_eur: null }, error: null });
  db.final.mockReset().mockResolvedValue({ data: [{ id: "2026-12" }], error: null });
  const chain: any = { select: vi.fn(), eq: vi.fn(), is: vi.fn(), single: db.single, upsert: db.upsert, update: db.update };
  chain.select.mockImplementation(() => db.update.mock.calls.length ? db.final() : chain);
  chain.eq.mockReturnValue(chain);chain.is.mockReturnValue(chain);db.update.mockReturnValue(chain);db.from.mockReturnValue(chain);
});
it("no dia 1 prepara janeiro e fecha dezembro pela cotação BCE de 31/12", async () => {
  expect(await prepararMesECotacao("2027-01")).toEqual({ preenchida: true });
  expect(db.upsert).toHaveBeenCalledWith([{ id: "2027-01" }, { id: "2026-12" }], { onConflict: "id", ignoreDuplicates: true });
  expect(fetch).toHaveBeenCalledWith("https://api.frankfurter.dev/v1/2026-12-31?base=EUR&symbols=BRL");
  expect(db.update).toHaveBeenCalledWith({ cotacao_eur: 6.0522 });
});
it("não substitui uma cotação manual", async () => {
  db.single.mockResolvedValue({ data: { estado: "rascunho", cotacao_eur: 6 }, error: null });
  expect(await prepararMesECotacao("2027-01")).toEqual({ preenchida: false });
  expect(fetch).not.toHaveBeenCalled();expect(db.update).not.toHaveBeenCalled();
});
it("não preenche cotação num mês já aprovado", async () => {
  db.single.mockResolvedValue({ data: { estado: "aprovado", cotacao_eur: null }, error: null });
  expect(await prepararMesECotacao("2027-01")).toEqual({ preenchida: false });expect(db.update).not.toHaveBeenCalled();
});
