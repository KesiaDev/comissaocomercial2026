import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { ehVendedor } from "@/lib/comissoes";
import { convidarUtilizador, type Papel } from "@/lib/fecho.functions";

import { EscolherVendedor, gravar } from "./comum";

const NOME_PERFIL: Record<Papel, string> = { vendedor: "Vendedor", admin: "Admin", aprovador: "Aprovador" };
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
  const [f, setF] = useState<{ nome: string; email: string; perfil: Papel; vendedor: string }>({ nome: "", email: "", perfil: "vendedor", vendedor: "gisele" });
  const convidar = useServerFn(convidarUtilizador);
  const convite = useMutation({
    mutationFn: () => convidar({ data: { nome: f.nome, email: f.email, perfil: f.perfil, vendedor: ehVendedor(f.vendedor) ? f.vendedor : null } }),
    onSuccess: (r) => {
      toast.success(r.enviado ? "Convite enviado por e-mail." : "Convite registado. A pessoa já pode entrar em «Primeiro acesso» com este e-mail.");
      setF({ ...f, nome: "", email: "" });
      recarregar();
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
          className="cartao grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            convite.mutate();
          }}
        >
          <h3 className="text-lg font-bold sm:col-span-2 lg:col-span-5">Convidar pessoa</h3>
          <div><Label htmlFor="u-nome">Nome</Label><Input id="u-nome" required value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div><Label htmlFor="u-email">E-mail</Label><Input id="u-email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div>
            <Label htmlFor="u-perfil">Perfil</Label>
            <select id="u-perfil" className="campo" value={f.perfil} onChange={(e) => setF({ ...f, perfil: e.target.value as Papel })}>
              {PERFIS.map((p) => <option key={p} value={p}>{NOME_PERFIL[p]}</option>)}
            </select>
          </div>
          <div><Label htmlFor="u-vend">É o vendedor</Label><EscolherVendedor id="u-vend" rotulo="É o vendedor" valor={f.vendedor} onChange={(v) => setF({ ...f, vendedor: v })} vazio="Não vende" /></div>
          <div className="flex items-end"><Button type="submit" disabled={convite.isPending} className="w-full">Convidar</Button></div>
        </form>
      )}

      <section className="cartao overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>{["Nome", "E-mail", "Perfil", "Vendedor"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y">
            {d?.perfis.map((p) => {
              const perfil = d.roles.find((r) => r.user_id === p.id)?.role ?? "";
              const editavel = podeGerir && p.id !== d.eu;
              return (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-medium">{p.nome || "—"}{p.id === d.eu && <span className="text-muted-foreground"> (tu)</span>}</td>
                  <td className="px-4 py-2.5">{p.email}</td>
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
                </tr>
              );
            })}
            {pendentes.map((c) => (
              <tr key={c.email} className="text-muted-foreground">
                <td className="px-4 py-2.5">{c.nome || "—"}</td>
                <td className="px-4 py-2.5">{c.email}</td>
                <td className="px-4 py-2.5">{NOME_PERFIL[c.perfil]} · convite por aceitar</td>
                <td className="px-4 py-2.5">
                  {podeGerir && (
                    <Button variant="ghost" size="sm" onClick={async () => { if (await gravar(supabase.from("convites").delete().eq("email", c.email), "Convite cancelado.")) recarregar(); }}>
                      Cancelar convite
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
