import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { dataBrasilia } from "@/lib/hotmart";
export const Route = createFileRoute("/api/public/jobs/cotacao-mensal")({
  server: { handlers: { POST: async ({ request }) => {
    const falha = await authenticateCronRequest(request);
    if (falha) return falha;
    const { prepararMesECotacao } = await import("@/lib/cotacao.server");
    try { await prepararMesECotacao(dataBrasilia(Date.now()).slice(0, 7)); return Response.json({ ok: true }); }
    catch { return Response.json({ ok: false }, { status: 503 }); }
  } } },
});
