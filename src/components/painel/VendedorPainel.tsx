import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { META_MES, META_SEMANA, NOME_VENDEDOR, type Fecho, type Vendedor } from "@/lib/comissoes";
import { dataCurta, dinheiro, nomeMes, percent } from "@/lib/formato";
import { valorFinal } from "@/lib/publicacao";

import { Roleta } from "./Roleta";
import { useRecarregar, type Dados } from "./comum";

function useContagem(alvo: number) {
  const [v, setV] = useState(alvo);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(alvo);
    const inicio = performance.now();
    let quadro = 0;
    const passo = (t: number) => {
      const p = Math.min(1, (t - inicio) / 700);
      setV(alvo * (1 - Math.pow(1 - p, 3)));
      if (p < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [alvo]);
  return v;
}

function Barra({ total, alvos, rotulo, bonus }: { total: number; alvos: readonly number[]; rotulo: string; bonus: number }) {
  const max = Math.max(...alvos);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{rotulo}</span>
        <span className="text-muted-foreground">
          <strong className="text-foreground">{dinheiro(total, "EUR")}</strong> de {dinheiro(max, "EUR")}
          {bonus > 0 && <span className="ml-2 rounded-full bg-sun px-2 py-0.5 text-xs font-bold text-sun-foreground">+€{bonus}</span>}
        </span>
      </div>
      <div
        className="relative mt-1.5 h-3 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(total, max)}
      >
        <div className="bg-hero h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, (total / max) * 100)}%` }} />
        {alvos
          .filter((a) => a < max)
          .map((a) => (
            <span key={a} aria-hidden className="absolute inset-y-0 w-0.5 bg-card" style={{ left: `${(a / max) * 100}%` }} />
          ))}
      </div>
    </div>
  );
}

function Tile({ titulo, valor, nota }: { titulo: string; valor: string; nota?: string }) {
  return (
    <div className="cartao">
      <p className="text-sm text-muted-foreground">{titulo}</p>
      <p className="mt-1 font-display text-2xl font-extrabold">{valor}</p>
      {nota && <p className="mt-1 text-xs text-muted-foreground">{nota}</p>}
    </div>
  );
}

export function VendedorPainel({ dados, vendedor, mes }: { dados: Dados; vendedor: Vendedor; mes: string }) {
  const recarregar = useRecarregar(mes);
  const fecho: Fecho | undefined = dados.fechos.find((f) => f.vendedor === vendedor);
  const contagem = useContagem(fecho?.aPagar ?? 0);
  const observacoes = useQuery({
    queryKey: ["mes", mes, "observacoes-visiveis", vendedor],
    queryFn: async () => {
      const { data } = await supabase
        .from("observacoes")
        .select("id, texto, autor_nome")
        .eq("mes", mes)
        .eq("visivel_vendedor", true)
        .or(`vendedor.is.null,vendedor.eq.${vendedor}`)
        .order("created_at");
      return data ?? [];
    },
  });
  if (!fecho) return null;

  const aprovado = dados.mes.estado === "aprovado";
  const final = valorFinal(dados.mes);
  const porFazer = { X: fecho.girosGanhos.X - fecho.girosFeitos.X, Y: fecho.girosGanhos.Y - fecho.girosFeitos.Y };
  const linhas = dados.linhas.filter((l) => l.vendedor === vendedor && l.situacao !== "fora");
  const wise = dados.linhasWise.filter((l) => l.vendedor === vendedor);
  const m = fecho.moeda;

  return (
    <div className="space-y-6">
      <Link to="/comissao" className="inline-block rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground">Como funciona a minha comissão</Link>
      <section className="bg-hero entrar rounded-3xl p-7 text-primary-foreground shadow-pop sm:p-9">
        <p className="text-sm font-medium opacity-90">
          {NOME_VENDEDOR[vendedor]}, em {nomeMes(mes)} {final ? "vais receber" : "tens até agora"}
        </p>
        <p className="mt-2 font-display text-5xl font-extrabold tabular-nums sm:text-6xl">{dinheiro(contagem, m)}</p>
        <p className="mt-3 text-sm opacity-90">
          {final ? "Valor final: pagamentos publicados para a equipa." : aprovado ? "Valor provisório: mês aprovado, a aguardar publicação dos pagamentos." : "Valor provisório: muda com cada venda até à aprovação e publicação dos pagamentos."}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile titulo="Já pago pela Hotmart" valor={dinheiro(fecho.pagoHotmart, m)} nota="Split de afiliada, recebido diretamente" />
        <Tile titulo="Bónus de meta" valor={dinheiro(fecho.bonus, m)} nota={m === "BRL" ? `€${fecho.bonusEUR} pela cotação do mês` : "Semanas + mês"} />
        <Tile titulo="Prémios da roleta" valor={dinheiro(fecho.roleta, m)} nota={m === "BRL" ? `€${fecho.roletaEUR} pela cotação do mês` : `${fecho.girosFeitos.X + fecho.girosFeitos.Y} giros feitos`} />
        <Tile titulo="Giros por fazer" valor={String(porFazer.X + porFazer.Y)} nota={`Roda X: ${porFazer.X} · Roda Y: ${porFazer.Y}`} />
      </section>

      <section className="cartao space-y-4">
        <div>
          <h2 className="text-xl font-bold">Meta</h2>
          <p className="text-sm text-muted-foreground">
            Contam as vendas novas e as 1.ªs parcelas. Semana: €1.200 dá €30, €2.100 dá €60. Mês: €4.800 dá €30, €8.400 dá €60.
          </p>
        </div>
        <Barra total={fecho.metaMes.total} alvos={META_MES.map((x) => x.alvo)} rotulo="Mês inteiro" bonus={fecho.metaMes.bonus} />
        <div className="grid gap-4 sm:grid-cols-2">
          {fecho.semanas.map((s) => (
            <Barra key={s.n} total={s.total} alvos={META_SEMANA.map((x) => x.alvo)} rotulo={`Semana ${s.n} · dias ${s.inicio}${s.fim > s.inicio ? ` a ${s.fim}` : ""}`} bonus={s.bonus} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Roleta</h2>
        {dados.mes.roleta_fora ? (
          <p className="cartao text-sm text-muted-foreground">A roleta deste mês foi feita fora da plataforma.</p>
        ) : !aprovado ? (
          <p className="cartao text-sm text-muted-foreground">
            Tens {fecho.girosGanhos.X + fecho.girosGanhos.Y} {fecho.girosGanhos.X + fecho.girosGanhos.Y === 1 ? "giro ganho" : "giros ganhos"} até agora. A roleta abre quando o mês for aprovado.
          </p>
        ) : fecho.girosGanhos.X + fecho.girosGanhos.Y === 0 ? (
          <p className="cartao text-sm text-muted-foreground">Este mês não houve vendas que dessem giro.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {(["X", "Y"] as const)
              .filter((r) => fecho.girosGanhos[r] > 0)
              .map((r) => (
                <Roleta key={r} mes={mes} roda={r} disponiveis={porFazer[r]} onFim={recarregar} />
              ))}
          </div>
        )}
        {dados.giros.filter((g) => g.vendedor === vendedor).length > 0 && (
          <p className="text-sm text-muted-foreground">
            Giros feitos:{" "}
            {dados.giros
              .filter((g) => g.vendedor === vendedor)
              .map((g) => `roda ${g.roda} €${g.valor}`)
              .join(" · ")}
          </p>
        )}
      </section>

      {(observacoes.data?.length ?? 0) > 0 && (
        <section className="cartao bg-secondary">
          <h2 className="text-xl font-bold">Observações</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {observacoes.data?.map((o) => (
              <li key={o.id}>
                {o.texto} {o.autor_nome && <span className="text-muted-foreground">— {o.autor_nome}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="cartao">
        <h2 className="text-xl font-bold">Vendas do mês</h2>
        {linhas.length + wise.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Ainda não há vendas tuas neste mês.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Dia</th>
                  <th className="py-2 pr-3">Cliente</th>
                  <th className="py-2 pr-3">Produto</th>
                  <th className="py-2 pr-3 text-right">Valor</th>
                  <th className="py-2 pr-3 text-right">%</th>
                  <th className="py-2 pr-3 text-right">Comissão</th>
                  <th className="py-2">Quem paga</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {linhas.map((l) => (
                  <tr key={l.transacao}>
                    <td className="py-2 pr-3 tabular-nums">{dataCurta(l.data)}</td>
                    <td className="py-2 pr-3">{l.cliente}</td>
                    <td className="py-2 pr-3">
                      {l.produto}
                      {l.roda && <span className="ml-2 rounded-full bg-sun px-2 py-0.5 text-xs font-bold text-sun-foreground">giro {l.roda}</span>}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{dinheiro(m === "EUR" ? l.valorEUR : l.valorBRL, m)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{l.taxa ? percent(l.taxa) : "—"}</td>
                    <td className="py-2 pr-3 text-right font-semibold tabular-nums">{dinheiro(l.comissao, m)}</td>
                    <td className="py-2">{l.situacao === "hotmart" ? "Hotmart" : l.situacao === "empresa" ? "Empresa" : l.motivo}</td>
                  </tr>
                ))}
                {wise.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 tabular-nums">{dataCurta(l.data)}</td>
                    <td className="py-2 pr-3">{l.recebimento}</td>
                    <td className="py-2 pr-3">
                      {l.produto} <span className="text-muted-foreground">(Wise)</span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{dinheiro(l.valorEUR, "EUR")}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{l.taxa ? percent(l.taxa) : "—"}</td>
                    <td className="py-2 pr-3 text-right font-semibold tabular-nums">{dinheiro(l.comissao, m)}</td>
                    <td className="py-2">{l.situacao === "empresa" ? "Empresa" : "Sem comissão (evento)"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {fecho.acertos !== 0 && <p className="mt-3 text-sm">Acertos deste mês: <strong>{dinheiro(fecho.acertos, m)}</strong></p>}
      </section>
    </div>
  );
}
