import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

function mesesRecentes(agora: Date): string[] {
  const atual = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
  const anterior = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - 1, 1));
  const fmt = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  return [fmt(atual), fmt(anterior)];
}

export const Route = createFileRoute("/api/public/jobs/sync-wise")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const { sincronizarWiseDoMes } = await import("@/lib/wise-sync.server");
        const resultados = [];
        for (const mes of mesesRecentes(new Date())) {
          resultados.push(await sincronizarWiseDoMes(mes));
        }
        return Response.json({ ok: true, resultados });
      },
    },
  },
});