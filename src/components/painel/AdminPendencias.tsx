import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { nomeMes } from "@/lib/formato";

import { EscolherVendedor, gravar, useRecarregar, type Dados } from "./comum";

export function AdminPendencias({ dados, mes }: { dados: Dados; mes: string }) {
  const recarregar = useRecarregar(mes);
  const corrigir = async (transacao: string, p: { vendedor?: string; descontar_split?: boolean }) => {
    const atual = await supabase.from("correcoes").select("*").eq("transacao", transacao).maybeSingle();
    const ok = await gravar(
      supabase.from("correcoes").upsert({ ...(atual.data ?? { transacao, mes }), ...p }),
      "Pendência resolvida.",
    );
    if (ok) recarregar();
  };

  if (dados.pendencias.length + dados.alertasEstorno.length === 0) {
    return <p className="cartao text-sm text-muted-foreground">Sem pendências nas vendas deste mês. 🎉</p>;
  }
  return (
    <ul className="space-y-3">
      {dados.alertasEstorno.map((p) => (
        <li key={p.id} className="cartao space-y-3 border-destructive">
          <p className="text-sm"><strong>Estorno de mês aprovado:</strong> {p.transacao} · {p.estado} · {nomeMes(p.mes_original)}.</p>
          <p className="text-sm text-muted-foreground">Confirma quem recebeu esta comissão e lança o desconto em Observações e acertos deste mês. Este aviso não desconta automaticamente.</p>
          <Button size="sm" variant="outline" onClick={async () => {
            if (await gravar(supabase.from("hotmart_estornos").update({ resolvido: true }).eq("id", p.id), "Estorno marcado como tratado.")) recarregar();
          }}>Já tratei o acerto</Button>
        </li>
      ))}
      {dados.pendencias.map((p) => (
        <li key={`${p.tipo}-${p.ref}`} className="cartao grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="min-w-0 text-sm">{p.texto}</p>
          <div className="flex shrink-0 gap-2">
            {p.tipo === "split" && (
              <>
                <Button size="sm" onClick={() => corrigir(p.ref, { descontar_split: true })}>Descontar</Button>
                <Button size="sm" variant="outline" onClick={() => corrigir(p.ref, { descontar_split: false })}>Não descontar</Button>
              </>
            )}
            {p.tipo === "sem_vendedor" && (
              <EscolherVendedor rotulo="Atribuir vendedor" valor="" vazio="Atribuir a…" onChange={(v) => v && void corrigir(p.ref, { vendedor: v })} />
            )}
            {p.tipo === "wise_sem_vendedor" && (
              <EscolherVendedor rotulo="Atribuir vendedor" valor="" vazio="Atribuir a…" onChange={async (v) => {
                if (v && (await gravar(supabase.from("wise").update({ vendedor: v }).eq("id", p.ref), "Pendência resolvida."))) recarregar();
              }} />
            )}
            {p.tipo === "cotacao" && <span className="text-sm text-muted-foreground">Preenche no Resumo</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}
