import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { sincronizarHotmart } from "@/lib/hotmart.functions";
import { useRecarregar, type Dados } from "./comum";

export function HotmartLigacao({ dados, mes }: { dados: Dados; mes: string }) {
  const recarregar = useRecarregar(mes);
  const sincronizar = useServerFn(sincronizarHotmart);
  const [ver, setVer] = useState(false);
  const sinc = useMutation({ mutationFn: () => sincronizar({ data: { mes } }), onSuccess: (r) => {
    toast.success(`${r.gravadas} vendas guardadas. ${r.terminouCiclo ? "Ciclo de atualização terminado." : "A atualização continua por lotes: carrega novamente ou aguarda o próximo ciclo horário."}`);
    recarregar();
  }, onError: (e: Error) => toast.error(e.message) });
  const registos = useQuery({ queryKey: ["mes", mes, "hotmart-registos"], enabled: ver, queryFn: async () => {
    const r = await supabase.from("hotmart_registos").select("id,evento,transacao,resultado,detalhe,created_at").order("created_at", { ascending: false }).limit(30);
    if (r.error) throw new Error(r.error.message);
    return r.data;
  } });
  return <section className="cartao space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="font-bold">Ligação Hotmart</h3><p className="text-sm text-muted-foreground">{dados.mes.hotmart_sincronizado_em ? `Último lote: ${new Date(dados.mes.hotmart_sincronizado_em).toLocaleString("pt-PT")} · ${dados.mes.hotmart_quantidade} vendas guardadas.` : "Ainda não houve sincronização automática neste mês."}</p></div>
      <div className="flex flex-wrap gap-2"><Button disabled={sinc.isPending} onClick={() => sinc.mutate()}>{sinc.isPending ? "A atualizar Hotmart…" : "Atualizar Hotmart agora"}</Button><Button variant="outline" onClick={() => setVer(!ver)} aria-expanded={ver}>{ver ? "Ocultar registo" : "Ver registo Hotmart"}</Button></div>
    </div>
    <p className="text-xs text-muted-foreground">O CSV oficial tem prioridade no afiliado e no câmbio. Valores em reais de vendas automáticas noutras moedas são provisórios até confirmar o câmbio pelo CSV. As correções, acertos e observações são preservados.</p>
    {ver && <div className="space-y-2 text-sm">
      {registos.isPending ? <p>A carregar registo…</p> : registos.isError ? <p>Não foi possível ler o registo. Tenta novamente.</p> : !registos.data?.length ? <p>Ainda não há chamadas recebidas da Hotmart.</p> : <ul className="divide-y">{registos.data.map((r) => <li key={r.id} className="py-2"><strong>{r.evento} · {r.resultado}</strong> {r.transacao && <span>{r.transacao}</span>}<span className="ml-2 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("pt-PT")}</span><p className="text-xs text-muted-foreground">{r.detalhe}</p></li>)}</ul>}
    </div>}
  </section>;
}
