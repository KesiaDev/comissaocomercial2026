import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { converterWebhook } from "./hotmart";
import type { TablesInsert } from "@/integrations/supabase/types";

export async function registarHotmart(registo: TablesInsert<"hotmart_registos">) {
  const { error } = await supabaseAdmin.from("hotmart_registos").insert(registo);
  if (error) throw new Error("Não foi possível guardar o registo Hotmart.");
}
export async function receberWebhook(request: Request): Promise<Response> {
  let convertido;
  try { convertido = converterWebhook(await request.json()); }
  catch {
    await registarHotmart({ evento: "payload_invalido", resultado: "erro", detalhe: "Payload inválido: verificar formato 2.0.0, data, moeda e preço na Hotmart." });
    return Response.json({ ok: false, motivo: "Payload inválido" }, { status: 200 });
  }
  const { evento, resultado } = convertido;
  if (!resultado) {
    await registarHotmart({ evento_id: evento.id, evento: evento.event, resultado: "ignorado", detalhe: "Evento não usado no fecho." });
    return Response.json({ ok: true });
  }
  try {
    const { data, error } = await supabaseAdmin.rpc("receber_venda_hotmart", { p_venda: resultado.venda, p_evento_em: new Date(evento.creation_date).toISOString(), p_evento_id: evento.id });
    if (error) throw error;
    await registarHotmart({ evento_id: evento.id, evento: evento.event, transacao: resultado.venda.transacao, resultado: data ? "ok" : "ignorado", detalhe: data ? resultado.avisos.join(" ") : "Evento repetido ou anterior ao último recebido." });
    return Response.json({ ok: true });
  } catch {
    await registarHotmart({ evento_id: evento.id, evento: evento.event, transacao: resultado.venda.transacao, resultado: "erro", detalhe: "Falha ao guardar a venda; a Hotmart pode reenviar." });
    return Response.json({ ok: false }, { status: 503 });
  }
}
