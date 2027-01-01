import { describe, expect, it } from "vitest";

import { calcularMes } from "@/lib/comissoes";
import { dadosDoPapel, papelPrincipal } from "@/lib/visao";

const venda = (transacao: string, origem: string) => ({
  transacao,
  mes: "2026-12",
  produto: "Programa Accelerator",
  afiliado: "",
  moeda: "EUR",
  preco_produto: 1000,
  numero_parcelas: 1,
  recorrencia: 1,
  data_venda: "2026-12-02T10:00:00",
  status: "Aprovado",
  nome: "Cliente",
  email: "cliente@exemplo.pt",
  origem_checkout: origem,
  taxa_cambio_real: 6,
  taxa_cambio_recebido: 1,
});
const resultado = calcularMes({
  mes: "2026-12",
  cotacao: 6,
  vendas: [venda("T1", "gisele"), venda("T2", "rita")],
  wise: [],
  correcoes: [],
  acertos: [],
  giros: [],
});
const mes = { info: { id: "2026-12" }, giros: [{ vendedor: "gisele" }], resultado };

describe("o que cada perfil vê", () => {
  it("marketing vê as vendas de todos os vendedores, sem comissões nem contactos", () => {
    const d = dadosDoPapel("marketing", null, mes);
    expect(d.linhas.map((l) => l.vendedor)).toEqual(["gisele", "rita"]);
    expect(resultado.linhas.every((l) => l.comissao > 0)).toBe(true);
    expect(d.linhas.every((l) => l.comissao === 0 && l.taxa === 0 && l.email === "")).toBe(true);
    expect(d.fechos).toEqual([]);
    expect(d.linhasWise).toEqual([]);
    expect(d.giros).toEqual([]);
  });

  it("financeiro vê os totais a pagar de todos, sem a lista de vendas", () => {
    const d = dadosDoPapel("financeiro", null, mes);
    expect(d.fechos).toEqual(resultado.fechos);
    expect(d.fechos.length).toBeGreaterThan(1);
    expect(d.linhas).toEqual([]);
    expect(d.pendencias).toEqual([]);
  });

  it("vendedor continua a ver só o que é seu", () => {
    const d = dadosDoPapel("vendedor", "gisele", mes);
    expect(d.linhas.map((l) => l.transacao)).toEqual(["T1"]);
    expect(d.fechos.map((f) => f.vendedor)).toEqual(["gisele"]);
  });

  it("perfil de gestão prevalece sobre os outros", () => {
    expect(papelPrincipal(["marketing", "admin"])).toBe("admin");
    expect(papelPrincipal(["financeiro"])).toBe("financeiro");
    expect(papelPrincipal([])).toBeNull();
  });
});

it("avisos de estornos são privados da equipa de gestão", () => {
  const comEstorno = { ...mes, alertasEstorno: [{ id: "E1", transacao: "T2", mes_original: "2026-11", estado: "Reembolsado" }] };
  expect(dadosDoPapel("admin", "gisele", comEstorno).alertasEstorno).toHaveLength(1);
  expect(dadosDoPapel("vendedor", "gisele", comEstorno).alertasEstorno).toEqual([]);
  expect(dadosDoPapel("marketing", null, comEstorno).alertasEstorno).toEqual([]);
  expect(dadosDoPapel("financeiro", null, comEstorno).alertasEstorno).toEqual([]);
});
