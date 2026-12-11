import type { Moeda } from "./comissoes";

const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const dinheiro = (v: number, moeda: Moeda) => (moeda === "EUR" ? eur : brl).format(v);
export const percent = (v: number) =>
  `${(v * 100).toLocaleString("pt-PT", { maximumFractionDigits: 1 })}%`;

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export const MES_VALIDO = /^\d{4}-(0[1-9]|1[0-2])$/;

export function nomeMes(mes: string) {
  return `${MESES[Number(mes.slice(5, 7)) - 1] ?? ""} de ${mes.slice(0, 4)}`;
}
export function mesAtual() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function somarMes(mes: string, n: number) {
  const d = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
export function dataCurta(iso: string) {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

export const NOME_ESTADO: Record<string, string> = {
  rascunho: "Rascunho",
  em_revisao: "Em revisão",
  devolvido: "Devolvido",
  aprovado: "Aprovado",
};
