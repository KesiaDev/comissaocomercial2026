import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { MOEDA_VENDEDOR, ehVendedor } from "@/lib/comissoes";
import { dinheiro } from "@/lib/formato";

import { ChipVendedor, EscolherVendedor, gravar, useRecarregar } from "./comum";

export function AdminObsAcertos({ mes }: { mes: string }) {
  const recarregar = useRecarregar(mes);
  const acertos = useQuery({
    queryKey: ["mes", mes, "acertos"],
    queryFn: async () => (await supabase.from("acertos").select("*").eq("mes", mes).order("created_at")).data ?? [],
  });
  const obs = useQuery({
    queryKey: ["mes", mes, "observacoes"],
    queryFn: async () => (await supabase.from("observacoes").select("*").eq("mes", mes).order("created_at")).data ?? [],
  });
  const [a, setA] = useState({ vendedor: "gisele", valor: "", descricao: "" });
  const [o, setO] = useState({ vendedor: "", texto: "", visivel: false });

  async function novoAcerto(e: FormEvent) {
    e.preventDefault();
    const valor = Number(a.valor.replace(",", "."));
    if (await gravar(supabase.from("acertos").insert({ mes, vendedor: a.vendedor, valor, descricao: a.descricao.trim() }), "Acerto adicionado.")) {
      setA({ ...a, valor: "", descricao: "" });
      recarregar();
    }
  }
  async function novaObs(e: FormEvent) {
    e.preventDefault();
    if (await gravar(supabase.from("observacoes").insert({ mes, vendedor: o.vendedor || null, texto: o.texto.trim(), visivel_vendedor: o.visivel }), "Observação adicionada.")) {
      setO({ ...o, texto: "" });
      recarregar();
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="cartao space-y-4">
        <div>
          <h3 className="text-lg font-bold">Acertos</h3>
          <p className="text-sm text-muted-foreground">Somam (ou subtraem) ao que a empresa paga, na moeda de cada vendedor.</p>
        </div>
        <form onSubmit={novoAcerto} className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="a-vend">Vendedor</Label><EscolherVendedor id="a-vend" rotulo="Vendedor" valor={a.vendedor} onChange={(v) => setA({ ...a, vendedor: v })} /></div>
          <div><Label htmlFor="a-valor">Valor (negativo para descontar)</Label><Input id="a-valor" inputMode="decimal" required pattern="-?\d+([.,]\d{1,2})?" value={a.valor} onChange={(e) => setA({ ...a, valor: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label htmlFor="a-desc">Descrição</Label><Input id="a-desc" required value={a.descricao} onChange={(e) => setA({ ...a, descricao: e.target.value })} /></div>
          <div className="sm:col-span-2"><Button type="submit">Adicionar acerto</Button></div>
        </form>
        <ul className="divide-y text-sm">
          {acertos.data?.map((x) => (
            <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
              <span className="min-w-0"><ChipVendedor v={ehVendedor(x.vendedor) ? x.vendedor : null} /> · {x.descricao}</span>
              <span className="flex shrink-0 items-center gap-2">
                <strong className="tabular-nums">{dinheiro(x.valor, ehVendedor(x.vendedor) ? MOEDA_VENDEDOR[x.vendedor] : "BRL")}</strong>
                <Button variant="ghost" size="sm" onClick={async () => { if (await gravar(supabase.from("acertos").delete().eq("id", x.id))) recarregar(); }}>Apagar</Button>
              </span>
            </li>
          ))}
          {acertos.data?.length === 0 && <li className="py-2 text-muted-foreground">Sem acertos neste mês.</li>}
        </ul>
      </section>

      <section className="cartao space-y-4">
        <div>
          <h3 className="text-lg font-bold">Observações</h3>
          <p className="text-sm text-muted-foreground">Só as marcadas como visíveis aparecem ao vendedor.</p>
        </div>
        <form onSubmit={novaObs} className="space-y-3">
          <div><Label htmlFor="o-texto">Observação</Label><Textarea id="o-texto" required value={o.texto} onChange={(e) => setO({ ...o, texto: e.target.value })} /></div>
          <div><Label htmlFor="o-vend">Sobre</Label><EscolherVendedor id="o-vend" rotulo="Sobre" valor={o.vendedor} onChange={(v) => setO({ ...o, vendedor: v })} vazio="Toda a equipa" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={o.visivel} onChange={(e) => setO({ ...o, visivel: e.target.checked })} />Visível ao vendedor</label>
          <Button type="submit">Adicionar observação</Button>
        </form>
        <ul className="divide-y text-sm">
          {obs.data?.map((x) => (
            <li key={x.id} className="space-y-1 py-2">
              <p>{x.texto}</p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{ehVendedor(x.vendedor) ? <ChipVendedor v={x.vendedor} /> : "Toda a equipa"}</span>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" className="size-3.5 accent-primary" checked={x.visivel_vendedor} onChange={async (e) => {
                    if (await gravar(supabase.from("observacoes").update({ visivel_vendedor: e.target.checked }).eq("id", x.id))) recarregar();
                  }} />
                  Visível ao vendedor
                </label>
                <button type="button" className="font-medium text-primary hover:underline" onClick={async () => { if (await gravar(supabase.from("observacoes").delete().eq("id", x.id))) recarregar(); }}>Apagar</button>
              </p>
            </li>
          ))}
          {obs.data?.length === 0 && <li className="py-2 text-muted-foreground">Sem observações neste mês.</li>}
        </ul>
      </section>
    </div>
  );
}
