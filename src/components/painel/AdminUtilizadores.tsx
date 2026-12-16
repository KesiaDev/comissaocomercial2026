import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { ehVendedor } from "@/lib/comissoes";
import { criarAcesso, definirSenha, type Papel } from "@/lib/fecho.functions";
import { loginDoEmail } from "@/lib/login";

import { EscolherVendedor, gravar } from "./comum";

const NOME_PERFIL: Record<Papel, string> = { vendedor: "Vendedor", admin: "Admin", aprovador: "Aprovador", marketing: "Marketing (vê vendas, avisa)", financeiro: "Financeiro (vê pagamentos)" };
const PERFIS = Object.keys(NOME_PERFIL) as Papel[];

export function AdminUtilizadores({ podeGerir }: { podeGerir: boolean }) {
  const qc = useQueryClient();
  const recarregar = () => void qc.invalidateQueries({ queryKey: ["utilizadores"] });
  const lista = useQuery({
    queryKey: ["utilizadores"],
    queryFn: async () => {
      const [perfis, roles, convites, eu] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at"),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("convites").select("*").order("created_at"),
        supabase.auth.getUser(),
      ]);
      return { perfis: perfis.data ?? [], roles: roles.data ?? [], convites: convites.data ?? [], eu: eu.data.user?.id };
    },
  });
  const [f, setF] = useState<{ nome: string; login: string; senha: string; perfil: Papel; vendedor: string }>({ nome: "", login: "", senha: "", perfil: "vendedor", vendedor: "gisele" });
  const criar = useServerFn(criarAcesso);
  const novo = useMutation({
    mutationFn: () => criar({ data: { nome: f.nome, login: f.login, senha: f.senha, perfil: f.perfil, vendedor: ehVendedor(f.vendedor) ? f.vendedor : null } }),
    onSuccess: (r) => {
      toast.success(`Acesso criado. Login: ${r.login}`);
      setF({ ...f, nome: "", login: "", senha: "" });
      recarregar();
    },
    onError: (e) => toast.error(e.message),
  });
  const [troca, setTroca] = useState<{ id: string; senha: string } | null>(null);
  const definir = useServerFn(definirSenha);
  const novaSenha = useMutation({
    mutationFn: (t: { id: string; senha: string }) => definir({ data: { userId: t.id, senha: t.senha } }),
    onSuccess: () => {
      toast.success("Senha nova guardada.");
      setTroca(null);
    },
    onError: (e) => toast.error(e.message),
  });

  async function mudarPerfil(userId: string, perfil: string) {
    const apagado = await gravar(supabase.from("user_roles").delete().eq("user_id", userId));
    if (!apagado) return;
    if (perfil && !(await gravar(supabase.from("user_roles").insert({ user_id: userId, role: perfil as Papel }), "Perfil atualizado."))) return;
    if (!perfil) toast.success("Acesso removido.");
    recarregar();
  }

  const d = lista.data;
  const emails = new Set(d?.perfis.map((p) => p.email));
  const pendentes = d?.convites.filter((c) => !emails.has(c.email)) ?? [];

  return (
    <div className="space-y-6">
      {podeGerir && (
        <form
          className="cartao grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            novo.mutate();
          }}
        >
          <h3 className="text-lg font-bold sm:col-span-2 lg:col-span-6">Criar acesso</h3>
          <div><Label htmlFor="u-nome">Nome</Label><Input id="u-nome" required value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div><Label htmlFor="u-login">Login</Label><Input id="u-login" required autoCapitalize="none" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} /></div>
          <div><Label htmlFor="u-senha">Senha (mín. 8)</Label><Input id="u-senha" required minLength={8} value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} /></div>
          <div>
            <Label htmlFor="u-perfil">Perfil</Label>
            <select id="u-perfil" className="campo" value={f.perfil} onChange={(e) => {
              const perfil = e.target.value as Papel;
              setF({ ...f, perfil, vendedor: perfil === "marketing" || perfil === "financeiro" ? "" : f.vendedor });
            }}>
              {PERFIS.map((p) => <option key={p} value={p}>{NOME_PERFIL[p]}</option>)}
            </select>
          </div>
          <div><Label htmlFor="u-vend">É o vendedor</Label><EscolherVendedor id="u-vend" rotulo="É o vendedor" valor={f.vendedor} onChange={(v) => setF({ ...f, vendedor: v })} vazio="Não vende" /></div>
          <div className="flex items-end"><Button type="submit" disabled={novo.isPending} className="w-full">Criar</Button></div>
        </form>
      )}

      <section className="cartao overflow-x-auto p-0">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>{["Nome", "Login", "Perfil", "Vendedor", "Senha"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y">
            {d?.perfis.map((p) => {
              const perfil = d.roles.find((r) => r.user_id === p.id)?.role ?? "";
              const editavel = podeGerir && p.id !== d.eu;
              return (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-medium">{p.nome || "—"}{p.id === d.eu && <span className="text-muted-foreground"> (tu)</span>}</td>
                  <td className="px-4 py-2.5">{loginDoEmail(p.email)}</td>
                  <td className="px-4 py-2.5">
                    {editavel ? (
                      <select aria-label={`Perfil de ${p.email}`} className="campo" value={perfil} onChange={(e) => void mudarPerfil(p.id, e.target.value)}>
                        <option value="">Sem acesso</option>
                        {PERFIS.map((x) => <option key={x} value={x}>{NOME_PERFIL[x]}</option>)}
                      </select>
                    ) : perfil ? NOME_PERFIL[perfil] : "Sem acesso"}
                  </td>
                  <td className="px-4 py-2.5">
                    {podeGerir ? (
                      <EscolherVendedor rotulo={`Vendedor de ${p.email}`} valor={p.vendedor ?? ""} vazio="Não vende" onChange={async (v) => {
                        if (await gravar(supabase.from("profiles").update({ vendedor: v || null }).eq("id", p.id), "Vendedor atualizado.")) recarregar();
                      }} />
                    ) : (p.vendedor ?? "—")}
                  </td>
                  <td className="px-4 py-2.5">
                    {podeGerir && (troca?.id === p.id ? (
                      <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); novaSenha.mutate(troca); }}>
                        <Input aria-label={`Senha nova de ${loginDoEmail(p.email)}`} required minLength={8} autoFocus className="h-9 w-36" value={troca.senha} onChange={(e) => setTroca({ id: p.id, senha: e.target.value })} />
                        <Button type="submit" size="sm" disabled={novaSenha.isPending}>Guardar</Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setTroca(null)}>Cancelar</Button>
                      </form>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => setTroca({ id: p.id, senha: "" })}>Nova senha</Button>
                    ))}
                  </td>
                </tr>
              );
            })}
            {pendentes.map((c) => (
              <tr key={c.email} className="text-muted-foreground">
                <td className="px-4 py-2.5">{c.nome || "—"}</td>
                <td className="px-4 py-2.5">{loginDoEmail(c.email)}</td>
                <td className="px-4 py-2.5">{NOME_PERFIL[c.perfil]} · sem conta criada</td>
                <td className="px-4 py-2.5">
                  {podeGerir && (
                    <Button variant="ghost" size="sm" onClick={async () => { if (await gravar(supabase.from("convites").delete().eq("email", c.email), "Removido.")) recarregar(); }}>
                      Remover
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
