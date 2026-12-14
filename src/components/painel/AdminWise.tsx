import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { sincronizarWise } from "@/lib/fecho.functions";
import { dataCurta, dinheiro, nomeMes, percent } from "@/lib/formato";

import { EscolherVendedor, gravar, useRecarregar, type Dados } from "./comum";

const VAZIO = { data: "", recebimento: "", valor: "", produto: "", descricao: "", vendedor: "", cheio: "", meta: false, evento: false };

export function AdminWise({ dados, mes }: { dados: Dados; mes: string }) {
  const recarregar = useRecarregar(mes);
  const [f, setF] = useState({ ...VAZIO, data: `${mes}-01` });
  const por = (p: Partial<typeof VAZIO>) => setF((a) => ({ ...a, ...p }));
  const num = (s: string) => Number(s.replace(",", "."));
  const chamarSinc = useServerFn(sincronizarWise);
  const sinc = useMutation({
    mutationFn: () => chamarSinc({ data: { mes } }),
    onSuccess: (r) => {
      if (r.semAba) {
        toast.info(`A aba ${r.aba} ainda não existe na planilha Wise.`);
        return;
      }
      const partes = [];
      if (r.novas > 0) partes.push(`${r.novas} ${r.novas === 1 ? "novo" : "novos"}`);
      if (r.atualizadas > 0) partes.push(`${r.atualizadas} ${r.atualizadas === 1 ? "atualizado" : "atualizados"}`);
      toast.success(
        partes.length > 0
          ? `Planilha Wise atualizada (${partes.join(", ")}).`
          : `Planilha Wise já está em dia (${r.encontradas} recebimentos).`,
      );
      recarregar();
    },
    onError: (e) => toast.error(e.message),
  });
  const ultimaSinc = dados.mes.wise_sincronizado_em
    ? new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short" }).format(
        new Date(dados.mes.wise_sincronizado_em),
      )
    : null;

  async function adicionar(e: FormEvent) {
    e.preventDefault();
    const ok = await gravar(
      supabase.from("wise").insert({
        mes: f.data.slice(0, 7),
        data: f.data,
        recebimento: f.recebimento.trim(),
        valor_eur: num(f.valor),
        produto: f.produto.trim(),
        descricao: f.descricao.trim(),
        vendedor: f.vendedor || null,
        valor_cheio: f.cheio ? num(f.cheio) : null,
        conta_meta: f.meta,
        evento: f.evento,
      }),
      "Recebimento Wise adicionado.",
    );
    if (ok) {
      setF({ ...VAZIO, data: f.data });
      recarregar();
    }
  }

  return (
    <div className="space-y-4">
      <section className="cartao flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">Planilha Wise ligada online</h3>
          <p className="text-sm text-muted-foreground">
            Atualiza automaticamente de hora em hora (sem perder os vendedores nem marcações que já definiste).
            {ultimaSinc ? ` Última atualização: ${ultimaSinc}.` : ""}
          </p>
        </div>
        <Button variant="outline" disabled={sinc.isPending} onClick={() => sinc.mutate()}>
          {sinc.isPending ? "A atualizar…" : "Atualizar agora"}
        </Button>
      </section>

      <form onSubmit={adicionar} className="cartao grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <h3 className="text-lg font-bold sm:col-span-2 lg:col-span-4">Adicionar recebimento Wise</h3>
        <div><Label htmlFor="w-data">Data</Label><Input id="w-data" type="date" required value={f.data} onChange={(e) => por({ data: e.target.value })} /></div>
        <div><Label htmlFor="w-rec">Recebimento (cliente)</Label><Input id="w-rec" required value={f.recebimento} onChange={(e) => por({ recebimento: e.target.value })} /></div>
        <div><Label htmlFor="w-valor">Valor em euros</Label><Input id="w-valor" inputMode="decimal" required pattern="\d+([.,]\d{1,2})?" value={f.valor} onChange={(e) => por({ valor: e.target.value })} /></div>
        <div><Label htmlFor="w-cheio">Valor cheio (€, opcional)</Label><Input id="w-cheio" inputMode="decimal" pattern="\d+([.,]\d{1,2})?" value={f.cheio} onChange={(e) => por({ cheio: e.target.value })} /></div>
        <div><Label htmlFor="w-prod">Produto</Label><Input id="w-prod" required placeholder="Mentoria, Accelerator…" value={f.produto} onChange={(e) => por({ produto: e.target.value })} /></div>
        <div><Label htmlFor="w-vend">Vendedor</Label><EscolherVendedor id="w-vend" rotulo="Vendedor" valor={f.vendedor} onChange={(v) => por({ vendedor: v })} vazio="Por atribuir" /></div>
        <div className="sm:col-span-2"><Label htmlFor="w-desc">Descrição</Label><Input id="w-desc" value={f.descricao} onChange={(e) => por({ descricao: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={f.meta} onChange={(e) => por({ meta: e.target.checked })} />Conta para a meta (venda nova)</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={f.evento} onChange={(e) => por({ evento: e.target.checked })} />Sem comissão (evento ou produto fora da equipa)</label>
        <div className="sm:col-span-2 lg:col-span-2 lg:text-right"><Button type="submit">Adicionar</Button></div>
      </form>

      {dados.linhasWise.length === 0 ? (
        <p className="cartao text-sm text-muted-foreground">Ainda não há recebimentos Wise em {nomeMes(mes)}.</p>
      ) : (
        <div className="cartao overflow-x-auto p-0">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>{["Dia", "Recebimento", "Produto", "Vendedor", "Valor", "%", "Comissão", "Meta", ""].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {dados.linhasWise.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2 tabular-nums">{dataCurta(l.data)}</td>
                  <td className="px-3 py-2">{l.recebimento}{l.descricao && <span className="block text-xs text-muted-foreground">{l.descricao}</span>}</td>
                  <td className="px-3 py-2">{l.produto}</td>
                  <td className="px-3 py-2">
                    <EscolherVendedor
                      rotulo={`Vendedor de ${l.recebimento}`}
                      valor={l.vendedor ?? ""}
                      vazio="Por atribuir"
                      onChange={async (v) => {
                        if (await gravar(supabase.from("wise").update({ vendedor: v || null }).eq("id", l.id))) recarregar();
                      }}
                    />
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{dinheiro(l.valorEUR, "EUR")}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{l.taxa ? percent(l.taxa) : "—"}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{l.evento ? "Sem comissão" : dinheiro(l.comissao, l.moeda)}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          className="size-3.5 accent-primary"
                          checked={l.contaMeta}
                          onChange={async (e) => {
                            if (await gravar(supabase.from("wise").update({ conta_meta: e.target.checked }).eq("id", l.id))) recarregar();
                          }}
                        />
                        Meta{l.roda ? ` (${l.roda})` : ""}
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          className="size-3.5 accent-primary"
                          checked={l.evento}
                          onChange={async (e) => {
                            if (await gravar(supabase.from("wise").update({ evento: e.target.checked }).eq("id", l.id))) recarregar();
                          }}
                        />
                        Sem comissão
                      </label>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button variant="ghost" size="sm" onClick={async () => {
                      if (await gravar(supabase.from("wise").delete().eq("id", l.id), "Recebimento apagado.")) recarregar();
                    }}>Apagar</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
