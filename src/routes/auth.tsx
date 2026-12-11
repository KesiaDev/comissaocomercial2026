import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Marca } from "@/components/Marca";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · Comissões LL Mídia" },
      { name: "description", content: "Entra na plataforma de comissões da LL Mídia com o teu e-mail e senha." },
      { property: "og:title", content: "Entrar · Comissões LL Mídia" },
      { property: "og:description", content: "Entra na plataforma de comissões da LL Mídia com o teu e-mail e senha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

type Modo = "entrar" | "primeiro" | "esqueci";

const TITULO: Record<Modo, string> = {
  entrar: "Entrar",
  primeiro: "Primeiro acesso",
  esqueci: "Recuperar senha",
};

function Auth() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<Modo>("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [aEnviar, setAEnviar] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setAEnviar(true);
    setAviso("");
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) return void toast.error("E-mail ou senha incorretos.");
        await navigate({ to: "/painel", replace: true });
      } else if (modo === "primeiro") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) return void toast.error(error.message);
        if (data.session) await navigate({ to: "/painel", replace: true });
        else setAviso("Enviámos um e-mail de confirmação. Abre o link para ativar a tua conta.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) return void toast.error(error.message);
        setAviso("Se o e-mail existir, vais receber um link para escolher uma senha nova.");
      }
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="bg-hero hidden flex-col justify-between p-12 text-primary-foreground lg:flex">
        <Marca claro />
        <p className="max-w-md font-display text-4xl font-extrabold leading-tight">
          Vê quanto vais receber, quanto falta para a meta e quando é hora de girar a roleta.
        </p>
        <p className="text-sm opacity-80">Equipa comercial LL Mídia</p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="entrar w-full max-w-sm">
          <div className="lg:hidden">
            <Marca />
          </div>
          <h1 className="mt-8 text-3xl font-extrabold">{TITULO[modo]}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {modo === "entrar" && "Usa o e-mail e a senha da tua conta."}
            {modo === "primeiro" && "Usa o e-mail para onde recebeste o convite e escolhe uma senha."}
            {modo === "esqueci" && "Enviamos-te um link para escolheres uma senha nova."}
          </p>
          <form onSubmit={enviar} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {modo !== "esqueci" && (
              <div className="space-y-1.5">
                <Label htmlFor="senha">Senha</Label>
                <Input
                  id="senha"
                  type="password"
                  autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                  required
                  minLength={8}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
              </div>
            )}
            {aviso && <p className="rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">{aviso}</p>}
            <Button type="submit" disabled={aEnviar} className="h-11 w-full rounded-full text-base">
              {modo === "entrar" ? "Entrar" : modo === "primeiro" ? "Criar a minha senha" : "Enviar link"}
            </Button>
          </form>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {(["entrar", "primeiro", "esqueci"] as const)
              .filter((m) => m !== modo)
              .map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setModo(m);
                    setAviso("");
                  }}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {m === "entrar" ? "Já tenho conta" : m === "primeiro" ? "Primeiro acesso" : "Esqueci a senha"}
                </button>
              ))}
          </div>
        </div>
      </section>
    </main>
  );
}
