import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

/**
 * Cliente com a service role key — IGNORA o RLS.
 * Use SOMENTE no servidor e SOMENTE para chamar submit_booking_request()
 * depois de validar a entrada. Nunca exponha esta chave no navegador.
 */
export function getServiceSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!publicEnv.supabaseUrl || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada");
  return createClient(publicEnv.supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
