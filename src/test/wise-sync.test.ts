// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), insert: vi.fn(), upsert: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
import { sincronizarWiseDoMes } from "@/lib/wise-sync.server";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

it("sincronizar a planilha converte a manual, conserva as marcações e usa a data confirmada", async () => {
  vi.stubEnv("LOVABLE_API_KEY", "credencial-de-teste");
  vi.stubEnv("GOOGLE_SHEETS_API_KEY", "credencial-de-teste");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ valueRanges: [{ values: [
    ["22/12/2026", "BRUNO FERNANDES LUIZ", "2600", "", "", "ACC - confirmado pela Aline"],
  ] }] }))));
  const manual = { id: "manual-bruno", origem_chave: null, data: "2026-12-26", recebimento: "Bruno Fernandes Luiz", valor_eur: 2600, descricao: "Taxa Inicial HP1073928736" };
  const query = { select: vi.fn(), eq: vi.fn(), limit: vi.fn().mockResolvedValue({ data: [manual], error: null }) };
  query.select.mockReturnValue(query); query.eq.mockReturnValue(query);
  const write = { eq: vi.fn(), is: vi.fn(), select: vi.fn().mockResolvedValue({ data: [{ id: manual.id }], error: null }) };
  write.eq.mockReturnValue(write); write.is.mockReturnValue(write);
  db.update.mockReturnValue(write);
  db.upsert.mockResolvedValue({ error: null });
  db.from.mockImplementation((table: string) => {
    if (table === "wise") return { ...query, update: db.update, insert: db.insert };
    if (table === "meses") return { upsert: db.upsert };
    throw new Error("A sincronização não pode escrever noutra tabela.");
  });
  const resultado = await sincronizarWiseDoMes("2026-12");
  expect(resultado).toMatchObject({ novas: 0, atualizadas: 1 });
  expect(db.insert).not.toHaveBeenCalled();
  expect(db.update).toHaveBeenCalledExactlyOnceWith({
    origem_chave: "sheets:12/26:r1", data: "2026-12-22", recebimento: "BRUNO FERNANDES LUIZ", valor_eur: 2600,
  });
  expect(write.eq).toHaveBeenCalledWith("id", "manual-bruno");
  expect(write.eq).toHaveBeenCalledWith("mes", "2026-12");
  expect(write.is).toHaveBeenCalledWith("origem_chave", null);
});