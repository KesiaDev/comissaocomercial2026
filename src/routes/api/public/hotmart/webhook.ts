import { createFileRoute } from "@tanstack/react-router";
import { validarHottok } from "@/lib/hotmart";

export const Route = createFileRoute("/api/public/hotmart/webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const secret = process.env["HOTMART_HOTTOK"];
    if (!secret) return new Response("Ligação Hotmart ainda não configurada", { status: 503 });
    if (!(await validarHottok(request.headers.get("X-HOTMART-HOTTOK"), secret))) {
      const { registarHotmart } = await import("@/lib/hotmart.server");
      await registarHotmart({ evento: "pedido_rejeitado", resultado: "erro", detalhe: "Autenticação recusada" });
      return new Response("Unauthorized", { status: 401 });
    }
    const { receberWebhook } = await import("@/lib/hotmart.server");
    return receberWebhook(request);
  } } },
});
