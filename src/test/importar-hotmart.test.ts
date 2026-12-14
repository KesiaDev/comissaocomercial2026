import { describe, expect, it } from "vitest";

import { lerHotmartCsv } from "@/lib/importar-hotmart";

describe("importar ficheiro da Hotmart", () => {
  it("lê as colunas do export, números com vírgula e datas dd/mm/aaaa", () => {
    const csv = [
      "Produto;Afiliado;Transação;Moeda;Preço do produto;Taxa de Câmbio;Número da parcela;Recorrência;Data de venda;Status;Nome;Email;Origem de checkout;Taxa de câmbio real;Taxa de câmbio do valor recebido",
      "Mentoria;Késia;HP123;EUR;1.497,50;0,83;12;1;05/12/2026 14:30:10;Aprovado;Ana;ana@x.pt;ig_rita;6,21;0,98",
    ].join("\n");
    const { vendas, erros } = lerHotmartCsv(csv);
    expect(erros).toEqual([]);
    expect(vendas).toEqual([
      {
        transacao: "HP123",
        mes: "2026-12",
        produto: "Mentoria",
        afiliado: "Késia",
        moeda: "EUR",
        preco_produto: 1497.5,
        numero_parcelas: 12,
        recorrencia: 1,
        data_venda: "2026-12-05T14:30:10",
        status: "Aprovado",
        nome: "Ana",
        email: "ana@x.pt",
        origem_checkout: "ig_rita",
        taxa_cambio_real: 6.21,
        taxa_cambio_recebido: 0.98,
      },
    ]);
  });

  it("avisa quando falta uma coluna obrigatória", () => {
    expect(lerHotmartCsv("Produto;Status\nX;Aprovado").erros.length).toBeGreaterThan(0);
  });
});
