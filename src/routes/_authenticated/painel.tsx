import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";

import { Marca } from "@/components/Marca";
import { AdminObsAcertos } from "@/components/painel/AdminObsAcertos";
import { AdminPagamentos } from "@/components/painel/AdminPagamentos";
import { AdminPendencias } from "@/components/painel/AdminPendencias";
import { AdminResumo } from "@/components/painel/AdminResumo";
import { AdminRevisao } from "@/components/painel/AdminRevisao";
import { AdminUtilizadores } from "@/components/painel/AdminUtilizadores";
import { AdminVendas } from "@/components/painel/AdminVendas";
import { AdminWise } from "@/components/painel/AdminWise";
import { VendedorPainel } from "@/components/painel/VendedorPainel";
import { avisosOptions, ChipEstado, fechoOptions } from "@/components/painel/comum";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { MES_VALIDO, mesAtual, NOME_ESTADO, nomeMes, somarMes } from "@/lib/formato";

export const Route = createFileRoute("/_authenticated/painel")({
  validateSearch: (s: Record<string, unknown>): { mes?: string; aba?: string } => {
    const mes = s["mes"];
    const aba = s["aba"];
    return {
      ...(typeof mes === "string" && MES_VALIDO.test(mes) ? { mes } : {}),
      ...(typeof aba === "string" ? { aba } : {}),
    };
  },
  loaderDeps: ({ search }) => ({ mes: search.mes ?? mesAtual() }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(fechoOptions(deps.mes)),
  head: () => ({
    meta: [
      { title: "Painel · Comissões LL Mídia" },
      { name: "description", content: "Fecho mensal de comissões da equipa comercial da LL Mídia." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel · Comissões LL Mídia" },
      { property: "og:description", content: "Fecho mensal de comissões da equipa comercial da LL Mídia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: Erro,
  notFoundComponent: () => <p className="p-10 text-center">Página não encontrada.</p>,
  component: Painel,
});

function Erro({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md p-10 text-center">
      <h1 className="text-2xl font-bold">Não foi possível carregar o painel</h1>
      <p className="mt-2 text-sm text-muted-foreground">{error instanceof Error ? error.message : "Tenta outra vez."}</p>
      <Button
        className="mt-5"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Tentar outra vez
      </Button>
    </div>
  );
}

const ABAS = [
  ["resumo", "Resumo"],
  ["vendas", "Vendas Hotmart"],
  ["wise", "Wise"],
  ["pendencias", "Pendências"],
  ["observacoes", "Observações e acertos"],
  ["revisao", "Revisão"],
  ["pagamentos", "Pagamentos"],
  ["utilizadores", "Utilizadores"],
] as const;

function Painel() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const mes = search.mes ?? mesAtual();
  const { data } = useSuspenseQuery(fechoOptions(mes));
  const { papel, dados, meuVendedor } = data;
  const staff = papel === "admin" || papel === "aprovador";
  const abas = staff
    ? [...ABAS, ...(meuVendedor ? ([["meu", "O meu fecho"]] as const) : [])]
    : ABAS.filter(([id]) => (papel === "marketing" && id === "vendas") || (papel === "financeiro" && id === "pagamentos"));
  const aba = abas.find(([id]) => id === search.aba)?.[0] ?? abas[0]?.[0];
  const avisos = useQuery({ ...avisosOptions(mes), enabled: staff || papel === "marketing" });
  const avisosAbertos = new Set(avisos.data?.filter((a) => !a.resolvido).map((a) => a.transacao)).size;

  async function sair() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
            <Marca />
            <nav aria-label="Mês" className="flex items-center gap-1 rounded-full bg-secondary p-1 text-secondary-foreground">
              <Link to="." search={(p) => ({ ...p, mes: somarMes(mes, -1) })} aria-label="Mês anterior" className="grid size-8 place-items-center rounded-full hover:bg-card">
                <ChevronLeft className="size-4" />
              </Link>
              <span className="min-w-36 text-center text-sm font-semibold first-letter:uppercase">{nomeMes(mes)}</span>
              <Link to="." search={(p) => ({ ...p, mes: somarMes(mes, 1) })} aria-label="Mês seguinte" className="grid size-8 place-items-center rounded-full hover:bg-card">
                <ChevronRight className="size-4" />
              </Link>
            </nav>
            {dados && <ChipEstado estado={dados.mes.estado} nome={NOME_ESTADO[dados.mes.estado] ?? dados.mes.estado} />}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">{data.nome}</span>
            <Button variant="outline" size="sm" onClick={sair}>
              <LogOut className="size-4" /> Sair
            </Button>
          </div>
        </div>
        {abas.length > 0 && (
          <nav aria-label="Secções" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
            {abas.map(([id, nome]) => (
              <Link
                key={id}
                to="."
                search={(p) => ({ ...p, aba: id })}
                aria-current={aba === id ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${aba === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"}`}
              >
                {nome}
                {id === "pendencias" && dados && dados.pendencias.length + dados.alertasEstorno.length > 0 && (
                  <span className="ml-1.5 rounded-full bg-coral px-1.5 text-xs text-foreground">{dados.pendencias.length + dados.alertasEstorno.length}</span>
                )}
                {id === "vendas" && avisosAbertos > 0 && (
                  <span className="ml-1.5 rounded-full bg-sun px-1.5 text-xs text-sun-foreground">{avisosAbertos}</span>
                )}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {!papel || !dados ? (
          <div className="cartao mx-auto mt-10 max-w-md text-center">
            <h1 className="text-2xl font-bold">Ainda sem acesso</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              A tua conta existe, mas ainda não tem um perfil atribuído. Pede à Késia para te dar acesso.
            </p>
          </div>
        ) : papel === "marketing" ? (
          <AdminVendas dados={dados} mes={mes} podeEditar={false} />
        ) : papel === "financeiro" ? (
          <AdminPagamentos dados={dados} mes={mes} />
        ) : !staff ? (
          meuVendedor ? (
            <VendedorPainel dados={dados} vendedor={meuVendedor} mes={mes} />
          ) : (
            <p className="cartao text-sm text-muted-foreground">A tua conta ainda não está ligada a um vendedor. Fala com a Késia.</p>
          )
        ) : (
          <>
            <h1 className="sr-only">Painel de comissões</h1>
            {aba === "resumo" && <AdminResumo key={mes} dados={dados} mes={mes} />}
            {aba === "vendas" && <AdminVendas dados={dados} mes={mes} podeEditar abrirMes={(m) => void navigate({ to: ".", search: (p) => ({ ...p, mes: m }) })} />}
            {aba === "wise" && <AdminWise key={mes} dados={dados} mes={mes} />}
            {aba === "pendencias" && <AdminPendencias dados={dados} mes={mes} />}
            {aba === "observacoes" && <AdminObsAcertos mes={mes} />}
            {aba === "revisao" && <AdminRevisao dados={dados} mes={mes} papel={papel} />}
            {aba === "pagamentos" && <AdminPagamentos dados={dados} mes={mes} staff />}
            {aba === "utilizadores" && <AdminUtilizadores podeGerir={papel === "admin"} />}
            {aba === "meu" && meuVendedor && <VendedorPainel dados={dados} vendedor={meuVendedor} mes={mes} />}
          </>
        )}
      </main>
    </div>
  );
}
