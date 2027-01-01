import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MES_VALIDO } from "./formato";
export const sincronizarHotmart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ mes: z.string().regex(MES_VALIDO) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: staff, error } = await context.supabase.rpc("is_staff", { _user_id: context.userId });
    if (error || !staff) throw new Error("Sem acesso.");
    const { sincronizarHotmartDoMes } = await import("./hotmart-sync.server");
    return sincronizarHotmartDoMes(data.mes);
  });
