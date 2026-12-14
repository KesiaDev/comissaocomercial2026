import { describe, expect, it } from "vitest";

import { calcularMes, semanasDoMes, type EntradaMes, type Venda, type Wise } from "@/lib/comissoes";

const venda = (p: Partial<Venda>): Venda => ({
  transacao: "T" + Math.random(),
  produto: "Mentoria",
  afiliado: "",
  moeda: "BRL",
  preco_produto: 1000,
  numero_parcelas: 1,
  recorrencia: null,
  data_venda: "2026-11-05T10:00:00",
  status: "Aprovado",
  nome: "Cliente",
  email: "c@x.pt",
  origem_checkout: "",
  taxa_cambio_real: 1,
  taxa_cambio_recebido: 1,
  ...p,
});
const wise = (p: Partial<Wise>): Wise => ({
  id: "w" + Math.random(),
  data: "2026-11-05",
  recebimento: "Cliente",
  valor_eur: 1000,
  descricao: "",
  vendedor: "rita",
  produto: "Mentoria",
  conta_meta: false,
  valor_cheio: null,
  evento: false,
  ...p,
});
const mes = (p: Partial<EntradaMes>): EntradaMes => ({
  mes: "2026-11",
  cotacao: 6,
  vendas: [],
  wise: [],
  correcoes: [],
  acertos: [],
  giros: [],
  ...p,
});
const fecho = (e: EntradaMes, v: string) => calcularMes(e).fechos.find((f) => f.vendedor === v)!;

describe("regras de comissão", () => {
  it("Hotmart: valor × % × 0,935, pelo link (sck)", () => {
    const f = fecho(mes({ vendas: [venda({ origem_checkout: "ig_gisele_bio" })] }), "gisele");
    expect(f.comissaoHotmart).toBe(154.28); // 1000 × 16,5% × 0,935
  });

  it("valor em reais = preço × câmbio real × câmbio recebido", () => {
    const r = calcularMes(
      mes({
        vendas: [
          venda({ origem_checkout: "pamela", moeda: "EUR", preco_produto: 100, taxa_cambio_real: 6, taxa_cambio_recebido: 0.5 }),
        ],
      }),
    );
    expect(r.linhas[0]?.valorBRL).toBe(300);
    expect(r.linhas[0]?.comissao).toBe(28.05); // 300 × 10% × 0,935
  });

  it("percentagens por vendedor e produto", () => {
    const taxa = (sck: string, produto: string) =>
      calcularMes(mes({ vendas: [venda({ origem_checkout: sck, produto })] })).linhas[0]?.taxa;
    expect(taxa("rita", "Renovação Mentoria")).toBe(0.05);
    expect(taxa("joão", "Accelerator")).toBe(0.1);
    expect(taxa("gisele", "Master and Scale")).toBe(0.1);
    expect(taxa("rita", "Estrategista")).toBe(0.165);
    expect(taxa("pamela", "Taxa Inicial")).toBe(0.06);
    expect(taxa("pamela", "Master and Scale")).toBe(0.1);
    expect(taxa("pamela", "Mentoria")).toBe(0.1);
    expect(taxa("kesia", "Renovação")).toBe(0.06);
    expect(taxa("kesia", "Accelerator")).toBe(0.11);
    expect(taxa("kesia", "Formação Redes Sociais")).toBe(0.175);
  });

  it("sem sck vale a afiliada, e a Hotmart paga o split: entra no total mas não no que a empresa paga", () => {
    const f = fecho(mes({ vendas: [venda({ afiliado: "Gisele Souza" })] }), "gisele");
    expect(f.pagoHotmart).toBe(154.28);
    expect(f.comissaoHotmart).toBe(0);
    expect(f.aPagar).toBe(0);
    expect(f.total).toBe(154.28);
  });

  it("link de um vendedor com outra afiliada: comissão do dono do link e pendência de split", () => {
    const v = venda({ transacao: "A1", origem_checkout: "rita", afiliado: "Késia", moeda: "EUR", preco_produto: 1000, taxa_cambio_real: 6 });
    const r = calcularMes(mes({ vendas: [v] }));
    expect(r.fechos.find((f) => f.vendedor === "rita")?.comissaoHotmart).toBe(154.28);
    expect(r.pendencias.map((p) => p.tipo)).toContain("split");
    const com = calcularMes(
      mes({ vendas: [v], correcoes: [{ transacao: "A1", vendedor: null, retirar_do_fecho: false, motivo: "", descontar_split: true, evento: false }] }),
    );
    expect(com.pendencias).toHaveLength(0);
    // 6000 reais × 16,5% × 0,935
    expect(com.fechos.find((f) => f.vendedor === "kesia")?.descontoSplit).toBe(925.65);
  });

  it("Nadal ou Luana: sem comissão para ninguém", () => {
    const r = calcularMes(mes({ vendas: [venda({ origem_checkout: "rita", afiliado: "Luana Nadal" })] }));
    expect(r.linhas[0]?.situacao).toBe("sem_comissao");
    expect(r.fechos.every((f) => f.comissaoHotmart === 0 && f.pagoHotmart === 0)).toBe(true);
  });

  it("vendas de evento e Wise de evento: sem comissão", () => {
    const r = calcularMes(
      mes({
        vendas: [venda({ transacao: "E1", origem_checkout: "rita" })],
        correcoes: [{ transacao: "E1", vendedor: null, retirar_do_fecho: false, motivo: "", descontar_split: null, evento: true }],
        wise: [wise({ evento: true })],
      }),
    );
    expect(r.fechos.find((f) => f.vendedor === "rita")?.aPagar).toBe(0);
  });

  it("Wise: valor × %, sem 0,935; em reais usa a cotação do mês", () => {
    expect(fecho(mes({ wise: [wise({})] }), "rita").comissaoWise).toBe(165);
    expect(fecho(mes({ wise: [wise({ vendedor: "gisele" })] }), "gisele").comissaoWise).toBe(990);
  });

  it("Rita e João recebem em euros sobre o valor em euros", () => {
    const f = fecho(
      mes({ vendas: [venda({ origem_checkout: "joao", moeda: "EUR", preco_produto: 500, taxa_cambio_real: 6.2 })] }),
      "joao",
    );
    expect(f.moeda).toBe("EUR");
    expect(f.comissaoHotmart).toBe(77.14); // 500 × 16,5% × 0,935
  });

  it("Késia: 1% de gestão sobre as vendas dos outros (sem renovações, com Wise) e fixo de R$ 3.100", () => {
    const f = fecho(
      mes({
        vendas: [
          venda({ origem_checkout: "gisele" }),
          venda({ origem_checkout: "gisele", produto: "Renovação" }),
          venda({ origem_checkout: "kesia" }),
          venda({ origem_checkout: "rita", moeda: "EUR", preco_produto: 200, taxa_cambio_recebido: 6.5 }),
        ],
        wise: [wise({ valor_eur: 100 })],
      }),
      "kesia",
    );
    expect(f.fixo).toBe(3100);
    expect(f.gestao).toBe(28); // (1000 + 200 € × 6 + 100 € × 6) × 1%: valor cheio, euros pela cotação do mês
  });

  it("acertos manuais somam ao que a empresa paga", () => {
    const f = fecho(mes({ acertos: [{ vendedor: "rita", valor: 50 }, { vendedor: "rita", valor: -20 }] }), "rita");
    expect(f.aPagar).toBe(30);
  });

  it("vendas não aprovadas ficam fora do fecho", () => {
    const f = fecho(mes({ vendas: [venda({ origem_checkout: "rita", status: "Reembolsado" })] }), "rita");
    expect(f.total).toBe(0);
  });

  it("Pamela (ex-vendedora): fica fora dos meses sem movimento, mas mantém o histórico quando tem venda", () => {
    const vazio = calcularMes(mes({ mes: "2026-12" }));
    expect(vazio.fechos.map((f) => f.vendedor)).not.toContain("pamela");
    const comVenda = calcularMes(mes({ mes: "2026-11", vendas: [venda({ origem_checkout: "pamela" })] }));
    expect(comVenda.fechos.find((f) => f.vendedor === "pamela")?.nVendas).toBe(1);
  });
});

describe("bónus de meta", () => {
  it("semanas de quarta a terça; S1 do dia 1 à primeira terça", () => {
    expect(semanasDoMes("2026-11")).toEqual([
      { n: 1, inicio: 1, fim: 3 },
      { n: 2, inicio: 4, fim: 10 },
      { n: 3, inicio: 11, fim: 17 },
      { n: 4, inicio: 18, fim: 24 },
      { n: 5, inicio: 25, fim: 30 },
    ]);
    expect(semanasDoMes("2026-12")[0]).toEqual({ n: 1, inicio: 1, fim: 1 });
  });

  it("semana €1.200 = €30 e €2.100 = €60; mês €4.800 = €30 e €8.400 = €60", () => {
    const eur = (dia: string, preco: number, extra: Partial<Venda> = {}) =>
      venda({ origem_checkout: "rita", moeda: "EUR", preco_produto: preco, data_venda: `2026-11-${dia}T09:00:00`, ...extra });
    const f = fecho(
      mes({
        vendas: [
          eur("04", 1200),
          eur("11", 2100),
          eur("18", 1199),
          eur("25", 1500),
          eur("25", 5000, { produto: "Renovação" }),
          eur("26", 5000, { recorrencia: 2 }),
        ],
      }),
      "rita",
    );
    expect(f.semanas.map((s) => s.bonus)).toEqual([0, 30, 60, 0, 30]);
    expect(f.metaMes).toEqual({ total: 5999, bonus: 30 });
    expect(f.bonusEUR).toBe(150);
  });

  it("Wise só conta para a meta se estiver marcado; bónus em reais usa a cotação", () => {
    const f = fecho(mes({ wise: [wise({ vendedor: "gisele", valor_eur: 1200, conta_meta: true }), wise({ vendedor: "gisele", valor_eur: 5000 })] }), "gisele");
    expect(f.metaMes.total).toBe(1200);
    expect(f.bonus).toBe(180); // €30 × 6
  });
});

describe("roleta", () => {
  it("1 giro por 1.ª venda com valor cheio ≥ €200: roda X abaixo de €1.000, roda Y a partir daí; Taxa Inicial não dá giro", () => {
    const eur = (produto: string, preco: number, extra: Partial<Venda> = {}) =>
      venda({ origem_checkout: "joao", moeda: "EUR", produto, preco_produto: preco, ...extra });
    const f = fecho(
      mes({
        vendas: [
          eur("Accelerator", 199),
          eur("Accelerator", 200),
          eur("Mentoria", 1000),
          eur("Taxa Inicial", 500),
          eur("Programa Accelerator - Taxa Inicial", 300),
          eur("Renovação", 2000),
          eur("Mentoria", 3000, { recorrencia: 3 }),
        ],
      }),
      "joao",
    );
    expect(f.girosGanhos).toEqual({ X: 1, Y: 1 });
  });

  it("prémios da roleta somam ao fecho", () => {
    const f = fecho(mes({ giros: [{ vendedor: "gisele", roda: "Y", valor: 50 }] }), "gisele");
    expect(f.roleta).toBe(300);
    expect(f.aPagar).toBe(300);
  });
});
