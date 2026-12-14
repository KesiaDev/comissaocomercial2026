import { describe, expect, it } from "vitest";

import { abaDoMes, extrairLinhasWise } from "@/lib/wise-sheets";

describe("planilha Wise recebimentos", () => {
  it("converte o mês AAAA-MM na aba MM/AA", () => {
    expect(abaDoMes("2026-11")).toBe("11/26");
    expect(abaDoMes("2026-01")).toBe("01/26");
  });

  it("extrai recebimentos reais, deteta produto/vendedor e ignora cabeçalho e totais", () => {
    const linhas = extrairLinhasWise("2026-11", "11/26", [
      ["DATA", "RECEBIMENTO", "VALOR EURO", "COTAÇÃO EURO", "VALOR REAL", "DESCRIÇÃO"],
      ["29/11/2026", "Joana Dias", "€300,00", "6,0646", "R$ 1.819,38", "ACC - taxa inicial - joana@x.pt"],
      ["23/11/2026", "PEPPY BUZZ LDA", "€2.400,00", "6,5076", "R$ 15.618,24", "MGT - comercial via Gisele - a@x.pt"],
      [],
      ["", "", "€2.700,00", "", "R$ 17.437,62"],
      ["", "", "", "ACC", "R$ 1.819,38"],
    ]);

    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toMatchObject({
      origem_chave: "sheets:11/26:r2",
      data: "2026-11-29",
      recebimento: "Joana Dias",
      valor_eur: 300,
      produto: "Taxa Inicial",
      vendedor: null,
    });
    expect(linhas[1]).toMatchObject({
      origem_chave: "sheets:11/26:r3",
      data: "2026-11-23",
      valor_eur: 2400,
      produto: "Mentoria",
      vendedor: "gisele",
    });
  });
});