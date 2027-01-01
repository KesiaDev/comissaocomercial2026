import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { afiliadosDosParticipantes, compraSchema, converterCompra, ESTADOS_HOTMART } from "./hotmart";
import { registarHotmart } from "./hotmart.server";

const BASE = "https://developers.hotmart.com/payments/api/v1/sales";
async function lerResposta(r: Response): Promise<unknown> {
  if (!r.ok) {
    // Nunca registar respostas OAuth: podem conter credenciais.
    throw new Error(`A Hotmart recusou a consulta (${r.status}). Confirma as credenciais e as permissões.`);
  }
  return r.json();
}
async function tokenHotmart(): Promise<string> {
  const id = process.env["HOTMART_CLIENT_ID"], secret = process.env["HOTMART_CLIENT_SECRET"], basic = process.env["HOTMART_BASIC"];
  if (!id || !secret || !basic) throw new Error("A ligação Hotmart ainda não está configurada. Faltam as credenciais de produção.");
  const qs = new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret });
  const r = await fetch(`https://api-sec-vlc.hotmart.com/security/oauth/token?${qs}`, { method: "POST", headers: { Authorization: basic.startsWith("Basic ") ? basic : `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" } });
  return z.object({ access_token: z.string().min(1) }).parse(await lerResposta(r)).access_token;
}
export async function sincronizarHotmartDoMes(mes: string) {
  const token = await tokenHotmart();
  const headers = { Authorization: `Bearer ${token}` };
  const inicio = new Date(`${mes}-01T00:00:00-03:00`).getTime();
  const fim = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 1, 3)).getTime() - 1;
  const cursor = await supabaseAdmin.from("hotmart_sync").select("*").eq("mes", mes).maybeSingle();
  if (cursor.error) throw new Error("Não foi possível retomar a sincronização.");
  const indice = cursor.data?.indice_estado ?? 0;
  const estado = ESTADOS_HOTMART[indice] ?? "APPROVED";
  const qs = new URLSearchParams({ start_date: String(inicio), end_date: String(fim), transaction_status: estado, max_results: "20", ...(cursor.data?.pagina ? { page_token: cursor.data.pagina } : {}) });
  const iniciadoEm = new Date().toISOString();
  const resposta = await lerResposta(await fetch(`${BASE}/history?${qs}`, { headers }));
  const pagina = z.object({ items: z.array(compraSchema), page_info: z.object({ next_page_token: z.string().optional() }).optional() }).parse(resposta);
  const vendas = [];
  let estimadas = 0;
  // Lotes pequenos e retomáveis; quatro consultas simultâneas, sem partilhar estado entre pedidos.
  for (let i = 0; i < pagina.items.length; i += 4) {
    const lote = await Promise.all(pagina.items.slice(i, i + 4).map(async (compra) => {
      const convertido = converterCompra(compra, compra.purchase.status ?? estado);
      if (convertido.avisos.length) estimadas++;
      const users = await lerResposta(await fetch(`${BASE}/users?${new URLSearchParams({ transaction: compra.purchase.transaction, max_results: "100" })}`, { headers }));
      const afiliado = afiliadosDosParticipantes(users, compra.purchase.transaction);
      if (afiliado) convertido.venda.afiliado = afiliado;
      // Sem confirmação fiável, omitir: nunca limpar um afiliado do webhook/CSV.
      return { ...convertido.venda };
    }));
    vendas.push(...lote);
  }
  let gravadas = 0;
  if (vendas.length) {
    const r = await supabaseAdmin.rpc("receber_lote_hotmart", { p_vendas: vendas, p_evento_em: iniciadoEm });
    if (r.error) throw new Error("Não foi possível guardar as vendas Hotmart; o lote será retomado.");
    gravadas = r.data;
  }
  const proxima = pagina.page_info?.next_page_token;
  const terminouCiclo = !proxima && indice === ESTADOS_HOTMART.length - 1;
  const ponto = await supabaseAdmin.from("hotmart_sync").upsert({ mes, indice_estado: proxima ? indice : (indice + 1) % ESTADOS_HOTMART.length, pagina: proxima ?? null, updated_at: new Date().toISOString() });
  if (ponto.error) throw new Error("Não foi possível guardar a continuação da sincronização.");
  const atualizadoEm = new Date().toISOString();
  const r = await supabaseAdmin.from("meses").upsert({ id: mes, hotmart_sincronizado_em: atualizadoEm, hotmart_quantidade: gravadas }, { onConflict: "id" });
  if (r.error) throw new Error("Não foi possível guardar a hora da sincronização.");
  await registarHotmart({ evento: "sincronizacao", resultado: "ok", detalhe: `${mes}: ${gravadas} vendas guardadas; estado ${estado}; ${estimadas} com campos por confirmar. ${terminouCiclo ? "Ciclo terminado." : "Continua no próximo lote."}` });
  return { mes, gravadas, encontradas: pagina.items.length, atualizadoEm, terminouCiclo };
}
