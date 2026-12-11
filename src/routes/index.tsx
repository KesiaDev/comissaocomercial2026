import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { Marca } from "@/components/Marca";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Comissões LL Mídia" },
      { name: "description", content: "O fecho mensal de comissões da equipa comercial da LL Mídia, num só sítio." },
      { property: "og:title", content: "Comissões LL Mídia" },
      { property: "og:description", content: "O fecho mensal de comissões da equipa comercial da LL Mídia, num só sítio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  // Quem já tem sessão (ou chega pelo link de confirmação do e-mail) segue para o painel.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  return (
    <main className="bg-hero flex min-h-screen flex-col items-center justify-center px-6 text-center text-primary-foreground">
      <div className="entrar max-w-xl">
        <Marca claro />
        <h1 className="mt-8 text-5xl font-extrabold leading-[1.05] sm:text-6xl">
          As tuas comissões, sem contas de cabeça.
        </h1>
        <p className="mx-auto mt-5 max-w-md text-lg opacity-90">
          Vendas, bónus de meta e roleta do mês: tudo calculado e explicado num só sítio.
        </p>
        <Link
          to="/auth"
          className="mt-9 inline-flex h-12 items-center justify-center rounded-full bg-card px-8 font-semibold text-primary shadow-pop transition-transform hover:scale-[1.03]"
        >
          Entrar
        </Link>
      </div>
    </main>
  );
}
