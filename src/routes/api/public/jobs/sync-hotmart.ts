import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { dataBrasilia } from "@/lib/hotmart";
import { somarMes } from "@/lib/formato";
export const Route = createFileRoute("/api/public/jobs/sync-hotmart")({
  server: { handlers: { POST: async ({ request }) => {
    const falha = await authenticateCronRequest(request);
    if (falha) return falha;
    const { sincronizarHotmartDoMes } = await import("@/lib/hotmart-sync.server");
    const { registarHotmart } = await import("@/lib/hotmart.server");
    const mes = dataBrasilia(Date.now()).slice(0, 7);
    try {
      for (const m of [mes, somarMes(mes, -1)]) await sincronizarHotmartDoMes(m);
      return Response.json({ ok: true });
    } catch {
      await registarHotmart({ evento: "sincronizacao", resultado: "erro", detalhe: "Falha na sincronização automática. Confirmar ligação ou tentar Atualizar Hotmart agora." });
      return Response.json({ ok: false }, { status: 503 });
    }
  } } },
});
