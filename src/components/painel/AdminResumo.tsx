import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { META_MES, NOME_VENDEDOR } from "@/lib/comissoes";
import { buscarCotacao } from "@/lib/fecho.functions";
import { dinheiro } from "@/lib/formato";

import { garantirMes, gravar, useRecarregar, type Dados } from "./comum";

export function AdminResumo({ dados, mes }: { dados: Dados; mes: string }) {
  const recarregar = useRecarregar(mes);
  const [cotacao, setCotacao] = useState(dados.mes.cotacao_eur?.toString().replace(".", ",") ?? "");
  const buscar = useServerFn(buscarCotacao);
  const bce = useMutation({
    mutationFn: () => buscar({ data: { mes } }),
    onSuccess: (r) => {
      if (!r.cotacao) return void toast.error("Não consegui obter a cotação do BCE. Escreve-a à mão.");
      setCotacao(String(r.cotacao).replace(".", ","));
      toast.success(`Cotação do BCE de ${r.data}: falta guardar.`);
    },
    onError: (e) => toast.error(e.message),
  });

  async function guardar() {
    const n = Number(cotacao.replace(",", "."));
    if (!n || n <= 0) return void toast.error("Escreve uma cotação válida, por exemplo 6,18.");
    await garantirMes(mes);
    if (await gravar(supabase.from("meses").update({ cotacao_eur: n }).eq("id", mes), "Cotação guardada.")) recarregar();
  }

  const soma = (moeda: "EUR" | "BRL") => dados.fechos.filter((f) => f.moeda === moeda).reduce((t, f) => t + f.aPagar, 0);
  const maxMeta = META_MES[0].alvo;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="bg-hero rounded-3xl p-6 text-primary-foreground shadow-pop lg:col-span-2">
          <p className="text-sm font-medium opacity-90">A empresa paga este mês</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-8 gap-y-1 font-display font-extrabold tabular-nums">
            <span className="text-4xl sm:text-5xl">{dinheiro(soma("BRL"), "BRL")}</span>
            <span className="text-3xl sm:text-4xl">+ {dinheiro(soma("EUR"), "EUR")}</span>
          </div>
          <p className="mt-3 text-sm opacity-90">
            {dados.pendencias.length === 0
              ? "Sem pendências nas vendas."
              : `${dados.pendencias.length} ${dados.pendencias.length === 1 ? "pendência por resolver" : "pendências por resolver"} nas vendas.`}
          </p>
        </div>
        <div className="cartao space-y-2">
          <Label htmlFor="cotacao">Cotação do euro (R$ por €1)</Label>
          <div className="flex gap-2">
            <Input id="cotacao" inputMode="decimal" placeholder="6,18" value={cotacao} onChange={(e) => setCotacao(e.target.value)} />
            <Button onClick={guardar}>Guardar</Button>
          </div>
          <Button variant="outline" size="sm" disabled={bce.isPending} onClick={() => bce.mutate()}>
            Buscar cotação do BCE
          </Button>
          <p className="text-xs text-muted-foreground">Usada no Wise, no bónus e na roleta de quem recebe em reais.</p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {dados.fechos.map((f, i) => (
          <article key={f.vendedor} className="cartao entrar relative overflow-hidden" style={{ animationDelay: `${i * 60}ms` }}>
            <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: `var(--v-${f.vendedor})` }} />
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-bold">{NOME_VENDEDOR[f.vendedor]}</h3>
              <span className="text-xs text-muted-foreground">{f.nVendas} vendas · {f.moeda === "EUR" ? "euros" : "reais"}</span>
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{dinheiro(f.aPagar, f.moeda)}</p>
            <p className="text-xs text-muted-foreground">a pagar pela empresa</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
              {(
                [
                  ["Comissões Hotmart", f.comissaoHotmart],
                  ["Comissões Wise", f.comissaoWise],
                  ["Bónus de meta", f.bonus],
                  ["Roleta", f.roleta],
                  ["Acertos", f.acertos],
                  ["Desconto de split", -f.descontoSplit],
                  ...(f.vendedor === "kesia" ? ([["Gestão 1%", f.gestao], ["Fixo", f.fixo]] as const) : []),
                  ["Já pago pela Hotmart", f.pagoHotmart],
                ] as const
              )
                .filter(([, v]) => v !== 0)
                .map(([nome, v]) => (
                  <div key={nome} className="contents">
                    <dt className="text-muted-foreground">{nome}</dt>
                    <dd className="text-right font-medium tabular-nums">{dinheiro(v, f.moeda)}</dd>
                  </div>
                ))}
            </dl>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Meta do mês</span>
                <span>{dinheiro(f.metaMes.total, "EUR")}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (f.metaMes.total / maxMeta) * 100)}%`, backgroundColor: `var(--v-${f.vendedor})` }} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Giros: {f.girosFeitos.X + f.girosFeitos.Y} feitos de {f.girosGanhos.X + f.girosGanhos.Y} ganhos
              </p>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
