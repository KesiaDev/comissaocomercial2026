import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { calcularMes, type EntradaMes, type ResultadoMes, type Venda } from "./comissoes";

export interface MesInfo {
  id: string;
  estado: string;
  cotacao_eur: number | null;
  roleta_fora: boolean;
  wise_sincronizado_em: string | null;
  hotmart_sincronizado_em: string | null;
  hotmart_quantidade: number;
  publicado_em: string | null;
}
export interface GiroFeito {
  id: string;
  vendedor: string;
  roda: string;
  indice: number;
  fatia: number;
  valor: number;
  created_at: string;
}

function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error || r.data == null) throw new Error(r.error?.message ?? "Sem dados");
  return r.data;
}

export async function carregarMes(
  mes: string,
): Promise<{ info: MesInfo; giros: GiroFeito[]; resultado: ResultadoMes; alertasEstorno: { id: string; transacao: string; mes_original: string; estado: string }[] }> {
  const vendas: Venda[] = [];
  for (let de = 0; ; de += 1000) {
    const pagina = ok(
      await supabaseAdmin
        .from("vendas")
        .select("*")
        .eq("mes", mes)
        .order("data_venda")
        .order("transacao")
        .range(de, de + 999),
    );
    vendas.push(...pagina);
    if (pagina.length < 1000) break;
  }
  const [wise, correcoes, acertos, giros, linhaMes] = await Promise.all([
    supabaseAdmin.from("wise").select("*").eq("mes", mes).order("data").limit(5000),
    supabaseAdmin.from("correcoes").select("*").eq("mes", mes).limit(5000),
    supabaseAdmin.from("acertos").select("vendedor, valor").eq("mes", mes).limit(5000),
    supabaseAdmin.from("giros").select("*").eq("mes", mes).order("created_at").limit(5000),
    supabaseAdmin.from("meses").select("*").eq("id", mes).maybeSingle(),
  ]);
  if (linhaMes.error) throw new Error(linhaMes.error.message);
  const info: MesInfo = {
    id: mes,
    estado: linhaMes.data?.estado ?? "rascunho",
    cotacao_eur: linhaMes.data?.cotacao_eur ?? null,
    roleta_fora: linhaMes.data?.roleta_fora ?? false,
    wise_sincronizado_em: linhaMes.data?.wise_sincronizado_em ?? null,
    hotmart_sincronizado_em: linhaMes.data?.hotmart_sincronizado_em ?? null,
    hotmart_quantidade: linhaMes.data?.hotmart_quantidade ?? 0,
    publicado_em: linhaMes.data?.publicado_em ?? null,
  };
  const girosFeitos = ok(giros);
  const entrada: EntradaMes = {
    mes,
    cotacao: info.cotacao_eur,
    vendas,
    wise: ok(wise),
    correcoes: ok(correcoes),
    acertos: ok(acertos),
    giros: girosFeitos,
  };
  const estornos = ok(await supabaseAdmin.from("hotmart_estornos").select("id,transacao,mes_original,estado").eq("mes", mes).eq("resolvido", false).order("created_at").limit(1000));
  return { info, giros: girosFeitos, resultado: calcularMes(entrada), alertasEstorno: estornos };
}

export async function gravarGiro(g: {
  mes: string;
  vendedor: string;
  roda: string;
  indice: number;
  fatia: number;
  valor: number;
}) {
  const { error } = await supabaseAdmin.from("giros").insert(g);
  if (error) throw new Error("Este giro já foi feito. Atualiza a página.");
}

/** Cria a conta já ativa; o perfil vem da linha em `convites` (trigger handle_new_user). */
export async function criarConta(email: string, senha: string) {
  const { error } = await supabaseAdmin.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (!error) return;
  console.error("[criar conta]", error.message);
  throw new Error(/already|registered|exists/i.test(error.message) ? "Já existe uma pessoa com este login." : "Não foi possível criar o acesso. Tenta uma senha mais forte.");
}

export async function mudarSenha(userId: string, senha: string) {
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: senha });
  if (!error) return;
  console.error("[mudar senha]", error.message);
  throw new Error("Não foi possível mudar a senha. Tenta uma senha mais forte.");
}
