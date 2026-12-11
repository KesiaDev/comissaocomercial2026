import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Marca } from "@/components/Marca";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Escolher senha · Comissões LL Mídia" },
      { name: "description", content: "Escolhe a senha da tua conta na plataforma de comissões da LL Mídia." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Escolher senha · Comissões LL Mídia" },
      { property: "og:description", content: "Escolhe a senha da tua conta na plataforma de comissões da LL Mídia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EscolherSenha,
});

function EscolherSenha() {
  const navigate = useNavigate();
  const [pronto, setPronto] = useState<"espera" | "sim" | "nao">("espera");
  const [senha, setSenha] = useState("");
  const [aEnviar, setAEnviar] = useState(false);

  // O link do e-mail (recuperação ou convite) traz a sessão no endereço; esperamos que fique ativa.
  useEffect(() => {
    const veioDeLink = /type=(recovery|invite)|access_token=|code=/.test(window.location.hash + window.location.search);
    let tentativas = 0;
    const ver = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) return setPronto("sim");
      tentativas += 1;
      if (veioDeLink && tentativas < 10) timer = window.setTimeout(ver, 400);
      else setPronto("nao");
    };
    let timer = window.setTimeout(ver, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setAEnviar(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setAEnviar(false);
    if (error) return void toast.error(error.message);
    toast.success("Senha guardada.");
    await navigate({ to: "/painel", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="entrar w-full max-w-sm">
        <Marca />
        <h1 className="mt-8 text-3xl font-extrabold">Escolher senha</h1>
        {pronto === "espera" && <p className="mt-4 text-sm text-muted-foreground">A abrir o teu link…</p>}
        {pronto === "nao" && (
          <p className="mt-4 text-sm text-muted-foreground">
            Este link já não é válido. Pede uma senha nova à Késia e entra em{" "}
            <Link to="/auth" className="font-medium text-primary underline underline-offset-4">
              Entrar
            </Link>
            .
          </p>
        )}
        {pronto === "sim" && (
          <form onSubmit={enviar} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="nova">Senha nova</Label>
              <Input id="nova" type="password" autoComplete="new-password" required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} />
            </div>
            <Button type="submit" disabled={aEnviar} className="h-11 w-full rounded-full text-base">
              Guardar senha
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
