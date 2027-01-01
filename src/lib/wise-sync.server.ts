import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { WISE_SPREADSHEET_ID, abaDoMes, extrairLinhasWise, reconciliarManuaisWise } from "./wise-sheets";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";

export interface ResultadoSincWise {
  mes: string;
  aba: string;
  encontradas: number;
  novas: number;
  atualizadas: number;
  semAba: boolean;
}

export async function sincronizarWiseDoMes(mes: string): Promise<ResultadoSincWise> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const sheetsKey = process.env["GOOGLE_SHEETS_API_KEY"];
  if (!lovableKey || !sheetsKey) {
    throw new Error("A ligação ao Google Sheets não está configurada no servidor.");
  }

  const aba = abaDoMes(mes);
  const range = `'${aba}'!A1:F1000`;
  // Usa values:batchGet na query string porque o nome da aba ("11/26") contém "/".
  const qs = new URLSearchParams({ ranges: range });
  const url = `${GATEWAY_URL}/spreadsheets/${WISE_SPREADSHEET_ID}/values:batchGet?${qs.toString()}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": sheetsKey,
    },
  });

  if (!res.ok) {
    const erro = await res.text();
    if (res.status === 400 && /Unable to parse range/i.test(erro)) {
      return { mes, aba, encontradas: 0, novas: 0, atualizadas: 0, semAba: true };
    }
    console.error(`[wise-sync] Falha Google Sheets [${res.status}]:`, erro);
    throw new Error(`Não foi possível ler a planilha Wise [${res.status}].`);
  }

  const corpo = (await res.json()) as { valueRanges?: { values?: string[][] }[] };
  const linhas = extrairLinhasWise(mes, aba, corpo.valueRanges?.[0]?.values ?? []);

  const existentesRes = await supabaseAdmin
    .from("wise")
    .select("id, origem_chave, data, recebimento, valor_eur, descricao")
    .eq("mes", mes)
    .limit(5000);
  if (existentesRes.error) throw new Error(existentesRes.error.message);

  const porChave = new Map(
    (existentesRes.data ?? [])
      .filter((r): r is typeof r & { origem_chave: string } => typeof r.origem_chave === "string")
      .map((r) => [r.origem_chave, r]),
  );

  const { novas, ligacoes } = reconciliarManuaisWise(linhas, existentesRes.data ?? []);
  // Converte a própria linha manual em sincronizada: nunca há duas linhas nem se
  // perdem vendedor, produto, meta, valor cheio, evento ou a descrição manual.
  for (const { id, linha } of ligacoes) {
    const ligacao = await supabaseAdmin.from("wise").update({
      origem_chave: linha.origem_chave,
      data: linha.data,
      recebimento: linha.recebimento,
      valor_eur: linha.valor_eur,
    }).eq("id", id).eq("mes", mes).is("origem_chave", null).select("id");
    if (ligacao.error) throw new Error(ligacao.error.message);
    if (ligacao.data?.length !== 1) throw new Error("O recebimento mudou durante a atualização. Atualiza novamente.");
  }
  if (novas.length > 0) {
    const ins = await supabaseAdmin.from("wise").insert(
      novas.map((l) => ({
        mes: l.mes,
        data: l.data,
        recebimento: l.recebimento,
        valor_eur: l.valor_eur,
        descricao: l.descricao,
        produto: l.produto,
        vendedor: l.vendedor,
        origem_chave: l.origem_chave,
      })),
    );
    if (ins.error) throw new Error(ins.error.message);
  }

  let atualizadas = ligacoes.length;
  for (const l of linhas) {
    const atual = porChave.get(l.origem_chave);
    if (!atual) continue;
    const mudou =
      atual.data !== l.data ||
      atual.recebimento !== l.recebimento ||
      Number(atual.valor_eur) !== l.valor_eur ||
      atual.descricao !== l.descricao;
    if (!mudou) continue;
    const upd = await supabaseAdmin
      .from("wise")
      .update({
        data: l.data,
        recebimento: l.recebimento,
        valor_eur: l.valor_eur,
        descricao: l.descricao,
      })
      .eq("id", atual.id);
    if (upd.error) throw new Error(upd.error.message);
    atualizadas += 1;
  }

  const agora = new Date().toISOString();
  const upMes = await supabaseAdmin
    .from("meses")
    .upsert({ id: mes, wise_sincronizado_em: agora }, { onConflict: "id" });
  if (upMes.error) throw new Error(upMes.error.message);

  return {
    mes,
    aba,
    encontradas: linhas.length,
    novas: novas.length,
    atualizadas,
    semAba: false,
  };
}