"use client";

import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";

let client: ReturnType<typeof createBrowserClient> | null = null;

/** Cliente do navegador (chave anon/publishable). Sujeito ao RLS. */
export function getBrowserSupabase() {
  if (!client) client = createBrowserClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey);
  return client;
}

/**
 * Garante que o Realtime use o token do usuário logado antes de assinar
 * canais "postgres_changes" (senão o RLS trata a conexão como anônima e
 * nenhum evento chega). Use no painel.
 */
export async function withRealtimeAuth() {
  const sb = getBrowserSupabase();
  const {
    data: { session },
  } = await sb.auth.getSession();
  if (session?.access_token) await sb.realtime.setAuth(session.access_token);
  return sb;
}
