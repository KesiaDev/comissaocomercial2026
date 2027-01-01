// Conversão das linhas da planilha Google Sheets "Wise recebimentos" para a tabela `wise`.
import { VENDEDORES_ATIVOS, normalizar, type Vendedor } from "./comissoes";

export const WISE_SPREADSHEET_ID = "1tpjc0UiXhmQKzZPP58hep9EqLCKfDXIl4gjRkB7qI5E";

export interface LinhaPlanilhaWise {
  origem_chave: string;
  mes: string;
  data: string;
  recebimento: string;
  valor_eur: number;
  descricao: string;
  produto: string;
  vendedor: Vendedor | null;
}

export interface RecebimentoExistenteWise {
  id: string;
  origem_chave: string | null;
  recebimento: string;
  valor_eur: number;
}

/** Liga uma entrada manual à planilha apenas quando pessoa e valor são inequívocos. */
export function reconciliarManuaisWise(
  linhas: readonly LinhaPlanilhaWise[],
  existentes: readonly RecebimentoExistenteWise[],
) {
  const identidade = (r: { recebimento: string; valor_eur: number }) =>
    `${normalizar(r.recebimento).replace(/\s+/g, " ")}:${Math.round(Number(r.valor_eur) * 100)}`;
  const chaves = new Set(existentes.map((r) => r.origem_chave).filter(Boolean));
  const novas = linhas.filter((l) => !chaves.has(l.origem_chave));
  const ligacoes: { id: string; linha: LinhaPlanilhaWise }[] = [];
  for (const linha of novas) {
    const chave = identidade(linha);
    const manuais = existentes.filter((r) => r.origem_chave === null && identidade(r) === chave);
    const naPlanilha = linhas.filter((r) => identidade(r) === chave);
    if (manuais.length !== 1 || naPlanilha.length !== 1) continue;
    const manual = manuais[0];
    if (manual) ligacoes.push({ id: manual.id, linha });
  }
  const ligadas = new Set(ligacoes.map((r) => r.linha.origem_chave));
  return { ligacoes, novas: novas.filter((l) => !ligadas.has(l.origem_chave)) };
}

/** Converte "2026-11" no nome da aba da planilha: "11/26". */
export function abaDoMes(mes: string): string {
  return `${mes.slice(5, 7)}/${mes.slice(2, 4)}`;
}

function parseDataPT(texto: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = Number(m[3]);
  if (dia < 1 || dia > 31 || mes < 1 || mes > 12 || ano < 2020) return null;
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function parseEuro(texto: string): number {
  const limpo = texto.replace(/[€\sR$]/g, "").trim();
  if (!limpo) return 0;
  // Formato europeu/BR: "2.400,00" ou "300,00"
  const normal = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  const n = Number(normal);
  return Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;
}

function extrairProduto(descricao: string): string {
  const d = normalizar(descricao);
  if (d.includes("renova")) return "Renovação";
  if (d.includes("taxa inicial") || /\btaxa\b/.test(d)) return "Taxa Inicial";
  if (d.includes("accelerator") || /\bacc\b/.test(d)) return "Accelerator";
  if (/master\s*(and|&|e)\s*scale/.test(d) || /\bmas\b/.test(d)) return "Master and Scale";
  if (d.includes("mentoria") || /\bmgt\b/.test(d)) return "Mentoria";
  if (d.includes("redes sociais") || /\bfg?rs\b/.test(d)) return "Formação Redes Sociais";
  if (d.includes("estrategista")) return "Estrategista";
  const parte = descricao.split("-")[0]?.trim() ?? "";
  return parte.slice(0, 80);
}

function detetarVendedor(descricao: string): Vendedor | null {
  const d = normalizar(descricao);
  for (const v of VENDEDORES_ATIVOS) {
    if (new RegExp(`\\b${v}\\b`).test(d)) return v;
  }
  return null;
}

export function extrairLinhasWise(
  mes: string,
  aba: string,
  valores: readonly (readonly string[])[],
): LinhaPlanilhaWise[] {
  const resultado: LinhaPlanilhaWise[] = [];
  for (let i = 0; i < valores.length; i++) {
    const linha = valores[i];
    if (!linha) continue;
    const data = parseDataPT(linha[0] ?? "");
    const recebimento = (linha[1] ?? "").trim();
    const valorEur = parseEuro(linha[2] ?? "");
    const descricao = (linha[5] ?? "").trim();
    if (!data || !recebimento || valorEur <= 0) continue;
    resultado.push({
      origem_chave: `sheets:${aba}:r${i + 1}`,
      mes,
      data,
      recebimento,
      valor_eur: valorEur,
      descricao,
      produto: extrairProduto(descricao),
      vendedor: detetarVendedor(descricao),
    });
  }
  return resultado;
}