import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { NOME_VENDEDOR, normalizar, type LinhaVenda, type Situacao } from "@/lib/comissoes";
import { dataCurta, dinheiro, nomeMes, percent } from "@/lib/formato";
import { lerHotmartCsv } from "@/lib/importar-hotmart";

import { ChipVendedor, EscolherVendedor, gravar, useRecarregar, type Dados } from "./comum";

const NOME_SITUACAO: Record<Situacao, string> = {
  empresa: "Empresa paga",
  hotmart: "Hotmart paga",
  sem_comissao: "Sem comissão",
  sem_vendedor: "Sem vendedor",
  fora: "Fora do fecho",
};

export function AdminVendas({ dados, mes }: { dados: Dados; mes: string }) {
  const recarregar = useRecarregar(mes);
  const ficheiro = useRef<HTMLInputElement>(null);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("");
  const [limite, setLimite] = useState(200);
  const [aCorrigir, setACorrigir] = useState<LinhaVenda | null>(null);

  async function importar(f: File) {
    const { vendas, erros } = lerHotmartCsv(await f.text());
    if (vendas.length === 0) return void toast.error(erros[0] ?? "O ficheiro não tem vendas.");
    for (let i = 0; i < vendas.length; i += 500) {
      const ok = await gravar(supabase.from("vendas").upsert(vendas.slice(i, i + 500)));
      if (!ok) return;
    }
    const meses = [...new Set(vendas.map((v) => v.mes))].sort().map(nomeMes).join(", ");
    toast.success(`${vendas.length} vendas importadas (${meses}).`);
    if (erros.length) toast.warning(`${erros.length} linhas ficaram de fora. Primeira: ${erros[0]}`);
    recarregar();
  }

  const b = normalizar(busca);
  const visiveis = dados.linhas.filter(
    (l) =>
      (!filtro || l.situacao === filtro || l.vendedor === filtro) &&
      (!b || normalizar(`${l.cliente} ${l.email} ${l.produto} ${l.transacao} ${l.sck} ${l.afiliado}`).includes(b)),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <Label htmlFor="busca">Procurar</Label>
          <Input id="busca" placeholder="Cliente, produto, transação, link…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <div className="w-48">
          <Label htmlFor="filtro">Mostrar</Label>
          <select id="filtro" className="campo" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(NOME_SITUACAO).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
            {Object.entries(NOME_VENDEDOR).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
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
      </div>

      {dados.linhas.length === 0 ? (
        <p className="cartao text-sm text-muted-foreground">
          Ainda não há vendas em {nomeMes(mes)}. Na Hotmart, exporta as vendas em CSV e carrega o ficheiro aqui; vendas repetidas são atualizadas, não duplicadas.
        </p>
      ) : (
        <div className="cartao overflow-x-auto p-0">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                {["Dia", "Cliente", "Produto", "Afiliado", "Link (sck)", "Vendedor", "Valor", "%", "Comissão", "Situação", ""].map((h) => (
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
                  <td className="px-3 py-2 text-right tabular-nums">{l.taxa ? percent(l.taxa) : "—"}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{l.taxa ? dinheiro(l.comissao, l.moeda) : "—"}</td>
                  <td className="px-3 py-2">
                    {NOME_SITUACAO[l.situacao]}
                    {l.motivo && <span className="block text-xs text-muted-foreground">{l.motivo}</span>}
                    {l.splitPendente && <span className="block text-xs font-semibold text-destructive">Split por decidir</span>}
                    {l.descontoSplit > 0 && <span className="block text-xs text-muted-foreground">Split descontado: {dinheiro(l.descontoSplit, "BRL")}</span>}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button variant={l.corrigida ? "secondary" : "ghost"} size="sm" onClick={() => setACorrigir(l)}>
                      {l.corrigida ? "Corrigida" : "Corrigir"}
                    </Button>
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
      {aCorrigir && <Corrigir key={aCorrigir.transacao} linha={aCorrigir} mes={mes} fechar={() => setACorrigir(null)} />}
    </div>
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
