import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { NOME_VENDEDOR, VENDEDORES_ATIVOS, ehVendedor, ehVendedorAtivo, type Vendedor } from "@/lib/comissoes";
import { getFecho } from "@/lib/fecho.functions";

export const fechoOptions = (mes: string) =>
  queryOptions({ queryKey: ["fecho", mes], queryFn: () => getFecho({ data: { mes } }) });

/** Avisos deixados nas vendas do mês (marketing e equipa de gestão). */
export const avisosOptions = (mes: string) =>
  queryOptions({
    queryKey: ["mes", mes, "avisos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("avisos_venda").select("*").eq("mes", mes).order("created_at").limit(2000);
      if (error) throw new Error(error.message);
      return data;
    },
  });

export type Resposta = Awaited<ReturnType<typeof getFecho>>;
export type Dados = NonNullable<Resposta["dados"]>;

/** Recarrega tudo o que depende do mês (fecho e listas dos separadores); aceita outros meses quando a mudança não foi no que está aberto. */
export function useRecarregar(mes: string) {
  const qc = useQueryClient();
  return (meses: string[] = [mes]) => {
    for (const m of meses) {
      void qc.invalidateQueries({ queryKey: ["fecho", m] });
      void qc.invalidateQueries({ queryKey: ["mes", m] });
    }
  };
}

export async function gravar(
  pedido: PromiseLike<{ error: { message: string } | null }>,
  sucesso?: string,
) {
  const { error } = await pedido;
  if (error) {
    toast.error(error.message);
    return false;
  }
  if (sucesso) toast.success(sucesso);
  return true;
}

/** A linha do mês só nasce quando é preciso guardar algo nela. */
export async function garantirMes(mes: string) {
  await supabase.from("meses").upsert({ id: mes }, { onConflict: "id", ignoreDuplicates: true });
}

export function ChipVendedor({ v }: { v: Vendedor | null }) {
  if (!v) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
      <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: `var(--v-${v})` }} />
      {NOME_VENDEDOR[v]}
    </span>
  );
}

export function EscolherVendedor({
  valor,
  onChange,
  vazio,
  rotulo,
  id,
}: {
  valor: string;
  onChange: (v: string) => void;
  vazio?: string;
  rotulo: string;
  id?: string;
}) {
  const opcoes: readonly Vendedor[] =
    ehVendedor(valor) && !ehVendedorAtivo(valor) ? [...VENDEDORES_ATIVOS, valor] : VENDEDORES_ATIVOS;
  return (
    <select id={id} aria-label={rotulo} className="campo" value={valor} onChange={(e) => onChange(e.target.value)}>
      {vazio !== undefined && <option value="">{vazio}</option>}
      {opcoes.map((v) => (
        <option key={v} value={v}>
          {NOME_VENDEDOR[v]}
        </option>
      ))}
    </select>
  );
}

const CORES_ESTADO: Record<string, string> = {
  rascunho: "bg-muted text-muted-foreground",
  em_revisao: "bg-sun text-sun-foreground",
  devolvido: "bg-coral/20 text-foreground",
  aprovado: "bg-success/20 text-foreground",
};

export function ChipEstado({ estado, nome }: { estado: string; nome: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${CORES_ESTADO[estado] ?? "bg-muted"}`}>
      {nome}
    </span>
  );
}
