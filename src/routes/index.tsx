import { createFileRoute, redirect } from "@tanstack/react-router";

// Sem capa: quem abre o endereço vai direto para a entrada.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/auth" });
  },
});
