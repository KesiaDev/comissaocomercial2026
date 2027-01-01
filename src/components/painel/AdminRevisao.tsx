import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Papel } from "@/lib/fecho.functions";
import { NOME_ESTADO } from "@/lib/formato";

import { ChipEstado, garantirMes, gravar, useRecarregar, type Dados } from "./comum";

const NOME_TIPO: Record<string, string> = { pendencia: "Pendência", duvida: "Dúvida", comentario: "Comentário" };
const quando = (iso: string) => new Date(iso).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export function AdminRevisao({ dados, mes, papel }: { dados: Dados; mes: string; papel: Papel }) {
  const recarregar = useRecarregar(mes);
  const estado = dados.mes.estado;
  const conversa = useQuery({
    queryKey: ["mes", mes, "conversa"],
    queryFn: async () => (await supabase.from("conversa").select("*").eq("mes", mes).order("created_at")).data ?? [],
  });
  const historico = useQuery({
    queryKey: ["mes", mes, "historico"],
    queryFn: async () => (await supabase.from("historico").select("*").eq("mes", mes).order("created_at")).data ?? [],
  });
  const [tipo, setTipo] = useState("pendencia");
  const [texto, setTexto] = useState("");
  const temas = conversa.data?.filter((c) => !c.parent_id) ?? [];
  const abertas = temas.filter((c) => c.tipo === "pendencia" && !c.resolvida).length + dados.alertasEstorno.length;
  const aprovador = papel === "aprovador";

  async function mudar(para: string, sucesso: string) {
    await garantirMes(mes);
    if (await gravar(supabase.from("meses").update({ estado: para }).eq("id", mes), sucesso)) recarregar();
  }
  async function novo(e: FormEvent) {
    e.preventDefault();
    if (await gravar(supabase.from("conversa").insert({ mes, tipo, texto: texto.trim() }))) {
      setTexto("");
      recarregar();
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="space-y-4">
        <div className="cartao space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-bold">Estado do mês</h3>
            <ChipEstado estado={estado} nome={NOME_ESTADO[estado] ?? estado} />
          </div>
          <p className="text-sm text-muted-foreground">
            {abertas > 0
              ? `${abertas} ${abertas === 1 ? "pendência em aberto bloqueia" : "pendências em aberto bloqueiam"} a aprovação.`
              : "Sem pendências em aberto na conversa."}{" "}
            Só o aprovador pode aprovar, devolver ou reabrir o mês.
          </p>
          <div className="flex flex-wrap gap-2">
            {(estado === "rascunho" || estado === "devolvido") && (
              <Button onClick={() => mudar("em_revisao", "Mês enviado para revisão.")}>Enviar para revisão</Button>
            )}
            {aprovador && estado === "em_revisao" && (
              <>
                <Button disabled={abertas > 0} onClick={() => mudar("aprovado", "Mês aprovado.")}>Aprovar o mês</Button>
                <Button variant="outline" onClick={() => mudar("devolvido", "Mês devolvido.")}>Devolver com pendências</Button>
              </>
            )}
            {aprovador && estado === "aprovado" && (
              <Button variant="outline" onClick={() => mudar("em_revisao", "Mês reaberto.")}>Reabrir o mês</Button>
            )}
          </div>
          <div className="rounded-2xl bg-secondary p-3 text-sm">
            <strong>Resumo para revisão:</strong> {dados.linhas.length} vendas Hotmart · {dados.linhasWise.length} recebimentos Wise · {dados.pendencias.length} pendências nas vendas · {dados.alertasEstorno.length} estornos por tratar.
            <ul className="mt-2 space-y-1">
              {dados.fechos.map((f) => <li key={f.vendedor}>{f.vendedor}: {f.aPagar.toLocaleString("pt-PT", { style: "currency", currency: f.moeda })} a pagar</li>)}
            </ul>
            {dados.pendencias.length > 0 && <p className="mt-2">Consulta Pendências para atribuir vendedores e confirmar splits antes de aprovar.</p>}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={dados.mes.roleta_fora} onChange={async (e) => {
              await garantirMes(mes);
              if (await gravar(supabase.from("meses").update({ roleta_fora: e.target.checked }).eq("id", mes))) recarregar();
            }} />
            Roleta feita fora da plataforma neste mês
          </label>
        </div>

        <div className="cartao space-y-4">
          <h3 className="text-lg font-bold">Conversa Késia × Alan</h3>
          <form onSubmit={novo} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <div>
                <Label htmlFor="cv-tipo">Tipo</Label>
                <select id="cv-tipo" className="campo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  {Object.entries(NOME_TIPO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="cv-texto">Mensagem</Label>
                <Textarea id="cv-texto" required rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} />
              </div>
            </div>
            <Button type="submit">Publicar</Button>
          </form>
          <ul className="space-y-3">
            {temas.map((t) => (
              <li key={t.id} className={`rounded-2xl border p-4 ${t.resolvida ? "bg-muted/60" : "bg-card"}`}>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-0.5 font-semibold ${t.tipo === "pendencia" ? "bg-coral/25" : t.tipo === "duvida" ? "bg-sun text-sun-foreground" : "bg-secondary text-secondary-foreground"}`}>{NOME_TIPO[t.tipo]}</span>
                  <span className="text-muted-foreground">{t.autor_nome} · {quando(t.created_at)}</span>
                  {t.resolvida && <span className="font-semibold text-success">Resolvida</span>}
                </div>
                <p className="mt-2 text-sm">{t.texto}</p>
                <ul className="mt-2 space-y-1.5 border-l-2 pl-3 text-sm">
                  {conversa.data?.filter((r) => r.parent_id === t.id).map((r) => (
                    <li key={r.id}><span className="text-xs text-muted-foreground">{r.autor_nome} · {quando(r.created_at)}</span><br />{r.texto}</li>
                  ))}
                </ul>
                <Resposta parent={t.id} tipo={t.tipo} mes={mes} />
                <Button variant="ghost" size="sm" className="mt-1" onClick={async () => {
                  if (await gravar(supabase.from("conversa").update({ resolvida: !t.resolvida }).eq("id", t.id))) recarregar();
                }}>{t.resolvida ? "Reabrir" : "Marcar como resolvida"}</Button>
              </li>
            ))}
            {temas.length === 0 && <li className="text-sm text-muted-foreground">Ainda não há mensagens neste mês.</li>}
          </ul>
        </div>
      </section>

      <aside className="cartao h-fit">
        <h3 className="text-lg font-bold">Histórico</h3>
        <ol className="mt-3 space-y-3 text-sm">
          {historico.data?.map((h) => (
            <li key={h.id}>
              <strong>{NOME_ESTADO[h.para] ?? h.para}</strong>
              <span className="block text-xs text-muted-foreground">{h.autor_nome} · {quando(h.created_at)}</span>
            </li>
          ))}
          {historico.data?.length === 0 && <li className="text-muted-foreground">O mês ainda está em rascunho.</li>}
        </ol>
      </aside>
    </div>
  );
}

function Resposta({ parent, tipo, mes }: { parent: string; tipo: string; mes: string }) {
  const recarregar = useRecarregar(mes);
  const [texto, setTexto] = useState("");
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await gravar(supabase.from("conversa").insert({ mes, tipo, parent_id: parent, texto: texto.trim() }))) {
          setTexto("");
          recarregar();
        }
      }}
    >
      <Input aria-label="Responder" placeholder="Responder…" required value={texto} onChange={(e) => setTexto(e.target.value)} />
      <Button type="submit" variant="secondary">Responder</Button>
    </form>
  );
}
