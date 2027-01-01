import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { fechoOptions } from "@/components/painel/comum";
import { META_MES, META_SEMANA, NOME_CATEGORIA, taxaComissao, type Categoria } from "@/lib/comissoes";
import { mesAtual, percent, dinheiro } from "@/lib/formato";

export const Route = createFileRoute("/_authenticated/comissao")({
  loader: ({ context }) => context.queryClient.ensureQueryData(fechoOptions(mesAtual())),
  head: () => ({ meta: [{ title: "Como funciona a minha comissão · LL Mídia" }, { name: "description", content: "Percentagens, metas, parcelas, roleta e aprovação das comissões da equipa LL Mídia." }, { name: "robots", content: "noindex" }, { property: "og:title", content: "Como funciona a minha comissão · LL Mídia" }, { property: "og:description", content: "Regras das comissões da equipa LL Mídia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  errorComponent: () => <p className="p-8">Não foi possível carregar o guia.</p>,
  notFoundComponent: () => <p className="p-8">Página não encontrada.</p>,
  component: Guia,
});
function Guia() {
  const { data } = useSuspenseQuery(fechoOptions(mesAtual()));
  const vendedor = data.meuVendedor;
  const categorias: Categoria[] = ["renovacao", "accelerator", "taxa", "mas", "mentoria", "frs", "estrategista"];
  return <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
    <Link to="/painel" className="font-semibold text-primary">← Voltar ao meu fecho</Link>
    <h1 className="font-display text-3xl font-extrabold">Como funciona a minha comissão</h1>
    <section className="cartao space-y-3"><h2 className="text-xl font-bold">Percentagens por produto</h2>{vendedor ? <ul className="divide-y">{categorias.map((c) => <li key={c} className="flex justify-between gap-3 py-2"><span>{NOME_CATEGORIA[c]}</span><strong>{percent(taxaComissao(vendedor, c))}</strong></li>)}</ul> : <p>As tuas percentagens aparecem quando a conta estiver ligada a um vendedor.</p>}<p className="text-sm text-muted-foreground">Hotmart: valor da venda × percentagem × 0,935. Wise: valor recebido × percentagem, sem o fator Hotmart. O split que a Hotmart te paga aparece separado do valor pago pela empresa.</p></section>
    <section className="cartao space-y-3"><h2 className="text-xl font-bold">Metas e bónus</h2><p className="text-sm">Semana de quarta-feira a terça-feira; no início e fim do mês conta apenas a parte dentro desse mês.</p><ul className="text-sm">{[...META_SEMANA].reverse().map((e) => <li key={e.alvo}>Semana: {dinheiro(e.alvo, "EUR")} → {dinheiro(e.bonus, "EUR")} de bónus.</li>)}{[...META_MES].reverse().map((e) => <li key={e.alvo}>Mês: {dinheiro(e.alvo, "EUR")} → {dinheiro(e.bonus, "EUR")} de bónus.</li>)}</ul><p className="text-sm">Conta a venda nova ou 1.ª parcela de Accelerator, Taxa Inicial, Master and Scale, Mentoria, Formação Redes Sociais e Estrategista. Parcelas 2 ou seguintes e renovações não contam para meta. Na Wise, a equipa confirma se o recebimento conta.</p></section>
    <section className="cartao space-y-3"><h2 className="text-xl font-bold">Roleta</h2><p className="text-sm">Uma venda nova ou 1.ª parcela com valor cheio mínimo de €200 dá um giro: roda X abaixo de €1.000; roda Y a partir de €1.000. Contam Accelerator, Master and Scale, Mentoria, Formação Redes Sociais e Estrategista. Taxa Inicial não dá giro.</p><p className="text-sm">A roleta abre quando o Alan aprova o mês. O sorteio fica guardado e não se repete. Se a roleta tiver sido feita fora da plataforma, não abre aqui.</p></section>
    <section className="cartao space-y-3"><h2 className="text-xl font-bold">Quando fica final?</h2><p className="text-sm">Até a equipa publicar os pagamentos, o valor é provisório. O Alan revê e aprova o mês; só depois a equipa pode publicar o valor final. Acertos, reembolsos e splits são revistos pela Késia.</p><p className="text-sm">Se recebes em reais, os bónus e a Wise usam a cotação BCE do último dia do mês. Janeiro só recebe a sua cotação final quando terminar.</p></section>
  </main>;
}
