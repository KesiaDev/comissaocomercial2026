import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Marca } from "@/components/Marca";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { emailDoLogin } from "@/lib/login";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · Comissões LL Mídia" },
      { name: "description", content: "Entra na plataforma de comissões da LL Mídia com o teu login e senha." },
      { property: "og:title", content: "Entrar · Comissões LL Mídia" },
      { property: "og:description", content: "Entra na plataforma de comissões da LL Mídia com o teu login e senha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [aEnviar, setAEnviar] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setAEnviar(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: emailDoLogin(login), password: senha });
      if (error) return void toast.error("Login ou senha incorretos.");
      await navigate({ to: "/painel", replace: true });
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="entrar cartao w-full max-w-sm">
        <Marca />
        <h1 className="mt-6 text-3xl font-extrabold">Entrar</h1>
        <form onSubmit={enviar} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login">Login</Label>
            <Input id="login" autoComplete="username" autoCapitalize="none" required value={login} onChange={(e) => setLogin(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="senha">Senha</Label>
            <Input id="senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          <Button type="submit" disabled={aEnviar} className="h-11 w-full rounded-full text-base">
            Entrar
          </Button>
        </form>
      </div>
    </main>
  );
}
