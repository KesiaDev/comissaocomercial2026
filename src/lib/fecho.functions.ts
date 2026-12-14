import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { FATIAS, VENDEDORES, ehVendedor, totalizar, type Roda, type Vendedor } from "./comissoes";
import { carregarMes, criarConta, gravarGiro, mudarSenha } from "./fecho.server";
import { MES_VALIDO } from "./formato";
import { emailDoLogin, loginDoEmail } from "./login";

const entradaMes = z.object({ mes: z.string().regex(MES_VALIDO) });

export type Papel = "admin" | "aprovador" | "vendedor";

export const getFecho = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => entradaMes.parse(d))
  .handler(async ({ data, context }) => {
    const [roles, perfil] = await Promise.all([
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      context.supabase.from("profiles").select("nome, email, vendedor").eq("id", context.userId).maybeSingle(),
    ]);
    const lista = (roles.data ?? []).map((r) => r.role);
    const papel: Papel | null = lista.includes("aprovador")
      ? "aprovador"
      : lista.includes("admin")
        ? "admin"
        : lista.includes("vendedor")
          ? "vendedor"
          : null;
    const meuVendedor: Vendedor | null = ehVendedor(perfil.data?.vendedor) ? perfil.data.vendedor : null;
    const nome = perfil.data?.nome || loginDoEmail(perfil.data?.email ?? "");
    if (!papel) return { papel, nome, meuVendedor, dados: null };

    const { info, giros, resultado } = await carregarMes(data.mes);
    if (papel !== "vendedor") {
      return { papel, nome, meuVendedor, dados: { mes: info, giros, ...resultado } };
    }
    // Vendedor: só o seu fecho, sem gestão, sem dados dos outros nem contactos dos clientes.
    return {
      papel,
      nome,
      meuVendedor,
      dados: {
        mes: info,
        giros: giros.filter((g) => g.vendedor === meuVendedor),
        fechos: resultado.fechos
          .filter((f) => f.vendedor === meuVendedor)
          .map((f) => totalizar({ ...f, gestao: 0, fixo: 0 })),
        linhas: resultado.linhas
          .filter((l) => l.vendedor === meuVendedor && l.situacao !== "fora")
          .map((l) => ({ ...l, email: "", descontoSplit: 0, correcao: null })),
        linhasWise: resultado.linhasWise.filter((l) => l.vendedor === meuVendedor),
        pendencias: [],
      },
    };
  });

export const girarRoleta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => entradaMes.extend({ roda: z.enum(["X", "Y"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: perfil } = await context.supabase
      .from("profiles")
      .select("vendedor")
      .eq("id", context.userId)
      .maybeSingle();
    const vendedor = perfil?.vendedor;
    if (!ehVendedor(vendedor)) throw new Error("A tua conta não está ligada a um vendedor.");

    const { info, resultado } = await carregarMes(data.mes);
    if (info.estado !== "aprovado") throw new Error("A roleta só abre quando o mês for aprovado.");
    if (info.roleta_fora) throw new Error("A roleta deste mês foi feita fora da plataforma.");
    const fecho = resultado.fechos.find((f) => f.vendedor === vendedor);
    const roda: Roda = data.roda;
    const feitos = fecho?.girosFeitos[roda] ?? 0;
    if (!fecho || feitos >= fecho.girosGanhos[roda]) throw new Error("Não tens giros por fazer nesta roda.");

    // Sorteio no servidor: o navegador só recebe o resultado já gravado.
    const fatias = FATIAS[roda];
    const sorteio = new Uint32Array(1);
    crypto.getRandomValues(sorteio);
    const fatia = (sorteio[0] ?? 0) % fatias.length;
    const valor = fatias[fatia] ?? 0;
    await gravarGiro({ mes: data.mes, vendedor, roda, indice: feitos + 1, fatia, valor });
    return { fatia, valor };
  });

const senhaValida = z.string().min(8).max(72);

export const criarAcesso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        login: z.string().trim().min(2).max(60),
        senha: senhaValida,
        nome: z.string().trim().max(100),
        perfil: z.enum(["vendedor", "admin", "aprovador"]),
        vendedor: z.enum(VENDEDORES).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!admin) throw new Error("Só a administradora pode criar acessos.");
    const email = emailDoLogin(data.login);
    if (!z.string().email().safeParse(email).success) throw new Error("Login inválido: usa só letras e números.");
    // Gravado como a própria admin: as regras de acesso da base de dados aplicam-se.
    const { error } = await context.supabase.from("convites").upsert({
      email,
      nome: data.nome,
      perfil: data.perfil,
      vendedor: data.vendedor,
      criado_por: context.userId,
    });
    if (error) throw new Error(error.message);
    await criarConta(email, data.senha);
    return { login: loginDoEmail(email) };
  });

export const definirSenha = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), senha: senhaValida }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!admin) throw new Error("Só a administradora pode mudar senhas.");
    await mudarSenha(data.userId, data.senha);
    return { ok: true };
  });

export const buscarCotacao = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => entradaMes.parse(d))
  .handler(async ({ data, context }) => {
    const { data: staff } = await context.supabase.rpc("is_staff", { _user_id: context.userId });
    if (!staff) throw new Error("Sem acesso.");
    const ano = Number(data.mes.slice(0, 4));
    const m = Number(data.mes.slice(5, 7));
    const ultimo = new Date(Date.UTC(ano, m, 0)).toISOString().slice(0, 10);
    const hoje = new Date().toISOString().slice(0, 10);
    const dia = ultimo < hoje ? ultimo : "latest";
    const r = await fetch(`https://api.frankfurter.dev/v1/${dia}?base=EUR&symbols=BRL`);
    if (!r.ok) return { cotacao: null, data: null };
    const corpo = (await r.json()) as { date?: string; rates?: { BRL?: number } };
    return { cotacao: corpo.rates?.BRL ?? null, data: corpo.date ?? null };
  });

export const sincronizarWise = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => entradaMes.parse(d))
  .handler(async ({ data, context }) => {
    const { data: staff } = await context.supabase.rpc("is_staff", { _user_id: context.userId });
    if (!staff) throw new Error("Sem acesso.");
    const { sincronizarWiseDoMes } = await import("./wise-sync.server");
    return sincronizarWiseDoMes(data.mes);
  });
