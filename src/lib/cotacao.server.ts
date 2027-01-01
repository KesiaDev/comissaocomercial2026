import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { somarMes } from "./formato";
export async function lerCotacaoDoMes(mes: string) {
  const ultimo = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const hoje = new Date().toISOString().slice(0, 10);
  const r = await fetch(`https://api.frankfurter.dev/v1/${ultimo < hoje ? ultimo : "latest"}?base=EUR&symbols=BRL`);
  if (!r.ok) return { cotacao: null, data: null };
  const corpo = await r.json() as { date?: string; rates?: { BRL?: number } };
  return { cotacao: corpo.rates?.BRL ?? null, data: corpo.date ?? null };
}
export async function prepararMesECotacao(mesNovo: string) {
  const mesFechado = somarMes(mesNovo, -1);
  const novo = await supabaseAdmin.from("meses").upsert([{ id: mesNovo }, { id: mesFechado }], { onConflict: "id", ignoreDuplicates: true });
  if (novo.error) throw new Error("Não foi possível preparar o mês.");
  const linha = await supabaseAdmin.from("meses").select("estado,cotacao_eur").eq("id", mesFechado).single();
  if (linha.error) throw new Error("Não foi possível ler o mês.");
  if (linha.data.estado !== "rascunho" || linha.data.cotacao_eur !== null) return { preenchida: false };
  const cotacao = await lerCotacaoDoMes(mesFechado);
  if (!cotacao.cotacao) throw new Error("Cotação BCE indisponível.");
  const r = await supabaseAdmin.from("meses").update({ cotacao_eur: cotacao.cotacao }).eq("id", mesFechado).eq("estado", "rascunho").is("cotacao_eur", null).select("id");
  if (r.error) throw new Error("Não foi possível guardar a cotação.");
  return { preenchida: r.data.length > 0 };
}
