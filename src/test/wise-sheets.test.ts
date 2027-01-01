import { describe, expect, it } from "vitest";

import { abaDoMes, extrairLinhasWise, reconciliarManuaisWise } from "@/lib/wise-sheets";

describe("planilha Wise recebimentos", () => {
  const linha = extrairLinhasWise("2026-12", "12/26", [
    ["26/12/2026", "André Filipe da Silva Gonçalves", "2600", "", "", "ACC"],
  ])[0]!;

  it("liga a mesma pessoa e €2600 à manual, sem inserir uma segunda linha", () => {
    const resultado = reconciliarManuaisWise([linha], [{
      id: "manual", origem_chave: null, recebimento: " ANDRE FILIPE DA SILVA GONCALVES ", valor_eur: 2600,
    }]);
    expect(resultado.ligacoes).toEqual([{ id: "manual", linha }]);
    expect(resultado.novas).toEqual([]);
  });

  it("não liga pessoas ou valores diferentes", () => {
    const resultado = reconciliarManuaisWise([linha], [
      { id: "outro-valor", origem_chave: null, recebimento: linha.recebimento, valor_eur: 600 },
      { id: "outra-pessoa", origem_chave: null, recebimento: "Bruno Fernandes Luiz", valor_eur: 2600 },
    ]);
    expect(resultado.ligacoes).toEqual([]);
    expect(resultado.novas).toEqual([linha]);
  });

  it("uma linha já ligada não volta a ser inserida ou reconciliada", () => {
    const resultado = reconciliarManuaisWise([linha], [{
      id: "ligada", origem_chave: linha.origem_chave, recebimento: linha.recebimento, valor_eur: 2600,
    }]);
    expect(resultado).toEqual({ ligacoes: [], novas: [] });
  });

  it("não escolhe ao acaso entre recebimentos iguais", () => {
    const manual = { id: "manual", origem_chave: null, recebimento: linha.recebimento, valor_eur: 2600 };
    expect(reconciliarManuaisWise([linha], [manual, { ...manual, id: "outro" }]).ligacoes).toEqual([]);
    expect(reconciliarManuaisWise([linha, { ...linha, origem_chave: "sheets:12/26:r2" }], [manual]).ligacoes).toEqual([]);
  });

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