// Regras de comissão da LL Mídia. Módulo puro: usado no servidor e nos testes.

export const VENDEDORES = ["gisele", "pamela", "rita", "joao", "kesia"] as const;
export const VENDEDORES_ATIVOS = ["gisele", "rita", "joao", "kesia"] as const;
export type Vendedor = (typeof VENDEDORES)[number];
export type Moeda = "EUR" | "BRL";
export type Roda = "X" | "Y";

export const NOME_VENDEDOR: Record<Vendedor, string> = {
  gisele: "Gisele",
  pamela: "Pamela",
  rita: "Rita",
  joao: "João",
  kesia: "Késia",
};
export const MOEDA_VENDEDOR: Record<Vendedor, Moeda> = {
  gisele: "BRL",
  pamela: "BRL",
  rita: "EUR",
  joao: "EUR",
  kesia: "BRL",
};

export const FATOR_HOTMART = 0.935;
export const FIXO_KESIA = 3100;
export const GESTAO_KESIA = 0.01;
export const FATIAS: Record<Roda, readonly number[]> = {
  X: [1, 10, 5, 2, 1, 1, 5, 2],
  Y: [20, 50, 5, 20, 5, 5, 5, 5, 10, 10],
};
export const META_SEMANA = [
  { alvo: 2100, bonus: 60 },
  { alvo: 1200, bonus: 30 },
] as const;
export const META_MES = [
  { alvo: 8400, bonus: 60 },
  { alvo: 4800, bonus: 30 },
] as const;

export type Categoria =
  | "renovacao"
  | "accelerator"
  | "taxa"
  | "mas"
  | "mentoria"
  | "frs"
  | "estrategista"
  | "outros";

export const NOME_CATEGORIA: Record<Categoria, string> = {
  renovacao: "Renovação",
  accelerator: "Accelerator",
  taxa: "Taxa Inicial",
  mas: "Master and Scale",
  mentoria: "Mentoria",
  frs: "Formação Redes Sociais",
  estrategista: "Estrategista",
  outros: "Outros",
};

type Grupo = "renov" | "acc" | "mas" | "top";
const TAXAS: Record<Vendedor, Record<Grupo, number>> = {
  gisele: { renov: 0.05, acc: 0.1, mas: 0.1, top: 0.165 },
  rita: { renov: 0.05, acc: 0.1, mas: 0.1, top: 0.165 },
  joao: { renov: 0.05, acc: 0.1, mas: 0.1, top: 0.165 },
  pamela: { renov: 0.05, acc: 0.06, mas: 0.1, top: 0.1 },
  kesia: { renov: 0.06, acc: 0.11, mas: 0.11, top: 0.175 },
};
const TAXA_SPLIT: Record<Grupo, number> = { renov: 0.06, acc: 0.1, mas: 0.1, top: 0.165 };

const CATEGORIAS_META: readonly Categoria[] = [
  "accelerator",
  "taxa",
  "mentoria",
  "frs",
  "mas",
  "estrategista",
];
const CATEGORIAS_ROLETA: readonly Categoria[] = [
  "accelerator",
  "mentoria",
  "frs",
  "mas",
  "estrategista",
];
const ESTADOS_VALIDOS = ["aprovado", "completo", "approved", "complete", "completed"];

export function normalizar(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function ehVendedor(s: string | null | undefined): s is Vendedor {
  return (VENDEDORES as readonly string[]).includes(s ?? "");
}

export function ehVendedorAtivo(v: Vendedor): boolean {
  return (VENDEDORES_ATIVOS as readonly string[]).includes(v);
}

export function categoriaDoProduto(produto: string | null | undefined): Categoria {
  const p = normalizar(produto);
  if (p.includes("renova")) return "renovacao";
  // "Programa Accelerator - Taxa Inicial" é Taxa Inicial: tem de ser visto antes de Accelerator.
  if (p.includes("taxa")) return "taxa";
  if (p.includes("accelerator") || /\bacc\b/.test(p)) return "accelerator";
  if (/master\s*(and|&|e)\s*scale/.test(p)) return "mas";
  if (p.includes("mentoria")) return "mentoria";
  if (p.includes("redes sociais") || /\bfg?rs\b/.test(p)) return "frs";
  if (p.includes("estrategista")) return "estrategista";
  if (/\bmas\b/.test(p)) return "mas";
  return "outros";
}

function grupo(c: Categoria): Grupo {
  if (c === "renovacao") return "renov";
  if (c === "accelerator" || c === "taxa") return "acc";
  if (c === "mas") return "mas";
  return "top";
}

export function taxaComissao(v: Vendedor, c: Categoria): number {
  return TAXAS[v][grupo(c)];
}

export interface Semana {
  n: number;
  inicio: number;
  fim: number;
}

/** Semanas de quarta a terça; S1 vai do dia 1 até à primeira terça. */
export function semanasDoMes(mes: string): Semana[] {
  const ano = Number(mes.slice(0, 4));
  const m = Number(mes.slice(5, 7));
  const ultimo = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  const diaSemana = new Date(Date.UTC(ano, m - 1, 1)).getUTCDay();
  let fim = 1 + ((2 - diaSemana + 7) % 7);
  let inicio = 1;
  const semanas: Semana[] = [];
  while (inicio <= ultimo) {
    semanas.push({ n: semanas.length + 1, inicio, fim: Math.min(fim, ultimo) });
    inicio = fim + 1;
    fim += 7;
  }
  return semanas;
}

function bonusPorEscaloes(total: number, escaloes: readonly { alvo: number; bonus: number }[]) {
  for (const e of escaloes) if (total >= e.alvo) return e.bonus;
  return 0;
}

export interface Venda {
  transacao: string;
  produto: string;
  afiliado: string;
  moeda: string;
  preco_produto: number;
  numero_parcelas: number;
  recorrencia: number | null;
  data_venda: string;
  status: string;
  nome: string;
  email: string;
  origem_checkout: string;
  taxa_cambio_real: number;
  taxa_cambio_recebido: number;
}
export interface Wise {
  id: string;
  data: string;
  recebimento: string;
  valor_eur: number;
  descricao: string;
  vendedor: string | null;
  produto: string;
  conta_meta: boolean;
  valor_cheio: number | null;
  evento: boolean;
}
export interface Correcao {
  transacao: string;
  vendedor: string | null;
  retirar_do_fecho: boolean;
  motivo: string;
  descontar_split: boolean | null;
  evento: boolean;
}
export interface Acerto {
  vendedor: string;
  valor: number;
}
export interface Giro {
  vendedor: string;
  roda: string;
  valor: number;
}
export interface EntradaMes {
  mes: string;
  cotacao: number | null;
  vendas: Venda[];
  wise: Wise[];
  correcoes: Correcao[];
  acertos: Acerto[];
  giros: Giro[];
}

export type Situacao = "empresa" | "hotmart" | "sem_comissao" | "sem_vendedor" | "fora";

export interface LinhaVenda {
  transacao: string;
  data: string;
  produto: string;
  cliente: string;
  email: string;
  afiliado: string;
  sck: string;
  status: string;
  recorrencia: number | null;
  categoria: Categoria;
  vendedor: Vendedor | null;
  afiliada: Vendedor | null;
  situacao: Situacao;
  motivo: string;
  valorBRL: number;
  valorEUR: number;
  taxa: number;
  comissao: number;
  moeda: Moeda;
  contaMeta: boolean;
  roda: Roda | null;
  splitPendente: boolean;
  descontoSplit: number;
  corrigida: boolean;
  correcao: {
    vendedor: Vendedor | null;
    retirar: boolean;
    motivo: string;
    evento: boolean;
    split: boolean | null;
  } | null;
}
export interface LinhaWise {
  id: string;
  data: string;
  recebimento: string;
  descricao: string;
  produto: string;
  categoria: Categoria;
  vendedor: Vendedor | null;
  situacao: Situacao;
  valorEUR: number;
  valorCheio: number | null;
  taxa: number;
  comissao: number;
  moeda: Moeda;
  contaMeta: boolean;
  evento: boolean;
  roda: Roda | null;
}
export interface Pendencia {
  tipo: "sem_vendedor" | "split" | "wise_sem_vendedor" | "cotacao";
  ref: string;
  texto: string;
}
export interface SemanaMeta extends Semana {
  total: number;
  bonus: number;
}
export interface Fecho {
  vendedor: Vendedor;
  moeda: Moeda;
  nVendas: number;
  comissaoHotmart: number;
  comissaoWise: number;
  pagoHotmart: number;
  semanas: SemanaMeta[];
  metaMes: { total: number; bonus: number };
  bonusEUR: number;
  bonus: number;
  girosGanhos: Record<Roda, number>;
  girosFeitos: Record<Roda, number>;
  roletaEUR: number;
  roleta: number;
  acertos: number;
  descontoSplit: number;
  gestao: number;
  fixo: number;
  aPagar: number;
  total: number;
}
export interface ResultadoMes {
  linhas: LinhaVenda[];
  linhasWise: LinhaWise[];
  fechos: Fecho[];
  pendencias: Pendencia[];
}

export const arred = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function donoDoLink(texto: string): Vendedor | null {
  for (const v of VENDEDORES) if (texto.includes(v)) return v;
  return null;
}

/** Soma o que a empresa paga; usado também quando se retira a gestão a um fecho. */
export function totalizar(f: Fecho): Fecho {
  const aPagar =
    f.comissaoHotmart +
    f.comissaoWise +
    f.bonus +
    f.roleta +
    f.acertos -
    f.descontoSplit +
    f.gestao +
    f.fixo;
  return { ...f, aPagar: arred(aPagar), total: arred(aPagar + f.pagoHotmart) };
}

export function calcularMes(e: EntradaMes): ResultadoMes {
  const cotacao = e.cotacao && e.cotacao > 0 ? e.cotacao : 0;
  const emMoeda = (eur: number, v: Vendedor) => (MOEDA_VENDEDOR[v] === "EUR" ? eur : eur * cotacao);
  const correcoes = new Map(e.correcoes.map((c) => [c.transacao, c]));
  const pendencias: Pendencia[] = [];
  let precisaCotacao = false;

  const acc = new Map(
    VENDEDORES.map((v) => [
      v,
      {
        nVendas: 0,
        comissaoHotmart: 0,
        comissaoWise: 0,
        pagoHotmart: 0,
        descontoSplit: 0,
        meta: [] as { dia: number; valor: number }[],
        giros: { X: 0, Y: 0 } as Record<Roda, number>,
        baseGestao: 0,
      },
    ]),
  );
  const de = (v: Vendedor) => acc.get(v)!;

  const linhas: LinhaVenda[] = e.vendas.map((v) => {
    const c = correcoes.get(v.transacao);
    const sck = normalizar(v.origem_checkout);
    const afi = normalizar(v.afiliado);
    const categoria = categoriaDoProduto(v.produto);
    const valorBRL = v.preco_produto * (v.taxa_cambio_real || 1) * (v.taxa_cambio_recebido || 1);
    const emEuros = normalizar(v.moeda) === "eur";
    const valorEUR = emEuros ? v.preco_produto : cotacao ? valorBRL / cotacao : 0;
    const afiliada: Vendedor | null = afi.includes("gisele")
      ? "gisele"
      : afi.includes("kesia")
        ? "kesia"
        : null;
    const vendedor: Vendedor | null = ehVendedor(c?.vendedor)
      ? c.vendedor
      : (donoDoLink(sck) ?? afiliada);

    const linha: LinhaVenda = {
      transacao: v.transacao,
      data: v.data_venda,
      produto: v.produto,
      cliente: v.nome,
      email: v.email,
      afiliado: v.afiliado,
      sck: v.origem_checkout,
      status: v.status,
      recorrencia: v.recorrencia,
      categoria,
      vendedor,
      afiliada,
      situacao: "empresa",
      motivo: "",
      valorBRL: arred(valorBRL),
      valorEUR: arred(valorEUR),
      taxa: 0,
      comissao: 0,
      moeda: vendedor ? MOEDA_VENDEDOR[vendedor] : "BRL",
      contaMeta: false,
      roda: null,
      splitPendente: false,
      descontoSplit: 0,
      corrigida: Boolean(c),
      correcao: c
        ? {
            vendedor: ehVendedor(c.vendedor) ? c.vendedor : null,
            retirar: c.retirar_do_fecho,
            motivo: c.motivo,
            evento: c.evento,
            split: c.descontar_split,
          }
        : null,
    };

    if (!ESTADOS_VALIDOS.includes(normalizar(v.status))) {
      return { ...linha, situacao: "fora", motivo: `Estado: ${v.status || "sem estado"}` };
    }
    if (c?.retirar_do_fecho) {
      return { ...linha, situacao: "fora", motivo: c.motivo || "Retirada do fecho" };
    }
    if (/nadal|luana/.test(sck) || /nadal|luana/.test(afi)) {
      return { ...linha, situacao: "sem_comissao", motivo: "Nadal ou Luana envolvidos" };
    }
    if (c?.evento) {
      return { ...linha, situacao: "sem_comissao", motivo: "Venda fechada em evento" };
    }
    if (!vendedor) {
      pendencias.push({
        tipo: "sem_vendedor",
        ref: v.transacao,
        texto: `${v.nome || v.transacao} · ${v.produto}: sem vendedor atribuído`,
      });
      return { ...linha, situacao: "sem_vendedor", motivo: "Sem link nem afiliada" };
    }

    const a = de(vendedor);
    const taxa = taxaComissao(vendedor, categoria);
    const base = MOEDA_VENDEDOR[vendedor] === "EUR" ? valorEUR : valorBRL;
    if (!emEuros) precisaCotacao = true;
    const comissao = base * taxa * FATOR_HOTMART;
    const pagaHotmart = afiliada === vendedor;
    a.nVendas += 1;
    if (pagaHotmart) a.pagoHotmart += comissao;
    else a.comissaoHotmart += comissao;

    let descontoSplit = 0;
    let splitPendente = false;
    if (afiliada && afiliada !== vendedor) {
      if (c?.descontar_split == null) {
        splitPendente = true;
        pendencias.push({
          tipo: "split",
          ref: v.transacao,
          texto: `${v.nome || v.transacao} · ${v.produto}: link de ${NOME_VENDEDOR[vendedor]}, afiliada ${NOME_VENDEDOR[afiliada]}. Descontar o split da afiliada?`,
        });
      } else if (c.descontar_split) {
        descontoSplit = valorBRL * TAXA_SPLIT[grupo(categoria)] * FATOR_HOTMART;
        de(afiliada).descontoSplit += descontoSplit;
      }
    }

    // Gestão da Késia: 1% sobre o valor cheio da venda (sem o fator Hotmart). Para quem
    // recebe em euros, vale o valor em euros convertido pela cotação do mês, como no Master.
    if (categoria !== "renovacao" && vendedor !== "kesia") {
      de("kesia").baseGestao += MOEDA_VENDEDOR[vendedor] === "EUR" ? valorEUR * cotacao : valorBRL;
    }

    const primeira = v.recorrencia == null || v.recorrencia <= 1;
    const contaMeta = primeira && CATEGORIAS_META.includes(categoria);
    if (contaMeta) a.meta.push({ dia: Number(v.data_venda.slice(8, 10)), valor: valorEUR });

    let roda: Roda | null = null;
    if (primeira && CATEGORIAS_ROLETA.includes(categoria)) {
      const parcelada = v.recorrencia != null && v.recorrencia >= 1 && v.numero_parcelas > 1;
      const cheio = valorEUR * (parcelada ? v.numero_parcelas : 1);
      if (cheio >= 200) {
        roda = cheio >= 1000 ? "Y" : "X";
        a.giros[roda] += 1;
      }
    }

    return {
      ...linha,
      situacao: pagaHotmart ? "hotmart" : "empresa",
      taxa,
      comissao: arred(comissao),
      contaMeta,
      roda,
      splitPendente,
      descontoSplit: arred(descontoSplit),
    };
  });

  const linhasWise: LinhaWise[] = e.wise.map((w) => {
    const categoria = categoriaDoProduto(w.produto);
    const vendedor = ehVendedor(w.vendedor) ? w.vendedor : null;
    const linha: LinhaWise = {
      id: w.id,
      data: w.data,
      recebimento: w.recebimento,
      descricao: w.descricao,
      produto: w.produto,
      categoria,
      vendedor,
      situacao: "empresa",
      valorEUR: w.valor_eur,
      valorCheio: w.valor_cheio,
      taxa: 0,
      comissao: 0,
      moeda: vendedor ? MOEDA_VENDEDOR[vendedor] : "EUR",
      contaMeta: false,
      evento: w.evento,
      roda: null,
    };
    if (w.evento) return { ...linha, situacao: "sem_comissao" };
    if (!vendedor) {
      pendencias.push({
        tipo: "wise_sem_vendedor",
        ref: w.id,
        texto: `Wise ${w.recebimento || w.descricao || w.data}: sem vendedor atribuído`,
      });
      return { ...linha, situacao: "sem_vendedor" };
    }
    const a = de(vendedor);
    const taxa = taxaComissao(vendedor, categoria);
    const comissao = emMoeda(w.valor_eur * taxa, vendedor);
    if (MOEDA_VENDEDOR[vendedor] === "BRL") precisaCotacao = true;
    a.comissaoWise += comissao;
    a.nVendas += 1;
    if (categoria !== "renovacao" && vendedor !== "kesia") {
      de("kesia").baseGestao += w.valor_eur * cotacao;
      precisaCotacao = true;
    }
    if (w.conta_meta) a.meta.push({ dia: Number(w.data.slice(8, 10)), valor: w.valor_eur });
    let roda: Roda | null = null;
    const cheio = w.valor_cheio ?? w.valor_eur;
    if (w.conta_meta && CATEGORIAS_ROLETA.includes(categoria) && cheio >= 200) {
      roda = cheio >= 1000 ? "Y" : "X";
      a.giros[roda] += 1;
    }
    return { ...linha, taxa, comissao: arred(comissao), contaMeta: w.conta_meta, roda };
  });

  const semanasBase = semanasDoMes(e.mes);
  const fechos = VENDEDORES.map((v): Fecho => {
    const a = de(v);
    const semanas = semanasBase.map((s) => {
      const total = a.meta
        .filter((x) => x.dia >= s.inicio && x.dia <= s.fim)
        .reduce((t, x) => t + x.valor, 0);
      return { ...s, total: arred(total), bonus: bonusPorEscaloes(total, META_SEMANA) };
    });
    const totalMes = a.meta.reduce((t, x) => t + x.valor, 0);
    const metaMes = { total: arred(totalMes), bonus: bonusPorEscaloes(totalMes, META_MES) };
    const bonusEUR = semanas.reduce((t, s) => t + s.bonus, 0) + metaMes.bonus;
    const feitos = e.giros.filter((g) => g.vendedor === v);
    const roletaEUR = feitos.reduce((t, g) => t + g.valor, 0);
    if (MOEDA_VENDEDOR[v] === "BRL" && (bonusEUR > 0 || roletaEUR > 0)) precisaCotacao = true;
    const acertos = e.acertos.filter((x) => x.vendedor === v).reduce((t, x) => t + x.valor, 0);
    return totalizar({
      vendedor: v,
      moeda: MOEDA_VENDEDOR[v],
      nVendas: a.nVendas,
      comissaoHotmart: arred(a.comissaoHotmart),
      comissaoWise: arred(a.comissaoWise),
      pagoHotmart: arred(a.pagoHotmart),
      semanas,
      metaMes,
      bonusEUR,
      bonus: arred(emMoeda(bonusEUR, v)),
      girosGanhos: a.giros,
      girosFeitos: {
        X: feitos.filter((g) => g.roda === "X").length,
        Y: feitos.filter((g) => g.roda === "Y").length,
      },
      roletaEUR,
      roleta: arred(emMoeda(roletaEUR, v)),
      acertos: arred(acertos),
      descontoSplit: arred(a.descontoSplit),
      gestao: v === "kesia" ? arred(a.baseGestao * GESTAO_KESIA) : 0,
      fixo: v === "kesia" ? FIXO_KESIA : 0,
      aPagar: 0,
      total: 0,
    });
  }).filter(
    (f) =>
      ehVendedorAtivo(f.vendedor) ||
      f.nVendas > 0 ||
      f.acertos !== 0 ||
      f.girosFeitos.X + f.girosFeitos.Y > 0 ||
      f.descontoSplit !== 0,
  );

  if (precisaCotacao && !cotacao) {
    pendencias.unshift({ tipo: "cotacao", ref: e.mes, texto: "Falta a cotação do euro deste mês" });
  }
  return { linhas, linhasWise, fechos, pendencias };
}
