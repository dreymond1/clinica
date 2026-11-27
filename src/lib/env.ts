/**
 * Normaliza a URL do Supabase: aceita também valores colados com sufixos
 * como "/rest/v1/" (o painel do Supabase às vezes mostra assim) ou barra final.
 */
export function normalizeSupabaseUrl(raw: string | undefined) {
  return (raw ?? "")
    .trim()
    .replace(/\/(rest|auth|realtime|storage)\/v1\/?.*$/i, "")
    .replace(/\/+$/, "");
}

/** Variáveis públicas (disponíveis no navegador) */
export const publicEnv = {
  supabaseUrl: normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim(),
  turnstileSiteKey: (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim(),
};

export const supabaseConfigured = Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
