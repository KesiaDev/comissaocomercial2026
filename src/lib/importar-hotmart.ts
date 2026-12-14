import Papa from "papaparse";

import { normalizar } from "./comissoes";

export interface VendaImportada {
  transacao: string;
  mes: string;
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

type Campo = keyof Omit<VendaImportada, "mes">;

// A ordem importa: o primeiro padrão que servir fica com a coluna.
const PADROES: [Campo, (h: string) => boolean][] = [
  ["taxa_cambio_recebido", (h) => h.includes("cambio") && h.includes("recebido")],
  // O export tem também uma coluna "Taxa de Câmbio" simples, que não serve: só vale a "Real".
  ["taxa_cambio_real", (h) => h.includes("cambio") && h.includes("real")],
  ["transacao", (h) => h.includes("transacao") && !h.includes("data")],
  ["recorrencia", (h) => h.includes("recorrencia")],
  ["numero_parcelas", (h) => h.includes("parcela")],
  ["data_venda", (h) => h.includes("data") && (h.includes("venda") || h.includes("transacao"))],
  ["origem_checkout", (h) => h.includes("origem de checkout") || h === "sck"],
  ["afiliado", (h) => h.includes("afiliado") && !h.includes("codigo") && !h.includes("comissao")],
  ["preco_produto", (h) => h.includes("preco")],
  ["produto", (h) => h === "produto" || h === "nome do produto"],
  ["moeda", (h) => h === "moeda" || h.startsWith("moeda")],
  ["status", (h) => h.includes("status")],
  ["email", (h) => h.includes("email")],
  ["nome", (h) => h === "nome" || h.includes("comprador")],
];

export function numero(s: string | undefined): number {
  const t = (s ?? "").replace(/[^\d,.-]/g, "");
  if (!t) return NaN;
  return Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
}

export function dataIso(s: string | undefined): string | null {
  const t = (s ?? "").trim();
  const pt = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
  if (pt) {
    const p = (x: string | undefined) => (x ?? "0").padStart(2, "0");
    return `${pt[3]}-${p(pt[2])}-${p(pt[1])}T${p(pt[4])}:${p(pt[5])}:${p(pt[6])}`;
  }
  const iso = /^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}:\d{2}(?::\d{2})?))?/.exec(t);
  if (iso) return `${iso[1]}T${(iso[2] ?? "00:00").padEnd(8, ":00")}`;
  return null;
}

export function lerHotmartCsv(texto: string): { vendas: VendaImportada[]; erros: string[] } {
  const lido = Papa.parse<Record<string, string>>(texto.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: true,
  });
  const colunas = new Map<Campo, string>();
  for (const original of lido.meta.fields ?? []) {
    const h = normalizar(original);
    const achado = PADROES.find(([campo, serve]) => !colunas.has(campo) && serve(h));
    if (achado) colunas.set(achado[0], original);
  }
  const erros: string[] = [];
  for (const obrigatorio of ["transacao", "produto", "preco_produto", "data_venda", "status"] as const) {
    if (!colunas.has(obrigatorio)) erros.push(`Falta a coluna "${obrigatorio.replace("_", " ")}" no ficheiro`);
  }
  if (erros.length) return { vendas: [], erros };

  const vendas = new Map<string, VendaImportada>();
  lido.data.forEach((linha, i) => {
    const ler = (c: Campo) => (linha[colunas.get(c) ?? ""] ?? "").trim();
    const transacao = ler("transacao");
    if (!transacao) return;
    const data = dataIso(ler("data_venda"));
    const preco = numero(ler("preco_produto"));
    if (!data || Number.isNaN(preco)) {
      erros.push(`Linha ${i + 2}: data ou preço ilegível (${transacao})`);
      return;
    }
    const rec = numero(ler("recorrencia"));
    const parcelas = numero(ler("numero_parcelas"));
    const cambio = (c: Campo) => {
      const n = numero(ler(c));
      return Number.isNaN(n) || n <= 0 ? 1 : n;
    };
    vendas.set(transacao, {
      transacao,
      mes: data.slice(0, 7),
      produto: ler("produto"),
      afiliado: ler("afiliado"),
      moeda: ler("moeda").toUpperCase() || "BRL",
      preco_produto: preco,
      numero_parcelas: Number.isNaN(parcelas) || parcelas < 1 ? 1 : Math.round(parcelas),
      recorrencia: Number.isNaN(rec) ? null : Math.round(rec),
      data_venda: data,
      status: ler("status"),
      nome: ler("nome"),
      email: ler("email"),
      origem_checkout: ler("origem_checkout"),
      taxa_cambio_real: cambio("taxa_cambio_real"),
      taxa_cambio_recebido: cambio("taxa_cambio_recebido"),
    });
  });
  return { vendas: [...vendas.values()], erros };
}
