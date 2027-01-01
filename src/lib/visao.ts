import { totalizar, type ResultadoMes, type Vendedor } from "./comissoes";

export type Papel = "admin" | "aprovador" | "vendedor" | "marketing" | "financeiro";

const ORDEM: readonly Papel[] = ["aprovador", "admin", "financeiro", "marketing", "vendedor"];

export function papelPrincipal(roles: readonly string[]): Papel | null {
  return ORDEM.find((p) => roles.includes(p)) ?? null;
}

/** O que cada perfil recebe do mês. Tudo o que não é para o perfil sai aqui, antes de chegar ao navegador. */
export function dadosDoPapel<I, G extends { vendedor: string }>(
  papel: Papel,
  meuVendedor: Vendedor | null,
  m: { info: I; giros: G[]; resultado: ResultadoMes; alertasEstorno?: { id: string; transacao: string; mes_original: string; estado: string }[] },
) {
  const { info, giros, resultado } = m;
  if (papel === "admin" || papel === "aprovador") return { mes: info, giros, ...resultado, alertasEstorno: m.alertasEstorno ?? [] };
  const vazio = { mes: info, giros: [] as G[], fechos: [], linhas: [], linhasWise: [], pendencias: [], alertasEstorno: [] as { id: string; transacao: string; mes_original: string; estado: string }[] };
  // Financeiro: só os totais a pagar por vendedor.
  if (papel === "financeiro") return { ...vazio, fechos: resultado.fechos };
  // Marketing: as vendas de todos, sem comissões, percentagens, splits nem contactos.
  if (papel === "marketing") {
    return {
      ...vazio,
      linhas: resultado.linhas.map((l) => ({
        ...l,
        email: "",
        taxa: 0,
        comissao: 0,
        descontoSplit: 0,
        splitPendente: false,
        correcao: null,
      })),
    };
  }
  // Vendedor: só o seu fecho, sem gestão, sem dados dos outros nem contactos dos clientes.
  return {
    ...vazio,
    giros: giros.filter((g) => g.vendedor === meuVendedor),
    fechos: resultado.fechos.filter((f) => f.vendedor === meuVendedor).map((f) => totalizar({ ...f, gestao: 0, fixo: 0 })),
    linhas: resultado.linhas
      .filter((l) => l.vendedor === meuVendedor && l.situacao !== "fora")
      .map((l) => ({ ...l, email: "", descontoSplit: 0, correcao: null })),
    linhasWise: resultado.linhasWise.filter((l) => l.vendedor === meuVendedor),
  };
}
