import { useQuery } from "@tanstack/react-query";
import { MessageSquareWarning } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { NOME_VENDEDOR, normalizar, type LinhaVenda, type Situacao } from "@/lib/comissoes";
import { dataCurta, dinheiro, nomeMes, percent } from "@/lib/formato";
import { lerHotmartCsv } from "@/lib/importar-hotmart";
import { HotmartLigacao } from "./HotmartLigacao";

import { avisosOptions, ChipVendedor, EscolherVendedor, gravar, useRecarregar, type Dados } from "./comum";

const NOME_SITUACAO: Record<Situacao, string> = {
  empresa: "Empresa paga",
  hotmart: "Hotmart paga",
  sem_comissao: "Sem comissão",
  sem_vendedor: "Sem vendedor",
  fora: "Fora do fecho",
};

export function AdminVendas({ dados, mes, podeEditar, abrirMes }: { dados: Dados; mes: string; podeEditar: boolean; abrirMes?: (mes: string) => void }) {
  const recarregar = useRecarregar(mes);
  const ficheiro = useRef<HTMLInputElement>(null);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("");
  const [limite, setLimite] = useState(200);
  const [aCorrigir, setACorrigir] = useState<LinhaVenda | null>(null);
  const [aAvisar, setAAvisar] = useState<LinhaVenda | null>(null);
  const avisos = useQuery(avisosOptions(mes)).data ?? [];
  const nAvisos = new Map<string, { total: number; abertos: number }>();
  for (const a of avisos) {
    const n = nAvisos.get(a.transacao) ?? { total: 0, abertos: 0 };
    nAvisos.set(a.transacao, { total: n.total + 1, abertos: n.abertos + (a.resolvido ? 0 : 1) });
  }
  const comAvisoAberto = [...nAvisos.values()].filter((n) => n.abertos > 0).length;

  async function importar(f: File) {
    const { vendas, erros } = lerHotmartCsv(await f.text());
    if (vendas.length === 0) return void toast.error(erros[0] ?? "O ficheiro não tem vendas.");
    for (let i = 0; i < vendas.length; i += 500) {
      const ok = await gravar(supabase.from("vendas").upsert(vendas.slice(i, i + 500).map((v) => ({ ...v, dados_csv: true }))));
      if (!ok) return;
    }
    const meses = [...new Set(vendas.map((v) => v.mes))].sort();
    toast.success(`${vendas.length} vendas importadas (${meses.map(nomeMes).join(", ")}).`);
    if (erros.length) toast.warning(`${erros.length} linhas ficaram de fora. Primeira: ${erros[0]}`);
    recarregar(meses);
    setBusca("");
    setFiltro("");
    // O ficheiro é muitas vezes do mês anterior: abre esse mês, senão parece que nada entrou.
    const ultimo = meses.at(-1);
    if (ultimo && !meses.includes(mes)) abrirMes?.(ultimo);
  }

  const b = normalizar(busca);
  const visiveis = dados.linhas.filter(
    (l) =>
      (!filtro || l.situacao === filtro || l.vendedor === filtro || (filtro === "aviso" && (nAvisos.get(l.transacao)?.abertos ?? 0) > 0)) &&
      (!b || normalizar(`${l.cliente} ${l.email} ${l.produto} ${l.transacao} ${l.sck} ${l.afiliado}`).includes(b)),
  );

  return (
    <div className="space-y-4">
      {podeEditar && <HotmartLigacao dados={dados} mes={mes} />}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <Label htmlFor="busca">Procurar</Label>
          <Input id="busca" placeholder="Cliente, produto, transação, link…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <div className="w-48">
          <Label htmlFor="filtro">Mostrar</Label>
          <select id="filtro" className="campo" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todas</option>
            <option value="aviso">Com aviso por tratar</option>
            {Object.entries(NOME_SITUACAO).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
            {Object.entries(NOME_VENDEDOR).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        {podeEditar && (
          <>
        <input
          ref={ficheiro}
          type="file"
          accept=".csv,text/csv"
          aria-label="Ficheiro de vendas da Hotmart"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importar(f);
            e.target.value = "";
          }}
        />
        <Button onClick={() => ficheiro.current?.click()}>Importar ficheiro da Hotmart</Button>
          </>
        )}
      </div>

      {comAvisoAberto > 0 && filtro !== "aviso" && (
        <p className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun p-3 text-sm text-sun-foreground">
          <span>{comAvisoAberto === 1 ? "Há 1 venda com aviso por tratar." : `Há ${comAvisoAberto} vendas com aviso por tratar.`}</span>
          <Button variant="outline" size="sm" onClick={() => setFiltro("aviso")}>Ver só essas</Button>
        </p>
      )}
      {!podeEditar && dados.linhas.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Se uma venda não for de quem aparece como vendedor (por exemplo, entrou por cookie), carrega em “Avisar” nessa venda e explica o que aconteceu.
        </p>
      )}

      {dados.linhas.length === 0 ? (
        <p className="cartao text-sm text-muted-foreground">
          Ainda não há vendas em {nomeMes(mes)}.{podeEditar && " Na Hotmart, exporta as vendas em CSV e carrega o ficheiro aqui; vendas repetidas são atualizadas, não duplicadas."}
        </p>
      ) : (
        <div className="cartao overflow-x-auto p-0">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                {["Dia", "Cliente", "Produto", "Afiliado", "Link (sck)", "Vendedor", "Valor", ...(podeEditar ? ["%", "Comissão"] : []), "Situação", ""].map((h) => (
                  <th key={h} className="px-3 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {visiveis.slice(0, limite).map((l) => (
                <tr key={l.transacao} className={l.situacao === "fora" ? "text-muted-foreground" : ""}>
                  <td className="px-3 py-2 tabular-nums">{dataCurta(l.data)}</td>
                  <td className="px-3 py-2">{l.cliente || l.email}</td>
                  <td className="px-3 py-2">
                    {l.produto}
                    {l.recorrencia != null && l.recorrencia > 1 && <span className="text-muted-foreground"> · parcela {l.recorrencia}</span>}
                  </td>
                  <td className="px-3 py-2">{l.afiliado || "—"}</td>
                  <td className="max-w-40 truncate px-3 py-2" title={l.sck}>{l.sck || "—"}</td>
                  <td className="px-3 py-2"><ChipVendedor v={l.vendedor} /></td>
                  <td className="px-3 py-2 text-right tabular-nums">{dinheiro(l.moeda === "EUR" ? l.valorEUR : l.valorBRL, l.moeda)}</td>
                  {podeEditar && (
                    <>
                  <td className="px-3 py-2 text-right tabular-nums">{l.taxa ? percent(l.taxa) : "—"}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{l.taxa ? dinheiro(l.comissao, l.moeda) : "—"}</td>
                    </>
                  )}
                  <td className="px-3 py-2">
                    {NOME_SITUACAO[l.situacao]}
                    {l.motivo && <span className="block text-xs text-muted-foreground">{l.motivo}</span>}
                    {l.splitPendente && <span className="block text-xs font-semibold text-destructive">Split por decidir</span>}
                    {l.descontoSplit > 0 && <span className="block text-xs text-muted-foreground">Split descontado: {dinheiro(l.descontoSplit, "BRL")}</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    {(() => {
                      const n = nAvisos.get(l.transacao);
                      return (
                        <Button variant={n?.abertos ? "default" : n ? "secondary" : "ghost"} size="sm" onClick={() => setAAvisar(l)}>
                          <MessageSquareWarning className="size-4" />
                          {n ? `Avisos (${n.total})` : "Avisar"}
                        </Button>
                      );
                    })()}
                    {podeEditar && (
                      <Button variant={l.corrigida ? "secondary" : "ghost"} size="sm" onClick={() => setACorrigir(l)}>
                        {l.corrigida ? "Corrigida" : "Corrigir"}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visiveis.length > limite && (
            <div className="p-3 text-center">
              <Button variant="outline" onClick={() => setLimite((n) => n + 200)}>
                Mostrar mais ({visiveis.length - limite} por ver)
              </Button>
            </div>
          )}
        </div>
      )}
      {aAvisar && (
        <Avisos
          key={aAvisar.transacao}
          linha={aAvisar}
          mes={mes}
          avisos={avisos.filter((a) => a.transacao === aAvisar.transacao)}
          podeTratar={podeEditar}
          fechar={() => setAAvisar(null)}
        />
      )}
      {aCorrigir && <Corrigir key={aCorrigir.transacao} linha={aCorrigir} mes={mes} fechar={() => setACorrigir(null)} />}
    </div>
  );
}

type Aviso = Tables<"avisos_venda">;

function Avisos({ linha, mes, avisos, podeTratar, fechar }: { linha: LinhaVenda; mes: string; avisos: Aviso[]; podeTratar: boolean; fechar: () => void }) {
  const recarregar = useRecarregar(mes);
  const [texto, setTexto] = useState("");
  const [aGravar, setAGravar] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setAGravar(true);
    const ok = await gravar(supabase.from("avisos_venda").insert({ mes, transacao: linha.transacao, texto: texto.trim() }), "Aviso guardado.");
    setAGravar(false);
    if (ok) {
      setTexto("");
      recarregar();
    }
  }
  async function tratar(a: Aviso) {
    if (await gravar(supabase.from("avisos_venda").update({ resolvido: !a.resolvido }).eq("id", a.id))) recarregar();
  }

  return (
    <Dialog open onOpenChange={(a) => !a && fechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Avisos sobre esta venda</DialogTitle>
          <DialogDescription>
            {linha.cliente} · {linha.produto} · {linha.transacao}
            {linha.vendedor && ` · atribuída a ${NOME_VENDEDOR[linha.vendedor]}`}
          </DialogDescription>
        </DialogHeader>
        {avisos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ainda ninguém deixou avisos nesta venda.</p>
        ) : (
          <ul className="max-h-72 space-y-3 overflow-y-auto">
            {avisos.map((a) => (
              <li key={a.id} className={`rounded-2xl p-3 text-sm ${a.resolvido ? "bg-muted text-muted-foreground" : "bg-sun text-sun-foreground"}`}>
                <p className="text-xs font-semibold">
                  {a.autor_nome || "—"} · {new Date(a.created_at).toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" })} · {a.resolvido ? "Tratado" : "Por tratar"}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{a.texto}</p>
                {podeTratar && (
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => void tratar(a)}>
                    {a.resolvido ? "Reabrir" : "Marcar como tratado"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={enviar} className="space-y-3">
          <div>
            <Label htmlFor="a-texto">Novo aviso</Label>
            <Textarea id="a-texto" required maxLength={2000} placeholder="Ex.: esta venda entrou por cookie, não é venda da Gisele." value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={aGravar}>Guardar aviso</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Corrigir({ linha, mes, fechar }: { linha: LinhaVenda; mes: string; fechar: () => void }) {
  const recarregar = useRecarregar(mes);
  const c = linha.correcao;
  const [vendedor, setVendedor] = useState<string>(c?.vendedor ?? "");
  const [retirar, setRetirar] = useState(c?.retirar ?? false);
  const [motivo, setMotivo] = useState(c?.motivo ?? "");
  const [evento, setEvento] = useState(c?.evento ?? false);
  const [split, setSplit] = useState(c?.split == null ? "" : c.split ? "sim" : "nao");
  const temSplit = Boolean(linha.afiliada);

  async function guardar() {
    if (retirar && !motivo.trim()) return void toast.error("Escreve o motivo para retirar do fecho.");
    const ok = await gravar(
      supabase.from("correcoes").upsert({
        transacao: linha.transacao,
        mes,
        vendedor: vendedor || null,
        retirar_do_fecho: retirar,
        motivo: retirar ? motivo.trim() : "",
        evento,
        descontar_split: split === "" ? null : split === "sim",
      }),
      "Correção guardada.",
    );
    if (ok) {
      recarregar();
      fechar();
    }
  }
  async function limpar() {
    if (await gravar(supabase.from("correcoes").delete().eq("transacao", linha.transacao), "Correção removida.")) {
      recarregar();
      fechar();
    }
  }

  return (
    <Dialog open onOpenChange={(a) => !a && fechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Corrigir venda</DialogTitle>
          <DialogDescription>
            {linha.cliente} · {linha.produto} · {linha.transacao}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="c-vendedor">Vendedor</Label>
            <EscolherVendedor id="c-vendedor" rotulo="Vendedor" valor={vendedor} onChange={setVendedor} vazio="Automático (pelo link ou afiliada)" />
          </div>
          {temSplit && (
            <div>
              <Label htmlFor="c-split">Descontar o split da afiliada?</Label>
              <select id="c-split" className="campo" value={split} onChange={(e) => setSplit(e.target.value)}>
                <option value="">Por decidir</option>
                <option value="sim">Sim, descontar</option>
                <option value="nao">Não descontar</option>
              </select>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={evento} onChange={(e) => setEvento(e.target.checked)} />
            Venda fechada em evento (sem comissão)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={retirar} onChange={(e) => setRetirar(e.target.checked)} />
            Retirar do fecho
          </label>
          {retirar && (
            <div>
              <Label htmlFor="c-motivo">Motivo</Label>
              <Input id="c-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            </div>
          )}
        </div>
        <DialogFooter>
          {linha.corrigida && (
            <Button variant="ghost" onClick={limpar}>
              Remover correção
            </Button>
          )}
          <Button onClick={guardar}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
