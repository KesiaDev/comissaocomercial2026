import { Button } from "@/components/ui/button";
import { NOME_VENDEDOR } from "@/lib/comissoes";
import { dinheiro, NOME_ESTADO, nomeMes } from "@/lib/formato";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { podePublicar, valorFinal } from "@/lib/publicacao";

import { ChipEstado, ChipVendedor, gravar, useRecarregar, type Dados } from "./comum";

export function AdminPagamentos({ dados, mes, staff = false }: { dados: Dados; mes: string; staff?: boolean }) {
  const recarregar = useRecarregar(mes);
  const [aPublicar, setAPublicar] = useState(false);
  const final = valorFinal(dados.mes);
  async function publicar() {
    setAPublicar(true);
    try {
      if (await gravar(supabase.from("meses").update({ publicado_em: new Date().toISOString() }).eq("id", mes).eq("estado", "aprovado"), "Pagamentos publicados para a equipa.")) recarregar();
    } finally { setAPublicar(false); }
  }
  const colunas = [
    ["Hotmart", "comissaoHotmart"],
    ["Wise", "comissaoWise"],
    ["Bónus", "bonus"],
    ["Roleta", "roleta"],
    ["Acertos", "acertos"],
    ["Desc. split", "descontoSplit"],
    ["Gestão", "gestao"],
    ["Fixo", "fixo"],
    ["A pagar", "aPagar"],
    ["Pago Hotmart", "pagoHotmart"],
    ["Total do mês", "total"],
  ] as const;

  function exportar() {
    const n = (v: number) => v.toFixed(2).replace(".", ",");
    const linhas = [
      ["Vendedor", "Moeda", ...colunas.map(([t]) => t)],
      ...dados.fechos.map((f) => [NOME_VENDEDOR[f.vendedor], f.moeda, ...colunas.map(([, c]) => n(f[c]))]),
    ];
    const csv = "\uFEFF" + linhas.map((l) => l.join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pagamentos-${mes}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h3 className="text-lg font-bold">Pagamentos de {nomeMes(mes)}</h3>
          <ChipEstado estado={dados.mes.estado} nome={NOME_ESTADO[dados.mes.estado] ?? dados.mes.estado} />
        </div>
        <div className="flex flex-wrap gap-2">
          {staff && <Button disabled={aPublicar || !podePublicar(dados.mes, staff, dados.alertasEstorno.length)} onClick={publicar}>{aPublicar ? "A publicar…" : "Publicar para a equipa"}</Button>}
          <Button variant="outline" onClick={exportar}>Exportar para folha de cálculo</Button>
        </div>
      </div>
      <p className={`rounded-2xl p-3 text-sm ${final ? "bg-success/20" : "bg-sun text-sun-foreground"}`}>
        {final ? `Valor final · publicado em ${new Date(dados.mes.publicado_em!).toLocaleString("pt-PT")}.` : dados.mes.estado === "aprovado" ? "Mês aprovado. Valores provisórios até a equipa publicar os pagamentos." : "Valores provisórios: o mês ainda não foi aprovado."}
      </p>
      <div className="cartao overflow-x-auto p-0">
        <table className="w-full min-w-[1040px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-3">Vendedor</th>
              {colunas.map(([t]) => <th key={t} className="px-3 py-3 text-right">{t}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y">
            {dados.fechos.map((f) => (
              <tr key={f.vendedor}>
                <td className="px-3 py-2.5"><ChipVendedor v={f.vendedor} /></td>
                {colunas.map(([t, c]) => (
                  <td key={t} className={`px-3 py-2.5 text-right tabular-nums ${c === "aPagar" ? "font-bold text-primary" : ""}`}>
                    {dinheiro(c === "descontoSplit" && f[c] !== 0 ? -f[c] : f[c], f.moeda)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
